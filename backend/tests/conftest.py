from datetime import date
import pytest

from app.domain.models import (
    AuthenticatedUser,
    ClinicalPerception,
    DiagnosisMode,
    Gender,
    Patient,
    ProfessionalProfile,
    Report,
    ReportAggregate,
    ReportSection,
    ReportStatus,
    TestResult,
    TestTemplate,
    TestTemplateGroup,
    TestTemplateItem,
)
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository


@pytest.fixture
def sample_user() -> AuthenticatedUser:
    return AuthenticatedUser(
        user_id="11111111-1111-1111-1111-111111111111",
        email="claudia@consultorio.com",
        access_token="token-abc",
    )


@pytest.fixture
def other_user() -> AuthenticatedUser:
    return AuthenticatedUser(
        user_id="22222222-2222-2222-2222-222222222222",
        email="otra@consultorio.com",
        access_token="token-xyz",
    )


@pytest.fixture
def sample_profile() -> ProfessionalProfile:
    return ProfessionalProfile(
        full_name="Lic. Claudia Fontana",
        title="Lic. en Psicopedagogía",
        license_info="M.N. 202946 / M.P. 175718",
        clinic_header="Consultorios Pellegrini",
        contact_email="claudia@consultorio.com",
        phone="1527312572",
        signature_path="11111111-1111-1111-1111-111111111111/signature.png",
        style_examples=("Informe modelo uno de [PACIENTE].", "Informe modelo dos."),
    )


@pytest.fixture
def sample_patient() -> Patient:
    return Patient(
        id="33333333-3333-3333-3333-333333333333",
        full_name="Rodrigo Alcaráz",
        birth_date=date(2015, 10, 31),
        gender=Gender.MASCULINE,
        school_name="Instituto Pellegrini",
        education_level="5° Año Primario",
    )


@pytest.fixture
def sample_perception() -> ClinicalPerception:
    return ClinicalPerception(
        hypotheses="Compromiso atencional sostenido con impacto en memoria operativa.",
        diagnosis_mode=DiagnosisMode.PRESUMPTIVE,
        diagnostic_impression="TDAH presentación inatenta",
        diagnostic_codes=("CIE-11: 6A05.0",),
        needs_cud=True,
        needs_mai=True,
        needs_at=False,
        key_family_notes="Rutinas visuales breves.",
        key_school_notes="Consignas segmentadas.",
        referrals=("Psicopedagogía", "Neurología"),
    )


@pytest.fixture
def sample_report(sample_patient: Patient, sample_perception: ClinicalPerception) -> Report:
    return Report(
        id="44444444-4444-4444-4444-444444444444",
        owner_id="11111111-1111-1111-1111-111111111111",
        patient_id=sample_patient.id,
        status=ReportStatus.DRAFT,
        report_title="INFORME PSICOPEDAGÓGICO",
        evaluation_date=date(2026, 10, 5),
        age_at_evaluation="",
        education_snapshot="5° Año Primario",
        referral_source="Neurólogo tratante",
        reason_for_consultation="Dificultad atencional en Rodrigo Alcaráz.",
        attitude_during_eval="Buena disposición en Instituto Pellegrini.",
        clinical_perception=sample_perception,
        generated_sections=[
            ReportSection(
                key="motivo_consulta",
                title="Motivo de consulta",
                content="Consulta de Rodrigo.",
                linked_test_code=None,
            ),
            ReportSection(
                key="analisis_wisc_v",
                title="WISC-V",
                content="Análisis cognitivo de Rodrigo.",
                linked_test_code="wisc_v",
            ),
        ],
    )


@pytest.fixture
def sample_test_results(sample_report: Report) -> list[TestResult]:
    return [
        TestResult(
            id="55555555-5555-5555-5555-555555555555",
            report_id=sample_report.id,
            template_code="wisc_v",
            variant=None,
            display_order=0,
            raw_scores={
                "icv": "105",
                "ive": "110",
                "irf": "95",
                "imt": "72",
                "ivp": "85",
                "cit": "91",
                "cubos": "11",
                "digitos": "5",
            },
            computed_analysis=None,
            behavioral_observation="Se dispersa en ítems auditivos.",
        ),
        TestResult(
            id="66666666-6666-6666-6666-666666666666",
            report_id=sample_report.id,
            template_code="snap_iv",
            variant="Familia",
            display_order=1,
            raw_scores={
                "inatencion": {"score": "1,88", "cutoff": "1.78"},
                "hiperactividad_impulsividad": {"score": "0.55", "cutoff": "1.44"},
            },
            computed_analysis=None,
            behavioral_observation="Marcada inatención en casa.",
        ),
    ]


@pytest.fixture
def sample_aggregate(
    sample_profile: ProfessionalProfile,
    sample_patient: Patient,
    sample_report: Report,
    sample_test_results: list[TestResult],
) -> ReportAggregate:
    return ReportAggregate(
        profile=sample_profile,
        patient=sample_patient,
        report=sample_report,
        test_results=sample_test_results,
    )


@pytest.fixture
def real_catalog_repo() -> JsonCatalogRepository:
    return JsonCatalogRepository()


@pytest.fixture
def sample_custom_template() -> TestTemplate:
    return TestTemplate(
        code="custom_fallback",
        name="Custom Fallback",
        short_name="Custom",
        category="cognitive",
        ui_type="generic",
        has_chart=False,
        variants=(),
        description="",
        groups=(
            TestTemplateGroup(
                id="g1",
                label="Grupo",
                score_kind="unknown_kind",
                items=(TestTemplateItem(key="k1", label="Item 1"),),
            ),
        ),
    )
