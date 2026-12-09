import pytest

from app.domain.exceptions import (
    ErrorCode,
    ExternalDependencyError,
    ResourceNotFoundError,
    ValidationDomainError,
)
from app.domain.models import (
    AuthenticatedUser,
    ComputedTestAnalysis,
    DiagnosisMode,
    Gender,
    ReportSection,
    ReportStatus,
    TestResult,
)
from app.infrastructure.config import Settings
from app.infrastructure.persistence.supabase_reports_repository import SupabaseReportsRepository
from tests.integration.sqlite_supabase_harness import SqliteSupabaseHarness


@pytest.fixture
def harness() -> SqliteSupabaseHarness:
    db = SqliteSupabaseHarness()
    yield db
    db.close()


@pytest.fixture
def repo(monkeypatch: pytest.MonkeyPatch, harness: SqliteSupabaseHarness) -> SupabaseReportsRepository:
    settings = Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-key",
        supabase_service_key="",
        supabase_jwt_secret="",
        gemini_api_key="",
        gemini_model="gemini-3.5-flash-lite",
        cors_origins=("http://localhost:3000",),
        ai_timeout_ms=10000,
        ai_max_retries=1,
        supabase_timeout_seconds=10,
    )
    monkeypatch.setattr(
        "app.infrastructure.persistence.supabase_reports_repository.create_user_supabase_client",
        lambda _settings, token: harness.client_for_user(
            "11111111-1111-1111-1111-111111111111"
            if token == "token-abc"
            else "22222222-2222-2222-2222-222222222222"
        ),
    )
    return SupabaseReportsRepository(settings)


def _seed_full_case(harness: SqliteSupabaseHarness, user_id: str, report_id: str) -> None:
    patient_id = "33333333-3333-3333-3333-333333333333"
    harness.seed_profile(
        user_id,
        signature_path=f"{user_id}/sig.png",
        style_examples=["Ejemplo 1", "  "],
    )
    harness.seed_patient(patient_id, user_id)
    harness.seed_report(
        report_id,
        user_id,
        patient_id,
        clinical_perception={
            "hypotheses": "Atención lábil.",
            "diagnosis_mode": "confirmed",
            "diagnostic_codes": ["CIE-11: 6A05.0"],
            "referrals": ["Psicopedagogía"],
        },
        generated_sections=[
            {"key": "sec1", "title": "Motivo", "content": "Contenido original"},
            {"key": "sec2", "title": "Conclusiones", "content": "Conclusión inicial"},
        ],
    )
    harness.seed_test_result(
        "t-second",
        user_id,
        report_id,
        template_code="snap_iv",
        variant="Familia",
        display_order=1,
        raw_scores={"inatencion": {"score": "2.0"}},
    )
    harness.seed_test_result(
        "t-first",
        user_id,
        report_id,
        template_code="wisc_v",
        display_order=0,
        raw_scores={"cit": "90"},
    )
    harness.storage_objects[("signatures", f"{user_id}/sig.png")] = b"PNGDATA"


def test_repository_loads_projections_ordered_and_enforces_rls(
    harness: SqliteSupabaseHarness,
    repo: SupabaseReportsRepository,
    sample_user: AuthenticatedUser,
    other_user: AuthenticatedUser,
):
    report_id = "44444444-4444-4444-4444-444444444444"
    _seed_full_case(harness, sample_user.user_id, report_id)

    comp = repo.load_computation_context(sample_user, report_id)
    assert [tr.id for tr in comp.test_results] == ["t-first", "t-second"]

    gen = repo.load_generation_context(sample_user, report_id)
    assert gen.case.clinical_perception.diagnosis_mode == DiagnosisMode.CONFIRMED
    assert gen.style_examples == ("Ejemplo 1",)

    regen = repo.load_section_regeneration_context(sample_user, report_id, "sec2")
    assert regen.target_section.key == "sec2"
    assert regen.target_section.content == "Conclusión inicial"

    agg = repo.load_export_aggregate(sample_user, report_id)
    assert agg.patient.gender == Gender.MASCULINE
    assert agg.report.status == ReportStatus.DRAFT
    assert len(agg.report.generated_sections) == 2

    with pytest.raises(ResourceNotFoundError) as exc_info:
        repo.load_computation_context(other_user, report_id)
    assert exc_info.value.code == ErrorCode.REPORT_NOT_FOUND


def test_repository_rpc_batch_computation_section_update_and_signature(
    harness: SqliteSupabaseHarness,
    repo: SupabaseReportsRepository,
    sample_user: AuthenticatedUser,
):
    report_id = "44444444-4444-4444-4444-444444444444"
    _seed_full_case(harness, sample_user.user_id, report_id)

    analysis = ComputedTestAnalysis(None, [{"label": "CIT", "score": "90"}], [], [], [], ["CIT: 90"], [])
    tr = TestResult("t-first", report_id, "wisc_v", None, 0, {}, analysis, "")
    repo.save_computed_results(sample_user, report_id, "10 años y 11 meses", [tr])

    reloaded = repo.load_computation_context(sample_user, report_id)
    assert reloaded.stored_age_at_evaluation == "10 años y 11 meses"

    updated = repo.update_single_section_content(sample_user, report_id, "sec1", "Texto nuevo")
    assert updated[0]["content"] == "Texto nuevo"
    assert updated[1]["content"] == "Conclusión inicial"

    repo.save_generated_sections(
        sample_user,
        report_id,
        [ReportSection("s", "S", "C")],
        "review",
    )
    exported = repo.load_export_aggregate(sample_user, report_id)
    assert exported.report.status == ReportStatus.REVIEW
    assert exported.report.generated_sections[0].key == "s"

    assert repo.download_signature(sample_user, f"{sample_user.user_id}/sig.png") == b"PNGDATA"
    assert repo.download_signature(sample_user, None) is None
    harness.fail_storage = True
    assert repo.download_signature(sample_user, f"{sample_user.user_id}/sig.png") is None


def test_repository_validation_and_error_mapping(
    harness: SqliteSupabaseHarness,
    repo: SupabaseReportsRepository,
    sample_user: AuthenticatedUser,
):
    report_id = "44444444-4444-4444-4444-444444444444"
    patient_id = "33333333-3333-3333-3333-333333333333"
    harness.seed_patient(patient_id, sample_user.user_id, birth_date="")
    harness.seed_report(report_id, sample_user.user_id, patient_id, evaluation_date="bad-date")

    with pytest.raises(ValidationDomainError) as exc_empty_birth:
        repo.load_computation_context(sample_user, report_id)
    assert exc_empty_birth.value.code == ErrorCode.REPORT_INVALID_BIRTH_DATE

    harness.seed_patient(patient_id, sample_user.user_id, birth_date="bad-date")
    with pytest.raises(ValidationDomainError) as exc_birth:
        repo.load_computation_context(sample_user, report_id)
    assert exc_birth.value.code == ErrorCode.REPORT_INVALID_BIRTH_DATE

    harness.seed_patient(patient_id, sample_user.user_id, birth_date="2015-01-01")
    with pytest.raises(ValidationDomainError) as exc_eval:
        repo.load_computation_context(sample_user, report_id)
    assert exc_eval.value.code == ErrorCode.REPORT_INVALID_EVALUATION_DATE

    harness.conn.execute("PRAGMA ignore_check_constraints = ON;")
    harness.conn.execute("UPDATE patients SET gender = 'Z' WHERE id = ?", (patient_id,))
    harness.conn.execute(
        "UPDATE reports SET evaluation_date = '2026-10-05', status = 'weird', "
        "clinical_perception = '{\"diagnosis_mode\":\"other\"}' WHERE id = ?",
        (report_id,),
    )
    harness.conn.commit()
    gen_fallback = repo.load_generation_context(sample_user, report_id)
    assert gen_fallback.case.patient_gender == Gender.NEUTRAL
    assert gen_fallback.case.clinical_perception.diagnosis_mode == DiagnosisMode.PRESUMPTIVE
    exp_fallback = repo.load_export_aggregate(sample_user, report_id)
    assert exp_fallback.report.status == ReportStatus.DRAFT

    harness.seed_report(report_id, sample_user.user_id, patient_id, generated_sections=[])
    with pytest.raises(ValidationDomainError) as exc_no_sec:
        repo.load_section_regeneration_context(sample_user, report_id, "sec1")
    assert exc_no_sec.value.code == ErrorCode.REPORT_NO_SECTIONS_TO_REGENERATE

    harness.seed_report(
        report_id,
        sample_user.user_id,
        patient_id,
        generated_sections=[{"key": "sec1", "title": "T", "content": "C"}],
    )
    with pytest.raises(ValidationDomainError) as exc_missing_sec:
        repo.load_section_regeneration_context(sample_user, report_id, "unknown")
    assert exc_missing_sec.value.code == ErrorCode.REPORT_SECTION_NOT_FOUND

    with pytest.raises(ValidationDomainError) as exc_upd_missing:
        repo.update_single_section_content(sample_user, report_id, "unknown", "X")
    assert exc_upd_missing.value.code == ErrorCode.REPORT_SECTION_NOT_FOUND

    with pytest.raises(ResourceNotFoundError):
        repo.load_section_regeneration_context(sample_user, "99999999-9999-9999-9999-999999999999", "sec1")


def test_repository_maps_database_failures_to_persistence_error(
    harness: SqliteSupabaseHarness,
    repo: SupabaseReportsRepository,
    sample_user: AuthenticatedUser,
):
    report_id = "44444444-4444-4444-4444-444444444444"
    _seed_full_case(harness, sample_user.user_id, report_id)

    harness.fail_on_table = "reports"
    with pytest.raises(ExternalDependencyError) as exc1:
        repo.load_computation_context(sample_user, report_id)
    assert exc1.value.code == ErrorCode.PERSISTENCE_ERROR

    with pytest.raises(ExternalDependencyError):
        repo.save_generated_sections(sample_user, report_id, [], "draft")

    harness.fail_on_table = "professional_profiles"
    with pytest.raises(ExternalDependencyError):
        repo.load_generation_context(sample_user, report_id)

    harness.fail_on_table = None
    harness.fail_on_rpc = "save_report_computation"
    with pytest.raises(ExternalDependencyError):
        repo.save_computed_results(sample_user, report_id, "10 años", [])

    harness.fail_on_rpc = "get_report_section_for_regeneration"
    with pytest.raises(ExternalDependencyError):
        repo.load_section_regeneration_context(sample_user, report_id, "sec1")

    harness.fail_on_rpc = "update_report_section_content"
    with pytest.raises(ExternalDependencyError):
        repo.update_single_section_content(sample_user, report_id, "sec1", "X")
