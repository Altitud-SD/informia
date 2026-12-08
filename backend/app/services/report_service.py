from datetime import date
from io import BytesIO
from typing import Any
from fastapi import HTTPException, status

from app.models.domain import AuthenticatedUser, ReportBundle
from app.repositories.catalog_repository import get_template_by_code, get_templates_map
from app.repositories.reports_repository import ReportsRepository
from app.services.ai_service import generate_full_report_sections, regenerate_single_section
from app.services.anonymizer_service import AnonymizationSession
from app.services.docx_service import build_report_docx
from app.services.scoring_service import calculate_chronological_age, compute_test_analysis


class ReportService:
    """Application use-case service orchestrating scoring, anonymization, AI, and Word export."""

    def __init__(self, user: AuthenticatedUser) -> None:
        self._repo = ReportsRepository(user)

    @staticmethod
    def _parse_iso_date(value: str | None) -> date:
        return date.fromisoformat(str(value)[:10]) if value else date.today()

    def _recompute_bundle(self, bundle: ReportBundle) -> tuple[str, list[dict[str, Any]]]:
        birth = self._parse_iso_date(bundle.patient.get("birth_date"))
        eval_date = self._parse_iso_date(bundle.report.get("evaluation_date"))
        age_str = calculate_chronological_age(birth, eval_date)
        self._repo.update_report_age(bundle.report["id"], age_str)

        updated_tests: list[dict[str, Any]] = []
        for tr in bundle.test_results:
            tpl = get_template_by_code(tr["template_code"])
            if not tpl:
                updated_tests.append(tr)
                continue
            computed = compute_test_analysis(tpl, tr.get("raw_scores") or {}, variant=tr.get("variant"))
            self._repo.update_test_computed_analysis(tr["id"], computed)
            tr_copy = dict(tr)
            tr_copy["computed_analysis"] = computed
            updated_tests.append(tr_copy)
        return age_str, updated_tests

    @staticmethod
    def _build_anonymizer(bundle: ReportBundle) -> AnonymizationSession:
        full_name = str(bundle.patient.get("full_name") or "").strip()
        first_name = full_name.split()[0] if full_name else ""
        return AnonymizationSession(
            patient_full_name=full_name,
            patient_first_name=first_name,
            school_name=str(bundle.patient.get("school_name") or ""),
            professional_name=str(bundle.profile.get("full_name") or ""),
        )

    @staticmethod
    def _build_case_payload(
        bundle: ReportBundle,
        age_str: str,
        test_results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        templates = get_templates_map()
        tests_payload = []
        for tr in test_results:
            tpl = templates.get(tr["template_code"], {})
            analysis = tr.get("computed_analysis") or {}
            tests_payload.append({
                "template_code": tr["template_code"],
                "test_name": tpl.get("name", tr["template_code"]),
                "variant": tr.get("variant"),
                "behavioral_observation": tr.get("behavioral_observation") or "",
                "summary_lines": analysis.get("summary_lines") or [],
                "strengths": analysis.get("strengths") or [],
                "weaknesses": analysis.get("weaknesses") or [],
                "discrepancies": analysis.get("discrepancies") or [],
            })

        return {
            "patient_name": bundle.patient.get("full_name") or "",
            "patient_gender": bundle.patient.get("gender") or "X",
            "age_at_evaluation": age_str,
            "education_level": bundle.report.get("education_snapshot")
            or bundle.patient.get("education_level")
            or "",
            "school_name": bundle.patient.get("school_name") or "",
            "evaluation_date": str(bundle.report.get("evaluation_date") or ""),
            "referral_source": bundle.report.get("referral_source") or "",
            "reason_for_consultation": bundle.report.get("reason_for_consultation") or "",
            "attitude_during_eval": bundle.report.get("attitude_during_eval") or "",
            "tests_administrados": tests_payload,
            "mirada_clinica": bundle.report.get("clinical_perception") or {},
        }

    def compute(self, report_id: str) -> tuple[str, list[dict[str, Any]]]:
        bundle = self._repo.get_report_bundle(report_id)
        return self._recompute_bundle(bundle)

    def generate(self, report_id: str) -> tuple[str, list[dict[str, Any]]]:
        bundle = self._repo.get_report_bundle(report_id)
        age_str, updated_tests = self._recompute_bundle(bundle)

        anonymizer = self._build_anonymizer(bundle)
        case_payload = self._build_case_payload(bundle, age_str, updated_tests)
        style_examples = [str(x) for x in (bundle.profile.get("style_examples") or []) if x]

        sections = generate_full_report_sections(anonymizer, case_payload, style_examples)
        self._repo.update_generated_sections(report_id, sections, new_status="review")
        return age_str, sections

    def regenerate_section(self, report_id: str, section_key: str, instruction: str) -> list[dict[str, Any]]:
        bundle = self._repo.get_report_bundle(report_id)
        age_str, updated_tests = self._recompute_bundle(bundle)

        sections = list(bundle.report.get("generated_sections") or [])
        target_idx = next((i for i, s in enumerate(sections) if s.get("key") == section_key), None)
        if target_idx is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Sección no encontrada en el informe.",
            )

        target = sections[target_idx]
        anonymizer = self._build_anonymizer(bundle)
        case_payload = self._build_case_payload(bundle, age_str, updated_tests)

        new_content = regenerate_single_section(
            anonymizer=anonymizer,
            case_payload=case_payload,
            section_title=target.get("title", ""),
            current_content=target.get("content", ""),
            user_instruction=instruction,
        )
        sections[target_idx] = {**target, "content": new_content}
        self._repo.update_generated_sections(report_id, sections)
        return sections

    def export_docx(self, report_id: str) -> tuple[BytesIO, str]:
        bundle = self._repo.get_report_bundle(report_id)
        age_str, updated_tests = self._recompute_bundle(bundle)
        report = {**bundle.report, "age_at_evaluation": age_str}

        signature_bytes = self._repo.download_signature(bundle.profile.get("signature_path"))
        docx_stream = build_report_docx(
            profile=bundle.profile,
            patient=bundle.patient,
            report=report,
            test_results=updated_tests,
            templates_by_code=get_templates_map(),
            signature_bytes=signature_bytes,
        )
        safe_name = (bundle.patient.get("full_name") or "Paciente").strip().replace(" ", "_")
        return docx_stream, f"Informe_{safe_name}.docx"
