from datetime import date
import pytest

from app.domain.events import ReportComputedEvent
from app.domain.exceptions import (
    AuthenticationError,
    ConfigurationError,
    ConflictDomainError,
    ErrorCode,
    ExternalDependencyError,
    ResourceNotFoundError,
    ValidationDomainError,
)
from app.domain.models import (
    CaseSnapshot,
    ChronologicalAge,
    ClinicalPerception,
    ComputedTestAnalysis,
    DiagnosisMode,
    Gender,
    Patient,
    ProfessionalProfile,
    Report,
    ReportAggregate,
    ReportSection,
    ReportStatus,
    ReportType,
    TestResult,
    parse_style_examples,
)
from app.domain.services.template_report_builder import TemplateReportBuilder


def test_chronological_age_calculates_exact_years_and_months():
    age = ChronologicalAge.from_dates(date(2016, 1, 8), date(2024, 5, 10))
    assert age.years == 8
    assert age.months == 4
    assert age.format_spanish() == "8 años y 4 meses"


def test_chronological_age_adjusts_month_when_day_precedes_birth_day():
    age = ChronologicalAge.from_dates(date(2016, 5, 20), date(2024, 5, 10))
    assert age.years == 7
    assert age.months == 11
    assert age.format_spanish() == "7 años y 11 meses"


def test_chronological_age_formats_singular_month_exact_years_and_infants():
    assert ChronologicalAge.from_dates(date(2020, 5, 16), date(2025, 5, 16)).format_spanish() == "5 años"
    assert ChronologicalAge.from_dates(date(2020, 5, 16), date(2025, 6, 16)).format_spanish() == "5 años y 1 mes"
    assert ChronologicalAge.from_dates(date(2025, 1, 10), date(2025, 2, 10)).format_spanish() == "1 mes"
    assert ChronologicalAge.from_dates(date(2025, 1, 10), date(2025, 10, 10)).format_spanish() == "9 meses"


def test_chronological_age_raises_when_evaluation_before_birth():
    with pytest.raises(ValidationDomainError) as exc_info:
        ChronologicalAge.from_dates(date(2020, 5, 16), date(2019, 1, 1))
    assert exc_info.value.code == ErrorCode.REPORT_EVALUATION_BEFORE_BIRTH
    assert exc_info.value.http_status == 400


def test_professional_profile_formats_header_and_signature_filtering_blanks():
    profile = ProfessionalProfile(
        full_name="Lic. Claudia Fontana",
        title="Lic. en Psicopedagogía",
        license_info="M.N. 202946",
        clinic_header="  ",
        contact_email="claudia@mail.com",
        phone="1155554444",
        signature_path=None,
        style_examples=(),
    )
    assert profile.display_header_lines() == (
        "Lic. en Psicopedagogía",
        "Lic. Claudia Fontana",
        "claudia@mail.com",
        "Tel: 1155554444",
    )
    assert profile.display_signature_lines() == (
        "Lic. Claudia Fontana",
        "Lic. en Psicopedagogía",
        "M.N. 202946",
    )


def test_patient_first_name_handles_empty_and_compound_names():
    p1 = Patient("1", "  Rodrigo Alcaráz ", date(2015, 1, 1), Gender.MASCULINE, "", "")
    p2 = Patient("2", "   ", date(2015, 1, 1), Gender.NEUTRAL, "", "")
    assert p1.first_name() == "Rodrigo"
    assert p2.first_name() == ""


def test_clinical_perception_meaningful_content_and_payload():
    empty = ClinicalPerception("", DiagnosisMode.DESCRIPTIVE_ONLY, "", (), False, False, False, "", "", ())
    assert empty.has_meaningful_content() is False
    populated = ClinicalPerception(
        "Hipótesis", DiagnosisMode.CONFIRMED, "Dislexia", ("6A03",), True, False, True, "Fam", "Esc", ("TO",)
    )
    assert populated.has_meaningful_content() is True
    assert populated.to_payload()["diagnosis_mode"] == "confirmed"
    assert populated.to_payload()["referrals"] == ["TO"]


def test_case_snapshot_validates_ready_for_generation():
    empty_perception = ClinicalPerception("", DiagnosisMode.PRESUMPTIVE, "", (), False, False, False, "", "", ())
    case = CaseSnapshot(
        report_id="r1",
        patient_full_name="Ana",
        patient_first_name="Ana",
        patient_gender=Gender.FEMININE,
        school_name="",
        professional_full_name="",
        birth_date=date(2016, 1, 1),
        evaluation_date=date(2025, 1, 1),
        stored_age_at_evaluation="",
        education_level="",
        referral_source="",
        reason_for_consultation="   ",
        attitude_during_eval="",
        clinical_perception=empty_perception,
        test_results=[],
    )
    with pytest.raises(ValidationDomainError) as exc_info:
        case.validate_ready_for_generation()
    assert exc_info.value.code == ErrorCode.REPORT_INSUFFICIENT_DATA_FOR_GENERATION


def test_report_section_computed_analysis_test_result_and_aggregate_serialization(sample_aggregate: ReportAggregate):
    sec = ReportSection("k", "Título", "Texto", "wisc_v")
    assert sec.to_dict()["linked_test_code"] == "wisc_v"

    analysis = ComputedTestAnalysis(
        variant=None,
        rows=[{"label": "ICV", "score": "100"}],
        strengths=[],
        weaknesses=[],
        discrepancies=[],
        summary_lines=["ICV: 100"],
        chart_series=[],
        counts={"inatencion": {"adultez": 5, "infancia": 6}},
    )
    assert analysis.to_dict()["counts"]["inatencion"]["adultez"] == 5

    tr = sample_aggregate.test_results[0]
    assert tr.to_dict()["computed_analysis"] == {}
    tr.apply_computed_analysis(analysis)
    assert tr.to_dict()["computed_analysis"]["summary_lines"] == ["ICV: 100"]

    age_str = sample_aggregate.report.update_age(ChronologicalAge(10, 11))
    assert age_str == "10 años y 11 meses"
    assert sample_aggregate.effective_education_level() == "5° Año Primario"
    assert sample_aggregate.build_export_filename() == "Informe_Rodrigo_Alcaráz.docx"


def test_exception_hierarchy_status_codes_and_events():
    assert AuthenticationError(ErrorCode.AUTH_INVALID_TOKEN, "x").http_status == 401
    assert ConfigurationError(ErrorCode.AI_NOT_CONFIGURED, "x").http_status == 500
    assert ResourceNotFoundError(ErrorCode.REPORT_NOT_FOUND, "x").http_status == 404
    assert ConflictDomainError(ErrorCode.VALIDATION_ERROR, "x").http_status == 409
    assert ExternalDependencyError(ErrorCode.AI_TIMEOUT, "x", 504).http_status == 504
    evt = ReportComputedEvent(report_id="r", owner_id="u", age_at_evaluation="8 años", tests_count=2)
    assert evt.event_id and evt.occurred_at


def test_parse_style_examples_and_evolutive_template_builder():
    tests_legacy, evo_legacy = parse_style_examples(["A", "B", " ", "C", "D"])
    assert tests_legacy == ("A", "B", "C")
    assert evo_legacy == ()

    tests_map, evo_map = parse_style_examples({
        "tests": ["T1"],
        "evolutive": ["E1", "E2", "E3", "E4"],
    })
    assert tests_map == ("T1",)
    assert evo_map == ("E1", "E2", "E3")

    evo_perception = ClinicalPerception(
        hypotheses="",
        diagnosis_mode=DiagnosisMode.CONFIRMED,
        diagnostic_impression="Dislexia",
        diagnostic_codes=("F81.0",),
        needs_cud=False,
        needs_mai=True,
        needs_at=False,
        key_family_notes="",
        key_school_notes="Tiempo extendido en consignas",
        referrals=("Psicopedagogía",),
        report_type=ReportType.EVOLUTIVE,
        evaluation_period="Ciclo 2026",
        target_period="Ciclo 2027",
        current_situation="Mejoría en comprensión lectora.",
        progress_and_work_done="Conciencia fonológica consolidada.",
        next_stage_objectives="Automatización de lectura fluida.",
        school_articulation="Reunión con equipo directivo.",
        family_notifications="Se notificaron logros a los padres.",
    )
    evo_case = CaseSnapshot(
        report_id="r-evo",
        patient_full_name="Luna Molas",
        patient_first_name="Luna",
        patient_gender=Gender.FEMININE,
        school_name="Escuela 1",
        professional_full_name="Lic. Claudia",
        birth_date=date(2020, 11, 27),
        evaluation_date=date(2026, 12, 15),
        stored_age_at_evaluation="6 años",
        education_level="1er grado",
        referral_source="",
        reason_for_consultation="",
        attitude_during_eval="",
        clinical_perception=evo_perception,
        test_results=[],
    )
    evo_case.validate_ready_for_generation()
    sections = TemplateReportBuilder().build(
        case=evo_case,
        templates_by_code={},
        style_examples=["PLAN DE TRATAMIENTO TRABAJADO\nOBJETIVOS TERAPÉUTICOS PARA 2027"],
        age_str="6 años",
    )
    keys = [s.key for s in sections]
    assert keys == [
        "informe_evolutivo",
        "avances_y_plan_trabajado",
        "objetivos_proxima_etapa",
        "articulacion_y_notificacion",
        "orientaciones_y_recomendaciones",
    ]
    assert "Dislexia (F81.0)" in sections[0].content
    assert "Automatización de lectura fluida." in sections[2].content
