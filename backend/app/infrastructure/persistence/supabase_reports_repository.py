from datetime import date
from typing import Any

from app.domain.exceptions import (
    ErrorCode,
    ExternalDependencyError,
    ResourceNotFoundError,
    ValidationDomainError,
)
from app.domain.models import (
    AuthenticatedUser,
    CaseSnapshot,
    ClinicalPerception,
    ComputationContext,
    DiagnosisMode,
    Gender,
    GenerationContext,
    Patient,
    ProfessionalProfile,
    Report,
    ReportAggregate,
    ReportSection,
    ReportStatus,
    ReportType,
    SectionRegenerationContext,
    TestResult,
    parse_style_examples,
)
from app.domain.ports import ReportsRepositoryPort
from app.infrastructure.config import Settings
from app.infrastructure.logging import get_logger
from app.infrastructure.persistence.supabase_client_factory import create_user_supabase_client

COMPUTATION_SELECT = (
    "id, evaluation_date, age_at_evaluation, "
    "patients!inner(birth_date), "
    "report_test_results(id, template_code, variant, display_order, raw_scores)"
)

CASE_SELECT = (
    "id, evaluation_date, age_at_evaluation, education_snapshot, "
    "referral_source, reason_for_consultation, attitude_during_eval, clinical_perception, "
    "patients!inner(full_name, birth_date, gender, school_name, education_level), "
    "report_test_results(id, template_code, variant, display_order, raw_scores, behavioral_observation)"
)

EXPORT_SELECT = (
    "id, owner_id, patient_id, status, report_title, evaluation_date, "
    "age_at_evaluation, education_snapshot, clinical_perception, generated_sections, "
    "patients!inner(id, full_name, birth_date, gender, school_name, education_level), "
    "report_test_results(id, template_code, variant, display_order, raw_scores, behavioral_observation)"
)


def _parse_iso_date(raw_value: Any, error_code: ErrorCode, field_label: str) -> date:
    if not raw_value:
        raise ValidationDomainError(error_code, f"Falta la fecha de {field_label}.")
    try:
        return date.fromisoformat(str(raw_value)[:10])
    except ValueError as exc:
        raise ValidationDomainError(
            error_code,
            f"La fecha de {field_label} no tiene un formato válido (YYYY-MM-DD).",
        ) from exc


def _parse_gender(raw_gender: Any) -> Gender:
    candidate = str(raw_gender or Gender.NEUTRAL.value).upper()
    try:
        return Gender(candidate)
    except ValueError:
        return Gender.NEUTRAL


def _parse_status(raw_status: Any) -> ReportStatus:
    candidate = str(raw_status or ReportStatus.DRAFT.value).lower()
    try:
        return ReportStatus(candidate)
    except ValueError:
        return ReportStatus.DRAFT


def _parse_diagnosis_mode(raw_mode: Any) -> DiagnosisMode:
    candidate = str(raw_mode or DiagnosisMode.PRESUMPTIVE.value).lower()
    try:
        return DiagnosisMode(candidate)
    except ValueError:
        return DiagnosisMode.PRESUMPTIVE


def _parse_report_type(raw_type: Any) -> ReportType:
    candidate = str(raw_type or ReportType.TESTS.value).lower()
    try:
        return ReportType(candidate)
    except ValueError:
        return ReportType.TESTS


def _map_clinical_perception(raw: dict[str, Any] | None) -> ClinicalPerception:
    data = raw or {}
    return ClinicalPerception(
        hypotheses=str(data.get("hypotheses") or ""),
        diagnosis_mode=_parse_diagnosis_mode(data.get("diagnosis_mode")),
        diagnostic_impression=str(data.get("diagnostic_impression") or ""),
        diagnostic_codes=tuple(str(c) for c in (data.get("diagnostic_codes") or []) if c),
        needs_cud=bool(data.get("needs_cud", False)),
        needs_mai=bool(data.get("needs_mai", False)),
        needs_at=bool(data.get("needs_at", False)),
        key_family_notes=str(data.get("key_family_notes") or ""),
        key_school_notes=str(data.get("key_school_notes") or ""),
        referrals=tuple(str(r) for r in (data.get("referrals") or []) if r),
        clinic_name=str(data.get("clinic_name") or ""),
        clinic_address=str(data.get("clinic_address") or ""),
        patient_dni=str(data.get("patient_dni") or ""),
        report_type=_parse_report_type(data.get("report_type")),
        evaluation_period=str(data.get("evaluation_period") or ""),
        target_period=str(data.get("target_period") or ""),
        current_situation=str(data.get("current_situation") or ""),
        progress_and_work_done=str(data.get("progress_and_work_done") or ""),
        next_stage_objectives=str(data.get("next_stage_objectives") or ""),
        school_articulation=str(data.get("school_articulation") or ""),
        family_notifications=str(data.get("family_notifications") or ""),
        general_recommendations=str(data.get("general_recommendations") or ""),
        custom_header_html=str(data.get("custom_header_html") or ""),
    )


def _map_test_results(report_id: str, raw_rows: list[dict[str, Any]] | None) -> list[TestResult]:
    return [
        TestResult(
            id=str(row["id"]),
            report_id=report_id,
            template_code=str(row["template_code"]),
            variant=row.get("variant"),
            display_order=int(row.get("display_order") or 0),
            raw_scores=dict(row.get("raw_scores") or {}),
            computed_analysis=None,
            behavioral_observation=str(row.get("behavioral_observation") or ""),
        )
        for row in (raw_rows or [])
    ]


def _map_report_section(raw: dict[str, Any]) -> ReportSection:
    return ReportSection(
        key=str(raw.get("key") or ""),
        title=str(raw.get("title") or ""),
        content=str(raw.get("content") or ""),
        linked_test_code=raw.get("linked_test_code"),
    )


def _map_case_snapshot(
    report_id: str,
    raw_report: dict[str, Any],
    professional_full_name: str,
) -> CaseSnapshot:
    raw_patient = raw_report["patients"]
    full_name = str(raw_patient.get("full_name") or "").strip()
    first_name = full_name.split()[0] if full_name else ""
    education_snapshot = str(raw_report.get("education_snapshot") or "")
    patient_education = str(raw_patient.get("education_level") or "")

    return CaseSnapshot(
        report_id=report_id,
        patient_full_name=full_name,
        patient_first_name=first_name,
        patient_gender=_parse_gender(raw_patient.get("gender")),
        school_name=str(raw_patient.get("school_name") or ""),
        professional_full_name=professional_full_name,
        birth_date=_parse_iso_date(
            raw_patient.get("birth_date"),
            ErrorCode.REPORT_INVALID_BIRTH_DATE,
            "nacimiento",
        ),
        evaluation_date=_parse_iso_date(
            raw_report.get("evaluation_date"),
            ErrorCode.REPORT_INVALID_EVALUATION_DATE,
            "evaluación",
        ),
        stored_age_at_evaluation=str(raw_report.get("age_at_evaluation") or ""),
        education_level=education_snapshot or patient_education,
        referral_source=str(raw_report.get("referral_source") or ""),
        reason_for_consultation=str(raw_report.get("reason_for_consultation") or ""),
        attitude_during_eval=str(raw_report.get("attitude_during_eval") or ""),
        clinical_perception=_map_clinical_perception(raw_report.get("clinical_perception")),
        test_results=_map_test_results(report_id, raw_report.get("report_test_results")),
    )


class SupabaseReportsRepository(ReportsRepositoryPort):
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._logger = get_logger("informia.persistence")

    def _client(self, user: AuthenticatedUser):
        return create_user_supabase_client(self._settings, user.access_token)

    def _fetch_report_with_join(
        self,
        sb,
        report_id: str,
        select_clause: str,
    ) -> dict[str, Any]:
        try:
            response = (
                sb.table("reports")
                .select(select_clause)
                .eq("id", report_id)
                .order("display_order", foreign_table="report_test_results")
                .order("created_at", foreign_table="report_test_results")
                .maybe_single()
                .execute()
            )
        except Exception as exc:
            self._logger.error(
                "Failed querying joined report projection",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "Error al consultar el informe en la base de datos.",
                http_status=503,
            ) from exc

        if not response.data or not response.data.get("patients"):
            raise ResourceNotFoundError(ErrorCode.REPORT_NOT_FOUND, "Informe no encontrado.")
        return response.data

    def _fetch_profile_projection(
        self,
        sb,
        user_id: str,
        select_clause: str,
        report_id: str,
    ) -> dict[str, Any]:
        try:
            response = (
                sb.table("professional_profiles")
                .select(select_clause)
                .eq("id", user_id)
                .maybe_single()
                .execute()
            )
            return response.data or {}
        except Exception as exc:
            self._logger.error(
                "Failed querying professional profile projection",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "Error al consultar el perfil profesional.",
                http_status=503,
            ) from exc

    def load_computation_context(self, user: AuthenticatedUser, report_id: str) -> ComputationContext:
        sb = self._client(user)
        raw_report = self._fetch_report_with_join(sb, report_id, COMPUTATION_SELECT)
        raw_patient = raw_report["patients"]
        return ComputationContext(
            report_id=report_id,
            birth_date=_parse_iso_date(
                raw_patient.get("birth_date"),
                ErrorCode.REPORT_INVALID_BIRTH_DATE,
                "nacimiento",
            ),
            evaluation_date=_parse_iso_date(
                raw_report.get("evaluation_date"),
                ErrorCode.REPORT_INVALID_EVALUATION_DATE,
                "evaluación",
            ),
            stored_age_at_evaluation=str(raw_report.get("age_at_evaluation") or ""),
            test_results=_map_test_results(report_id, raw_report.get("report_test_results")),
        )

    def load_generation_context(self, user: AuthenticatedUser, report_id: str) -> GenerationContext:
        sb = self._client(user)
        raw_report = self._fetch_report_with_join(sb, report_id, CASE_SELECT)
        raw_profile = self._fetch_profile_projection(sb, user.user_id, "full_name, style_examples", report_id)
        case = _map_case_snapshot(
            report_id=report_id,
            raw_report=raw_report,
            professional_full_name=str(raw_profile.get("full_name") or ""),
        )
        test_examples, evolutive_examples = parse_style_examples(raw_profile.get("style_examples"))
        selected_examples = (
            evolutive_examples
            if case.clinical_perception.report_type == ReportType.EVOLUTIVE
            else test_examples
        )
        return GenerationContext(
            case=case,
            style_examples=selected_examples,
        )

    def load_section_regeneration_context(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
    ) -> SectionRegenerationContext:
        sb = self._client(user)
        try:
            section_res = sb.rpc(
                "get_report_section_for_regeneration",
                {"p_report_id": report_id, "p_section_key": section_key},
            ).execute()
        except Exception as exc:
            self._logger.error(
                "Failed extracting report section via RPC",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "Error al consultar la sección del informe.",
                http_status=503,
            ) from exc

        rows = section_res.data or []
        if not rows:
            raise ResourceNotFoundError(ErrorCode.REPORT_NOT_FOUND, "Informe no encontrado.")

        row = rows[0]
        if not row.get("has_sections"):
            raise ValidationDomainError(
                ErrorCode.REPORT_NO_SECTIONS_TO_REGENERATE,
                "El informe todavía no tiene secciones generadas para reescribir.",
            )
        raw_section = row.get("section")
        if not raw_section:
            raise ValidationDomainError(
                ErrorCode.REPORT_SECTION_NOT_FOUND,
                f"No existe la sección '{section_key}' en el informe.",
            )

        raw_report = self._fetch_report_with_join(sb, report_id, CASE_SELECT)
        raw_profile = self._fetch_profile_projection(sb, user.user_id, "full_name", report_id)
        return SectionRegenerationContext(
            case=_map_case_snapshot(
                report_id=report_id,
                raw_report=raw_report,
                professional_full_name=str(raw_profile.get("full_name") or ""),
            ),
            target_section=_map_report_section(raw_section),
        )

    def load_export_aggregate(self, user: AuthenticatedUser, report_id: str) -> ReportAggregate:
        sb = self._client(user)
        raw_report = self._fetch_report_with_join(sb, report_id, EXPORT_SELECT)
        raw_profile = self._fetch_profile_projection(
            sb,
            user.user_id,
            "full_name, title, license_info, clinic_header, contact_email, phone, signature_path",
            report_id,
        )
        raw_patient = raw_report["patients"]

        profile = ProfessionalProfile(
            full_name=str(raw_profile.get("full_name") or ""),
            title=str(raw_profile.get("title") or "Lic. en Psicopedagogía"),
            license_info=str(raw_profile.get("license_info") or ""),
            clinic_header=str(raw_profile.get("clinic_header") or ""),
            contact_email=str(raw_profile.get("contact_email") or user.email),
            phone=str(raw_profile.get("phone") or ""),
            signature_path=raw_profile.get("signature_path"),
            style_examples=(),
        )
        patient = Patient(
            id=str(raw_patient["id"]),
            full_name=str(raw_patient.get("full_name") or ""),
            birth_date=_parse_iso_date(
                raw_patient.get("birth_date"),
                ErrorCode.REPORT_INVALID_BIRTH_DATE,
                "nacimiento",
            ),
            gender=_parse_gender(raw_patient.get("gender")),
            school_name=str(raw_patient.get("school_name") or ""),
            education_level=str(raw_patient.get("education_level") or ""),
        )
        sections = [
            _map_report_section(sec)
            for sec in (raw_report.get("generated_sections") or [])
            if isinstance(sec, dict)
        ]
        report = Report(
            id=str(raw_report["id"]),
            owner_id=str(raw_report["owner_id"]),
            patient_id=str(raw_report["patient_id"]),
            status=_parse_status(raw_report.get("status")),
            report_title=str(raw_report.get("report_title") or "INFORME PSICOPEDAGÓGICO"),
            evaluation_date=_parse_iso_date(
                raw_report.get("evaluation_date"),
                ErrorCode.REPORT_INVALID_EVALUATION_DATE,
                "evaluación",
            ),
            age_at_evaluation=str(raw_report.get("age_at_evaluation") or ""),
            education_snapshot=str(raw_report.get("education_snapshot") or ""),
            referral_source="",
            reason_for_consultation="",
            attitude_during_eval="",
            clinical_perception=_map_clinical_perception(raw_report.get("clinical_perception")),
            generated_sections=sections,
        )
        return ReportAggregate(
            profile=profile,
            patient=patient,
            report=report,
            test_results=_map_test_results(report_id, raw_report.get("report_test_results")),
        )

    def save_computed_results(
        self,
        user: AuthenticatedUser,
        report_id: str,
        age_at_evaluation: str,
        test_results: list[TestResult],
    ) -> None:
        sb = self._client(user)
        serialized_results = [
            {"id": tr.id, "computed_analysis": tr.computed_analysis.to_dict()}
            for tr in test_results
            if tr.computed_analysis is not None
        ]
        try:
            sb.rpc(
                "save_report_computation",
                {
                    "p_report_id": report_id,
                    "p_age_at_evaluation": age_at_evaluation,
                    "p_results": serialized_results,
                },
            ).execute()
        except Exception as exc:
            self._logger.error(
                "Failed persisting computed results via RPC",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "No se pudieron guardar los baremos calculados.",
                http_status=503,
            ) from exc

    def save_generated_sections(
        self,
        user: AuthenticatedUser,
        report_id: str,
        sections: list[ReportSection],
        new_status: str,
    ) -> None:
        sb = self._client(user)
        try:
            sb.table("reports").update(
                {
                    "generated_sections": [sec.to_dict() for sec in sections],
                    "status": new_status,
                }
            ).eq("id", report_id).execute()
        except Exception as exc:
            self._logger.error(
                "Failed persisting generated sections",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "No se pudieron guardar las secciones redactadas del informe.",
                http_status=503,
            ) from exc

    def update_single_section_content(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
        new_content: str,
    ) -> list[dict[str, Any]]:
        sb = self._client(user)
        try:
            response = sb.rpc(
                "update_report_section_content",
                {
                    "p_report_id": report_id,
                    "p_section_key": section_key,
                    "p_new_content": new_content,
                },
            ).execute()
        except Exception as exc:
            self._logger.error(
                "Failed updating single section via RPC",
                extra={"context": {"report_id": report_id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.PERSISTENCE_ERROR,
                "No se pudo actualizar la sección del informe.",
                http_status=503,
            ) from exc

        if not response.data:
            raise ValidationDomainError(
                ErrorCode.REPORT_SECTION_NOT_FOUND,
                f"No existe la sección '{section_key}' en el informe.",
            )
        return list(response.data)

    def download_signature(self, user: AuthenticatedUser, signature_path: str | None) -> bytes | None:
        if not signature_path:
            return None
        sb = self._client(user)
        try:
            return sb.storage.from_("signatures").download(signature_path)
        except Exception as exc:
            self._logger.warning(
                "Could not download professional signature from storage",
                extra={
                    "context": {
                        "code": ErrorCode.STORAGE_DOWNLOAD_FAILED.value,
                        "error_type": type(exc).__name__,
                    }
                },
            )
            return None
