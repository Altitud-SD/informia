from io import BytesIO
from fastapi import HTTPException
from fastapi.testclient import TestClient
import pytest

from app.application.use_cases import (
    CatalogUseCase,
    ComputeReportUseCase,
    ExportReportDocxUseCase,
    GenerateReportUseCase,
    RegenerateSectionUseCase,
    ReportComputationCoordinator,
)
from app.domain.exceptions import ErrorCode, ExternalDependencyError
from app.domain.models import AuthenticatedUser, ReportSection
from app.domain.ports import ReportGeneratorPort
from app.domain.services.scoring_engine import ScoringEngine
from app.infrastructure.config import Settings
from app.infrastructure.events.in_memory_bus import InMemoryEventBus
from app.infrastructure.export.docx_report_exporter import DocxReportExporter
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository
from app.infrastructure.persistence.supabase_reports_repository import SupabaseReportsRepository
from app.main import create_app
from app.presentation.dependencies import (
    get_catalog_use_case,
    get_compute_report_use_case,
    get_current_user,
    get_export_report_docx_use_case,
    get_generate_report_use_case,
    get_regenerate_section_use_case,
)
from tests.integration.sqlite_supabase_harness import SqliteSupabaseHarness


class StubAiGenerator(ReportGeneratorPort):
    def __init__(self) -> None:
        self.error_to_raise: Exception | None = None

    def generate_full_report(self, anonymized_case_payload, anonymized_style_examples):
        if self.error_to_raise:
            raise self.error_to_raise
        return [
            ReportSection(
                key="motivo_consulta",
                title="Motivo de consulta",
                content="Consulta por atención de [PACIENTE] en [ESCUELA].",
                linked_test_code=None,
            ),
            ReportSection(
                key="wisc_v",
                title="WISC-V",
                content="Perfil cognitivo de [PACIENTE].",
                linked_test_code="wisc_v",
            ),
        ]

    def regenerate_section(
        self,
        anonymized_case_payload,
        anonymized_section_title,
        anonymized_current_content,
        anonymized_instruction,
    ):
        if self.error_to_raise:
            raise self.error_to_raise
        return f"Actualizado: {anonymized_instruction} para [PACIENTE]."


@pytest.fixture
def api_harness(monkeypatch: pytest.MonkeyPatch):
    db = SqliteSupabaseHarness()
    settings = Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon",
        supabase_service_key="",
        supabase_jwt_secret="",
        gemini_api_key="AIzaTest",
        gemini_model="gemini-3.5-flash-lite",
        cors_origins=("http://localhost:3000",),
        ai_timeout_ms=10000,
        ai_max_retries=1,
        supabase_timeout_seconds=10,
    )
    monkeypatch.setattr(
        "app.infrastructure.persistence.supabase_reports_repository.create_user_supabase_client",
        lambda _s, token: db.client_for_user(token),
    )

    catalog_repo = JsonCatalogRepository()
    reports_repo = SupabaseReportsRepository(settings)
    ai_gen = StubAiGenerator()
    exporter = DocxReportExporter()
    bus = InMemoryEventBus()
    coordinator = ReportComputationCoordinator(reports_repo, catalog_repo, ScoringEngine())

    app = create_app()

    async def fake_user_dep(authorization: str | None = None):
        if not authorization:
            from app.domain.exceptions import AuthenticationError

            raise AuthenticationError(ErrorCode.AUTH_MISSING_TOKEN, "Falta el encabezado Authorization.")
        token = authorization.replace("Bearer ", "").strip()
        return AuthenticatedUser(user_id=token, email="claudia@consultorio.com", access_token=token)

    from fastapi import Header

    async def fake_user_header(authorization: str | None = Header(default=None)):
        return await fake_user_dep(authorization)

    app.dependency_overrides[get_current_user] = fake_user_header
    app.dependency_overrides[get_catalog_use_case] = lambda: CatalogUseCase(catalog_repo)
    app.dependency_overrides[get_compute_report_use_case] = lambda: ComputeReportUseCase(
        reports_repo, coordinator, bus
    )
    app.dependency_overrides[get_generate_report_use_case] = lambda: GenerateReportUseCase(
        coordinator, reports_repo, catalog_repo, ai_gen, bus
    )
    app.dependency_overrides[get_regenerate_section_use_case] = lambda: RegenerateSectionUseCase(
        coordinator, reports_repo, catalog_repo, ai_gen, bus
    )
    app.dependency_overrides[get_export_report_docx_use_case] = lambda: ExportReportDocxUseCase(
        coordinator, reports_repo, catalog_repo, exporter, bus
    )

    @app.get("/api/py/_test-http-exc")
    def _raise_http():
        raise HTTPException(status_code=403, detail="Acceso denegado")

    @app.get("/api/py/_test-unhandled")
    def _raise_unhandled():
        raise RuntimeError("Unexpected secret trace")

    client = TestClient(app, raise_server_exceptions=False)
    yield client, db, ai_gen
    db.close()


def _seed_case(db: SqliteSupabaseHarness, user_id: str, report_id: str) -> None:
    patient_id = "33333333-3333-3333-3333-333333333333"
    db.seed_profile(user_id, style_examples=["Ejemplo"])
    db.seed_patient(patient_id, user_id, full_name="Rodrigo Alcaráz", birth_date="2015-10-31")
    db.seed_report(
        report_id,
        user_id,
        patient_id,
        evaluation_date="2026-10-05",
        clinical_perception={"hypotheses": "Compromiso atencional."},
    )
    db.seed_test_result(
        "55555555-5555-5555-5555-555555555555",
        user_id,
        report_id,
        template_code="wisc_v",
        display_order=0,
        raw_scores={"icv": "102", "cit": "90"},
    )


def test_health_and_catalog_endpoints(api_harness):
    client, _db, _ai = api_harness
    assert client.get("/api/py/health").json() == {"status": "ok"}
    cat_res = client.get("/api/py/catalog")
    assert cat_res.status_code == 200
    assert len(cat_res.json()["templates"]) == 16


def test_full_happy_path_compute_generate_regenerate_and_export(api_harness):
    client, db, _ai = api_harness
    user_id = "11111111-1111-1111-1111-111111111111"
    report_id = "44444444-4444-4444-4444-444444444444"
    _seed_case(db, user_id, report_id)
    headers = {"Authorization": f"Bearer {user_id}"}

    comp = client.post(f"/api/py/reports/{report_id}/compute", headers=headers)
    assert comp.status_code == 200
    assert comp.json()["age_at_evaluation"] == "10 años y 11 meses"

    gen = client.post(f"/api/py/reports/{report_id}/generate", headers=headers)
    assert gen.status_code == 200
    assert gen.json()["status"] == "review"
    assert "Rodrigo" in gen.json()["sections"][0]["content"]

    regen = client.post(
        f"/api/py/reports/{report_id}/regenerate-section",
        headers=headers,
        json={"section_key": "motivo_consulta", "instruction": "Resumir"},
    )
    assert regen.status_code == 200
    assert "Actualizado: Resumir para Rodrigo." == regen.json()["sections"][0]["content"]

    exp = client.get(f"/api/py/reports/{report_id}/export/docx", headers=headers)
    assert exp.status_code == 200
    assert exp.headers["content-type"].startswith(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert exp.content[:2] == b"PK"


def test_endpoint_error_codes_and_http_statuses(api_harness):
    client, db, ai = api_harness
    user_id = "11111111-1111-1111-1111-111111111111"
    other_id = "22222222-2222-2222-2222-222222222222"
    report_id = "44444444-4444-4444-4444-444444444444"
    _seed_case(db, user_id, report_id)
    headers = {"Authorization": f"Bearer {user_id}"}

    r_unauth = client.post(f"/api/py/reports/{report_id}/compute")
    assert r_unauth.status_code == 401
    assert r_unauth.json()["code"] == ErrorCode.AUTH_MISSING_TOKEN.value

    r_bad_uuid = client.post("/api/py/reports/not-a-uuid/compute", headers=headers)
    assert r_bad_uuid.status_code == 400
    assert r_bad_uuid.json()["code"] == ErrorCode.INVALID_REPORT_ID.value

    r_not_found = client.post(
        f"/api/py/reports/{report_id}/compute",
        headers={"Authorization": f"Bearer {other_id}"},
    )
    assert r_not_found.status_code == 404
    assert r_not_found.json()["code"] == ErrorCode.REPORT_NOT_FOUND.value

    r_422 = client.post(
        f"/api/py/reports/{report_id}/regenerate-section",
        headers=headers,
        json={"section_key": ""},
    )
    assert r_422.status_code == 422
    assert r_422.json()["code"] == ErrorCode.VALIDATION_ERROR.value
    assert r_422.json()["errors"]

    r_no_sec = client.post(
        f"/api/py/reports/{report_id}/regenerate-section",
        headers=headers,
        json={"section_key": "motivo_consulta", "instruction": "X"},
    )
    assert r_no_sec.status_code == 400
    assert r_no_sec.json()["code"] == ErrorCode.REPORT_NO_SECTIONS_TO_REGENERATE.value

    ai.error_to_raise = ExternalDependencyError(ErrorCode.AI_RATE_LIMITED, "Límite", http_status=429)
    r_429 = client.post(f"/api/py/reports/{report_id}/generate", headers=headers)
    assert r_429.status_code == 429
    assert r_429.json()["code"] == ErrorCode.AI_RATE_LIMITED.value

    ai.error_to_raise = ExternalDependencyError(ErrorCode.AI_TIMEOUT, "Timeout", http_status=504)
    r_504 = client.post(f"/api/py/reports/{report_id}/generate", headers=headers)
    assert r_504.status_code == 504
    assert r_504.json()["code"] == ErrorCode.AI_TIMEOUT.value

    db.fail_on_table = "reports"
    r_503 = client.get(f"/api/py/reports/{report_id}/export/docx", headers=headers)
    assert r_503.status_code == 503
    assert r_503.json()["code"] == ErrorCode.PERSISTENCE_ERROR.value
    db.fail_on_table = None

    r_http_exc = client.get("/api/py/_test-http-exc")
    assert r_http_exc.status_code == 403
    assert r_http_exc.json()["code"] == "HTTP_403"

    r_500 = client.get("/api/py/_test-unhandled")
    assert r_500.status_code == 500
    assert r_500.json()["code"] == ErrorCode.INTERNAL_SERVER_ERROR.value
    assert "Unexpected secret trace" not in r_500.text
