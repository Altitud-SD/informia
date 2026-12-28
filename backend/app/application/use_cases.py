from datetime import date
from typing import Any
from uuid import UUID

from app.application.dtos import (
    ComputeReportResult,
    ExportReportDocxResult,
    ExtractStyleExampleCommand,
    ExtractStyleExampleResult,
    GenerateReportResult,
    PreviewAnonymizedResult,
    RegenerateSectionCommand,
    RegenerateSectionResult,
)
from app.domain.events import (
    ReportComputedEvent,
    ReportExportedEvent,
    ReportGeneratedEvent,
    ReportSectionRegeneratedEvent,
)
from app.domain.exceptions import ErrorCode, ValidationDomainError
from app.domain.models import (
    AuthenticatedUser,
    CaseSnapshot,
    ChronologicalAge,
    GenerationMode,
    ReportSection,
    ReportStatus,
    TestResult,
    TestTemplate,
)
from app.domain.ports import (
    CatalogRepositoryPort,
    DocumentExporterPort,
    EventBusPort,
    ReportGeneratorPort,
    ReportsRepositoryPort,
    StyleDocumentExtractorPort,
)
from app.domain.services.anonymizer import (
    PATIENT_TOKEN,
    SCHOOL_TOKEN,
    AnonymizationSession,
)
from app.domain.services.scoring_engine import ScoringEngine
from app.domain.services.template_report_builder import TemplateReportBuilder


def _validate_uuid(raw_id: str, error_code: ErrorCode, field_label: str) -> str:
    try:
        return str(UUID(raw_id))
    except ValueError as exc:
        raise ValidationDomainError(
            error_code,
            f"El identificador de {field_label} no tiene un formato UUID válido.",
        ) from exc


class CatalogUseCase:
    def __init__(self, catalog_repo: CatalogRepositoryPort) -> None:
        self._catalog_repo = catalog_repo

    def list_raw_templates(self) -> list[dict[str, Any]]:
        return self._catalog_repo.list_serialized_templates()


class ReportComputationCoordinator:
    def __init__(
        self,
        reports_repo: ReportsRepositoryPort,
        catalog_repo: CatalogRepositoryPort,
        scoring_engine: ScoringEngine,
    ) -> None:
        self._reports_repo = reports_repo
        self._catalog_repo = catalog_repo
        self._scoring_engine = scoring_engine

    def recompute_and_persist(
        self,
        user: AuthenticatedUser,
        report_id: str,
        birth_date: date,
        evaluation_date: date,
        stored_age: str,
        test_results: list[TestResult],
    ) -> str:
        age_str = ChronologicalAge.from_dates(birth_date, evaluation_date).format_spanish()
        templates_map = self._catalog_repo.get_templates_map()

        for test_result in test_results:
            template = templates_map.get(test_result.template_code)
            if template is None:
                continue
            computed = self._scoring_engine.evaluate(
                template=template,
                raw_scores=test_result.raw_scores,
                variant=test_result.variant,
            )
            test_result.apply_computed_analysis(computed)

        if age_str != stored_age or test_results:
            self._reports_repo.save_computed_results(
                user=user,
                report_id=report_id,
                age_at_evaluation=age_str,
                test_results=test_results,
            )
        return age_str

    @staticmethod
    def build_anonymized_case_payload(
        case: CaseSnapshot,
        anonymizer: AnonymizationSession,
        templates_by_code: dict[str, TestTemplate],
        age_str: str,
    ) -> dict[str, Any]:
        tests_payload: list[dict[str, Any]] = []
        for tr in case.test_results:
            tpl = templates_by_code.get(tr.template_code)
            analysis = tr.computed_analysis
            tests_payload.append({
                "template_code": tr.template_code,
                "test_name": tpl.name if tpl else tr.template_code,
                "variant": tr.variant,
                "behavioral_observation": tr.behavioral_observation,
                "summary_lines": analysis.summary_lines if analysis else [],
                "strengths": analysis.strengths if analysis else [],
                "weaknesses": analysis.weaknesses if analysis else [],
                "discrepancies": analysis.discrepancies if analysis else [],
            })

        raw_payload = {
            "report_type": case.clinical_perception.report_type.value,
            "patient_ref": PATIENT_TOKEN,
            "patient_gender": case.patient_gender.value,
            "age_at_evaluation": age_str,
            "education_level": case.education_level,
            "school_ref": SCHOOL_TOKEN,
            "evaluation_date": case.evaluation_date.isoformat(),
            "referral_source": case.referral_source,
            "reason_for_consultation": case.reason_for_consultation,
            "attitude_during_eval": case.attitude_during_eval,
            "tests_administrados": tests_payload,
            "mirada_clinica": case.clinical_perception.to_payload(),
        }
        return anonymizer.mask_structure(raw_payload)


class ComputeReportUseCase:
    def __init__(
        self,
        reports_repo: ReportsRepositoryPort,
        coordinator: ReportComputationCoordinator,
        event_bus: EventBusPort,
    ) -> None:
        self._reports_repo = reports_repo
        self._coordinator = coordinator
        self._event_bus = event_bus

    def execute(self, user: AuthenticatedUser, report_id: str) -> ComputeReportResult:
        normalized_id = _validate_uuid(report_id, ErrorCode.INVALID_REPORT_ID, "informe")
        ctx = self._reports_repo.load_computation_context(user, normalized_id)
        age_str = self._coordinator.recompute_and_persist(
            user=user,
            report_id=normalized_id,
            birth_date=ctx.birth_date,
            evaluation_date=ctx.evaluation_date,
            stored_age=ctx.stored_age_at_evaluation,
            test_results=ctx.test_results,
        )
        self._event_bus.publish(
            ReportComputedEvent(
                report_id=normalized_id,
                owner_id=user.user_id,
                age_at_evaluation=age_str,
                tests_count=len(ctx.test_results),
            )
        )
        return ComputeReportResult(
            age_at_evaluation=age_str,
            test_results=[tr.to_dict() for tr in ctx.test_results],
        )


class GenerateReportUseCase:
    def __init__(
        self,
        coordinator: ReportComputationCoordinator,
        reports_repo: ReportsRepositoryPort,
        catalog_repo: CatalogRepositoryPort,
        ai_generator: ReportGeneratorPort,
        event_bus: EventBusPort,
    ) -> None:
        self._coordinator = coordinator
        self._reports_repo = reports_repo
        self._catalog_repo = catalog_repo
        self._ai_generator = ai_generator
        self._event_bus = event_bus

    @staticmethod
    def _apply_anonymized_overrides(
        safe_payload: dict[str, Any],
        overrides: dict[str, str] | None,
        anonymizer: AnonymizationSession,
    ) -> None:
        if not overrides:
            return
        top_level_fields = ("reason_for_consultation", "attitude_during_eval")
        for field in top_level_fields:
            if field in overrides:
                safe_payload[field] = anonymizer.mask_text(overrides[field])

        mirada = safe_payload.get("mirada_clinica")
        if not isinstance(mirada, dict):
            return
        mirada_mapping = {
            "clinical_hypotheses": "hypotheses",
            "key_family_notes": "key_family_notes",
            "key_school_notes": "key_school_notes",
            "evaluation_period": "evaluation_period",
            "target_period": "target_period",
            "current_situation": "current_situation",
            "progress_and_work_done": "progress_and_work_done",
            "next_stage_objectives": "next_stage_objectives",
            "school_articulation": "school_articulation",
            "family_notifications": "family_notifications",
            "general_recommendations": "general_recommendations",
        }
        for override_key, mirada_key in mirada_mapping.items():
            if override_key in overrides:
                mirada[mirada_key] = anonymizer.mask_text(overrides[override_key])

    def execute(
        self,
        user: AuthenticatedUser,
        report_id: str,
        mode: GenerationMode = GenerationMode.AI_ASSISTED,
        anonymized_overrides: dict[str, str] | None = None,
    ) -> GenerateReportResult:
        normalized_id = _validate_uuid(report_id, ErrorCode.INVALID_REPORT_ID, "informe")
        ctx = self._reports_repo.load_generation_context(user, normalized_id)
        ctx.case.validate_ready_for_generation()

        age_str = self._coordinator.recompute_and_persist(
            user=user,
            report_id=normalized_id,
            birth_date=ctx.case.birth_date,
            evaluation_date=ctx.case.evaluation_date,
            stored_age=ctx.case.stored_age_at_evaluation,
            test_results=ctx.case.test_results,
        )

        templates_by_code = self._catalog_repo.get_templates_map()

        if mode == GenerationMode.TEMPLATE_FROM_REFERENCES:
            restored_sections = TemplateReportBuilder().build(
                case=ctx.case,
                templates_by_code=templates_by_code,
                style_examples=list(ctx.style_examples[:3]),
                age_str=age_str,
            )
        else:
            anonymizer = AnonymizationSession(
                patient_full_name=ctx.case.patient_full_name,
                patient_first_name=ctx.case.patient_first_name,
                school_name=ctx.case.school_name,
                professional_name=ctx.case.professional_full_name,
                patient_dni=ctx.case.clinical_perception.patient_dni,
                clinic_name=ctx.case.clinical_perception.clinic_name,
                clinic_address=ctx.case.clinical_perception.clinic_address,
            )
            safe_payload = self._coordinator.build_anonymized_case_payload(
                case=ctx.case,
                anonymizer=anonymizer,
                templates_by_code=templates_by_code,
                age_str=age_str,
            )
            self._apply_anonymized_overrides(safe_payload, anonymized_overrides, anonymizer)
            safe_examples = [anonymizer.mask_text(ex) for ex in ctx.style_examples[:3]]

            generated_masked = self._ai_generator.generate_full_report(
                anonymized_case_payload=safe_payload,
                anonymized_style_examples=safe_examples,
            )
            restored_sections = [
                ReportSection(
                    key=sec.key,
                    title=anonymizer.restore_text(sec.title),
                    content=anonymizer.restore_text(sec.content),
                    linked_test_code=sec.linked_test_code,
                )
                for sec in generated_masked
            ]

        self._reports_repo.save_generated_sections(
            user=user,
            report_id=normalized_id,
            sections=restored_sections,
            new_status=ReportStatus.REVIEW.value,
        )
        self._event_bus.publish(
            ReportGeneratedEvent(
                report_id=normalized_id,
                owner_id=user.user_id,
                sections_count=len(restored_sections),
            )
        )
        return GenerateReportResult(
            age_at_evaluation=age_str,
            sections=[sec.to_dict() for sec in restored_sections],
            status=ReportStatus.REVIEW.value,
        )


class PreviewAnonymizedUseCase:
    def __init__(
        self,
        coordinator: ReportComputationCoordinator,
        reports_repo: ReportsRepositoryPort,
        catalog_repo: CatalogRepositoryPort,
    ) -> None:
        self._coordinator = coordinator
        self._reports_repo = reports_repo
        self._catalog_repo = catalog_repo

    def execute(self, user: AuthenticatedUser, report_id: str) -> PreviewAnonymizedResult:
        normalized_id = _validate_uuid(report_id, ErrorCode.INVALID_REPORT_ID, "informe")
        ctx = self._reports_repo.load_generation_context(user, normalized_id)
        ctx.case.validate_ready_for_generation()

        age_str = ChronologicalAge.from_dates(
            ctx.case.birth_date, ctx.case.evaluation_date
        ).format_spanish()

        anonymizer = AnonymizationSession(
            patient_full_name=ctx.case.patient_full_name,
            patient_first_name=ctx.case.patient_first_name,
            school_name=ctx.case.school_name,
            professional_name=ctx.case.professional_full_name,
            patient_dni=ctx.case.clinical_perception.patient_dni,
            clinic_name=ctx.case.clinical_perception.clinic_name,
            clinic_address=ctx.case.clinical_perception.clinic_address,
        )
        safe_payload = self._coordinator.build_anonymized_case_payload(
            case=ctx.case,
            anonymizer=anonymizer,
            templates_by_code=self._catalog_repo.get_templates_map(),
            age_str=age_str,
        )
        mirada = safe_payload.get("mirada_clinica", {})
        return PreviewAnonymizedResult(
            age_at_evaluation=str(safe_payload.get("age_at_evaluation") or ""),
            reason_for_consultation=str(safe_payload.get("reason_for_consultation") or ""),
            attitude_during_eval=str(safe_payload.get("attitude_during_eval") or ""),
            clinical_hypotheses=str(mirada.get("hypotheses") or ""),
            key_family_notes=str(mirada.get("key_family_notes") or ""),
            key_school_notes=str(mirada.get("key_school_notes") or ""),
            style_examples_count=len(ctx.style_examples[:3]),
            tests_count=len(ctx.case.test_results),
            report_type=str(mirada.get("report_type") or safe_payload.get("report_type") or "tests"),
            evaluation_period=str(mirada.get("evaluation_period") or ""),
            target_period=str(mirada.get("target_period") or ""),
            current_situation=str(mirada.get("current_situation") or ""),
            progress_and_work_done=str(mirada.get("progress_and_work_done") or ""),
            next_stage_objectives=str(mirada.get("next_stage_objectives") or ""),
            school_articulation=str(mirada.get("school_articulation") or ""),
            family_notifications=str(mirada.get("family_notifications") or ""),
            general_recommendations=str(mirada.get("general_recommendations") or ""),
        )


class RegenerateSectionUseCase:
    def __init__(
        self,
        coordinator: ReportComputationCoordinator,
        reports_repo: ReportsRepositoryPort,
        catalog_repo: CatalogRepositoryPort,
        ai_generator: ReportGeneratorPort,
        event_bus: EventBusPort,
    ) -> None:
        self._coordinator = coordinator
        self._reports_repo = reports_repo
        self._catalog_repo = catalog_repo
        self._ai_generator = ai_generator
        self._event_bus = event_bus

    def execute(self, user: AuthenticatedUser, command: RegenerateSectionCommand) -> RegenerateSectionResult:
        normalized_id = _validate_uuid(command.report_id, ErrorCode.INVALID_REPORT_ID, "informe")
        ctx = self._reports_repo.load_section_regeneration_context(
            user=user,
            report_id=normalized_id,
            section_key=command.section_key,
        )
        age_str = self._coordinator.recompute_and_persist(
            user=user,
            report_id=normalized_id,
            birth_date=ctx.case.birth_date,
            evaluation_date=ctx.case.evaluation_date,
            stored_age=ctx.case.stored_age_at_evaluation,
            test_results=ctx.case.test_results,
        )

        anonymizer = AnonymizationSession(
            patient_full_name=ctx.case.patient_full_name,
            patient_first_name=ctx.case.patient_first_name,
            school_name=ctx.case.school_name,
            professional_name=ctx.case.professional_full_name,
            patient_dni=ctx.case.clinical_perception.patient_dni,
            clinic_name=ctx.case.clinical_perception.clinic_name,
            clinic_address=ctx.case.clinical_perception.clinic_address,
        )
        safe_payload = self._coordinator.build_anonymized_case_payload(
            case=ctx.case,
            anonymizer=anonymizer,
            templates_by_code=self._catalog_repo.get_templates_map(),
            age_str=age_str,
        )

        masked_new_content = self._ai_generator.regenerate_section(
            anonymized_case_payload=safe_payload,
            anonymized_section_title=anonymizer.mask_text(ctx.target_section.title),
            anonymized_current_content=anonymizer.mask_text(ctx.target_section.content),
            anonymized_instruction=anonymizer.mask_text(command.instruction),
        )
        restored_content = anonymizer.restore_text(masked_new_content)

        updated_sections = self._reports_repo.update_single_section_content(
            user=user,
            report_id=normalized_id,
            section_key=command.section_key,
            new_content=restored_content,
        )
        self._event_bus.publish(
            ReportSectionRegeneratedEvent(
                report_id=normalized_id,
                owner_id=user.user_id,
                section_key=command.section_key,
            )
        )
        return RegenerateSectionResult(sections=updated_sections)


class ExportReportDocxUseCase:
    def __init__(
        self,
        coordinator: ReportComputationCoordinator,
        reports_repo: ReportsRepositoryPort,
        catalog_repo: CatalogRepositoryPort,
        exporter: DocumentExporterPort,
        event_bus: EventBusPort,
    ) -> None:
        self._coordinator = coordinator
        self._reports_repo = reports_repo
        self._catalog_repo = catalog_repo
        self._exporter = exporter
        self._event_bus = event_bus

    def execute(
        self,
        user: AuthenticatedUser,
        report_id: str,
        include_signature_data: bool = True,
    ) -> ExportReportDocxResult:
        normalized_id = _validate_uuid(report_id, ErrorCode.INVALID_REPORT_ID, "informe")
        aggregate = self._reports_repo.load_export_aggregate(user, normalized_id)

        age_str = self._coordinator.recompute_and_persist(
            user=user,
            report_id=normalized_id,
            birth_date=aggregate.patient.birth_date,
            evaluation_date=aggregate.report.evaluation_date,
            stored_age=aggregate.report.age_at_evaluation,
            test_results=aggregate.test_results,
        )
        aggregate.report.age_at_evaluation = age_str

        if not include_signature_data:
            aggregate.profile = aggregate.profile.without_document_identity()

        signature_bytes = self._reports_repo.download_signature(
            user, aggregate.profile.signature_path
        )
        stream = self._exporter.export_docx(
            aggregate=aggregate,
            templates_by_code=self._catalog_repo.get_templates_map(),
            signature_bytes=signature_bytes,
        )
        filename = aggregate.build_export_filename()
        self._event_bus.publish(
            ReportExportedEvent(
                report_id=aggregate.report.id,
                owner_id=user.user_id,
                filename=filename,
            )
        )
        return ExportReportDocxResult(stream=stream, filename=filename)


class ExtractStyleExampleUseCase:
    MAX_FILE_BYTES = 5 * 1024 * 1024
    MAX_EXTRACTED_CHARS = 6000

    def __init__(self, extractor: StyleDocumentExtractorPort) -> None:
        self._extractor = extractor

    def execute(self, command: ExtractStyleExampleCommand) -> ExtractStyleExampleResult:
        if not command.content_bytes:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_EMPTY_TEXT,
                "El archivo seleccionado está vacío.",
            )
        if len(command.content_bytes) > self.MAX_FILE_BYTES:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_TOO_LARGE,
                "El archivo supera el límite máximo permitido de 5 MB.",
            )

        extracted = self._extractor.extract_text(command.filename, command.content_bytes)
        truncated = len(extracted) > self.MAX_EXTRACTED_CHARS
        final_text = extracted[: self.MAX_EXTRACTED_CHARS].rstrip() if truncated else extracted
        return ExtractStyleExampleResult(
            filename=command.filename,
            extracted_text=final_text,
            char_count=len(final_text),
            truncated=truncated,
        )
