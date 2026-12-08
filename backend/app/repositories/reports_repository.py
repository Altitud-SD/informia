from typing import Any
from fastapi import HTTPException, status
from supabase import Client

from app.models.domain import AuthenticatedUser, ReportBundle
from app.repositories.supabase_client import create_user_supabase_client


class ReportsRepository:
    """Persistence layer for reports, patients, test results, and professional profiles."""

    def __init__(self, user: AuthenticatedUser) -> None:
        self._user = user
        self._sb: Client = create_user_supabase_client(user.access_token)

    def get_report_bundle(self, report_id: str) -> ReportBundle:
        rep_res = self._sb.table("reports").select("*").eq("id", report_id).maybe_single().execute()
        report = rep_res.data
        if not report:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Informe no encontrado.")

        pat_res = self._sb.table("patients").select("*").eq("id", report["patient_id"]).maybe_single().execute()
        patient = pat_res.data
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Paciente asociado no encontrado.",
            )

        prof_res = (
            self._sb.table("professional_profiles")
            .select("*")
            .eq("id", self._user.user_id)
            .maybe_single()
            .execute()
        )
        profile = prof_res.data or {
            "full_name": "",
            "title": "Lic. en Psicopedagogía",
            "license_info": "",
            "clinic_header": "",
            "contact_email": self._user.email,
            "phone": "",
            "style_examples": [],
        }

        tests_res = (
            self._sb.table("report_test_results")
            .select("*")
            .eq("report_id", report_id)
            .order("display_order")
            .order("created_at")
            .execute()
        )
        return ReportBundle(
            profile=profile,
            patient=patient,
            report=report,
            test_results=tests_res.data or [],
        )

    def update_report_age(self, report_id: str, age_str: str) -> None:
        self._sb.table("reports").update({"age_at_evaluation": age_str}).eq("id", report_id).execute()

    def update_test_computed_analysis(self, test_result_id: str, computed: dict[str, Any]) -> None:
        self._sb.table("report_test_results").update({"computed_analysis": computed}).eq("id", test_result_id).execute()

    def update_generated_sections(
        self,
        report_id: str,
        sections: list[dict[str, Any]],
        new_status: str | None = None,
    ) -> None:
        payload: dict[str, Any] = {"generated_sections": sections}
        if new_status:
            payload["status"] = new_status
        self._sb.table("reports").update(payload).eq("id", report_id).execute()

    def download_signature(self, signature_path: str | None) -> bytes | None:
        if not signature_path:
            return None
        try:
            return self._sb.storage.from_("signatures").download(signature_path)
        except Exception:
            return None
