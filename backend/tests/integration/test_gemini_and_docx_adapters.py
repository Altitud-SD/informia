from io import BytesIO
import json
from types import SimpleNamespace
from docx import Document
from google.genai import errors as genai_errors
import matplotlib.pyplot as plt
import pytest

from app.domain.exceptions import ConfigurationError, ErrorCode, ExternalDependencyError
from app.domain.models import (
    ClinicalPerception,
    ComputedTestAnalysis,
    DiagnosisMode,
    ReportAggregate,
    ReportSection,
    ReportType,
    TestResult,
)
from app.infrastructure.ai.gemini_report_generator import GeminiReportGenerator
from app.infrastructure.config import Settings
from app.infrastructure.export.chart_renderer import render_cognitive_profile_chart
from app.infrastructure.export.docx_report_exporter import DocxReportExporter
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository


def _settings(api_key: str = "AIzaFakeKey", retries: int = 1) -> Settings:
    return Settings(
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon",
        supabase_service_key="",
        supabase_jwt_secret="",
        gemini_api_key=api_key,
        gemini_model="gemini-3.5-flash-lite",
        cors_origins=("http://localhost:3000",),
        ai_timeout_ms=10000,
        ai_max_retries=retries,
        supabase_timeout_seconds=10,
    )


def _valid_png_bytes() -> bytes:
    fig, ax = plt.subplots(figsize=(1, 1), dpi=50)
    ax.plot([0, 1], [0, 1])
    buf = BytesIO()
    fig.savefig(buf, format="png")
    plt.close(fig)
    return buf.getvalue()


def test_gemini_generator_missing_key_raises_configuration_error():
    gen = GeminiReportGenerator(_settings(api_key=""))
    with pytest.raises(ConfigurationError) as exc_info:
        gen.generate_full_report({}, [])
    assert exc_info.value.code == ErrorCode.AI_NOT_CONFIGURED


def test_gemini_generator_success_and_regeneration(monkeypatch: pytest.MonkeyPatch):
    calls: list[str] = []

    class FakeModels:
        def generate_content(self, model: str, contents: str, config=None):
            calls.append(contents)
            if "Reescribí únicamente" in contents:
                return SimpleNamespace(text=json.dumps({"content": "Sección mejorada."}))
            return SimpleNamespace(
                text=json.dumps({
                    "sections": [
                        {
                            "key": "motivo_consulta",
                            "title": "Motivo",
                            "content": "Consulta.",
                            "linked_test_code": None,
                        }
                    ]
                })
            )

    monkeypatch.setattr(
        "app.infrastructure.ai.gemini_report_generator.genai.Client",
        lambda **_kwargs: SimpleNamespace(models=FakeModels()),
    )

    gen = GeminiReportGenerator(_settings())
    sections = gen.generate_full_report({"age": "8 años"}, ["Ejemplo estilo 1"])
    assert len(sections) == 1
    assert sections[0].title == "Motivo"
    assert "EJEMPLOS DE ESTILO" in calls[0]

    regen = gen.regenerate_section({}, "Motivo", "Viejo", "")
    assert regen == "Sección mejorada."


def test_gemini_generator_handles_invalid_empty_rate_limit_timeout_and_retry(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr("app.infrastructure.ai.gemini_report_generator.time.sleep", lambda _s: None)
    gen = GeminiReportGenerator(_settings(retries=1))

    def _mock_client(fn):
        monkeypatch.setattr(
            "app.infrastructure.ai.gemini_report_generator.genai.Client",
            lambda **_kwargs: SimpleNamespace(models=SimpleNamespace(generate_content=fn)),
        )

    _mock_client(lambda **_k: SimpleNamespace(text=""))
    with pytest.raises(ExternalDependencyError) as exc_empty:
        gen.generate_full_report({}, [])
    assert exc_empty.value.code == ErrorCode.AI_INVALID_RESPONSE

    _mock_client(lambda **_k: SimpleNamespace(text="{invalid"))
    with pytest.raises(ExternalDependencyError) as exc_json:
        gen.generate_full_report({}, [])
    assert exc_json.value.code == ErrorCode.AI_INVALID_RESPONSE

    attempt_counter = {"count": 0}

    def flaky_503_then_ok(**_k):
        attempt_counter["count"] += 1
        if attempt_counter["count"] == 1:
            raise genai_errors.APIError(503, {"error": {"status": "UNAVAILABLE"}})
        return SimpleNamespace(text=json.dumps({"content": "Recuperado"}))

    _mock_client(flaky_503_then_ok)
    assert gen.regenerate_section({}, "T", "C", "I") == "Recuperado"
    assert attempt_counter["count"] == 2

    def always_429(**_k):
        raise genai_errors.APIError(429, {"error": {"status": "RESOURCE_EXHAUSTED"}})

    _mock_client(always_429)
    with pytest.raises(ExternalDependencyError) as exc_429:
        gen.generate_full_report({}, [])
    assert exc_429.value.code == ErrorCode.AI_RATE_LIMITED
    assert exc_429.value.http_status == 429

    _mock_client(lambda **_k: (_ for _ in ()).throw(genai_errors.APIError(504, {"error": {"status": "DEADLINE"}})))
    with pytest.raises(ExternalDependencyError) as exc_504:
        gen.generate_full_report({}, [])
    assert exc_504.value.code == ErrorCode.AI_TIMEOUT

    _mock_client(lambda **_k: (_ for _ in ()).throw(genai_errors.APIError(400, {"error": {"status": "INVALID"}})))
    with pytest.raises(ExternalDependencyError) as exc_400:
        gen.generate_full_report({}, [])
    assert exc_400.value.code == ErrorCode.AI_GENERATION_FAILED

    _mock_client(lambda **_k: (_ for _ in ()).throw(TimeoutError("Request timeout")))
    with pytest.raises(ExternalDependencyError) as exc_to:
        gen.generate_full_report({}, [])
    assert exc_to.value.code == ErrorCode.AI_TIMEOUT

    _mock_client(lambda **_k: (_ for _ in ()).throw(RuntimeError("Socket reset")))
    with pytest.raises(ExternalDependencyError) as exc_unexp:
        gen.generate_full_report({}, [])
    assert exc_unexp.value.code == ErrorCode.AI_GENERATION_FAILED


def test_chart_renderer_and_docx_exporter_render_all_table_formats(
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
):
    assert render_cognitive_profile_chart([{"label": "ICV", "value": 100}], "Solo uno") is None
    png = render_cognitive_profile_chart(
        [{"label": "ICV", "value": 100}, {"label": "IVE", "value": 92}],
        "Perfil",
    )
    assert png is not None and png.read(4) == b"\x89PNG"

    sample_aggregate.report.age_at_evaluation = "10 años y 11 meses"
    sample_aggregate.test_results = [
        TestResult(
            "t1",
            sample_aggregate.report.id,
            "wisc_v",
            None,
            0,
            {},
            ComputedTestAnalysis(
                None,
                [{"label": "ICV", "score": "105", "category": "Medio"}],
                [],
                [],
                [],
                ["ICV: 105"],
                [{"label": "ICV", "value": 105}, {"label": "IVE", "value": 110}],
            ),
            "",
        ),
        TestResult(
            "t2",
            sample_aggregate.report.id,
            "snap_iv",
            "Familia",
            1,
            {},
            ComputedTestAnalysis(
                "Familia",
                [{"label": "Inatención", "score": "1.88", "cutoff": "1.78", "category": "Presencia"}],
                [],
                [],
                [],
                ["Inatención"],
                [],
            ),
            "",
        ),
        TestResult(
            "t3",
            sample_aggregate.report.id,
            "d2",
            None,
            2,
            {},
            ComputedTestAnalysis(
                None,
                [{"label": "TOT", "raw": "293", "percentile": "10", "category": "Descendido"}],
                [],
                [],
                [],
                ["TOT"],
                [],
            ),
            "",
        ),
        TestResult(
            "t4",
            sample_aggregate.report.id,
            "diva_5",
            "Young (Niños/Adolescentes)",
            3,
            {},
            ComputedTestAnalysis(
                "Young (Niños/Adolescentes)",
                [{"label": "A1a", "adultez": "Sí", "infancia": "Sí"}],
                [],
                [],
                [],
                ["DIVA"],
                [],
            ),
            "",
        ),
        TestResult(
            "t5",
            sample_aggregate.report.id,
            "pedagogical",
            None,
            4,
            {},
            ComputedTestAnalysis(
                None,
                [{"label": "Lectura", "notes": "Fluida"}],
                [],
                [],
                [],
                ["Lectura"],
                [],
            ),
            "",
        ),
    ]
    sample_aggregate.report.generated_sections = [
        ReportSection("s0", "Motivo", "**Antecedentes:**\n- Item uno\n\nLinea simple", None),
        ReportSection("s1", "WISC-V", "Texto WISC", "wisc_v"),
        ReportSection("s2", "SNAP-IV", "Texto SNAP", "snap_iv"),
        ReportSection("s3", "Test d2", "Texto d2", "d2"),
        ReportSection("s4", "DIVA", "Texto DIVA", "diva_5"),
        ReportSection("s5", "Pedagógicas", "Texto Ped", "pedagogical"),
    ]

    exporter = DocxReportExporter()
    stream = exporter.export_docx(
        aggregate=sample_aggregate,
        templates_by_code=real_catalog_repo.get_templates_map(),
        signature_bytes=_valid_png_bytes(),
    )
    doc = Document(stream)
    full_text = "\n".join(p.text for p in doc.paragraphs)
    assert "INFORME PSICOPEDAGÓGICO" in full_text
    assert "Rodrigo Alcaráz" in full_text
    assert len(doc.tables) == 5
    assert doc.tables[3].rows[0].cells[1].text == "Actual"

    stream_bad_sig = exporter.export_docx(
        aggregate=sample_aggregate,
        templates_by_code=real_catalog_repo.get_templates_map(),
        signature_bytes=b"not-a-valid-image",
    )
    assert Document(stream_bad_sig).paragraphs

    sample_aggregate.test_results = []
    sample_aggregate.report.generated_sections = [
        ReportSection("s_empty", "", "", None),
    ]
    sample_aggregate.patient = sample_aggregate.patient.__class__(
        sample_aggregate.patient.id,
        sample_aggregate.patient.full_name,
        sample_aggregate.patient.birth_date,
        sample_aggregate.patient.gender,
        "",
        "",
    )
    stream_minimal = exporter.export_docx(
        aggregate=sample_aggregate,
        templates_by_code=real_catalog_repo.get_templates_map(),
        signature_bytes=None,
    )
    assert Document(stream_minimal).paragraphs


def test_docx_exporter_wraps_unexpected_render_error(
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
    monkeypatch: pytest.MonkeyPatch,
):
    exporter = DocxReportExporter()
    monkeypatch.setattr(
        "app.infrastructure.export.docx_report_exporter.Document",
        lambda: (_ for _ in ()).throw(RuntimeError("boom")),
    )
    with pytest.raises(ExternalDependencyError) as exc_info:
        exporter.export_docx(sample_aggregate, real_catalog_repo.get_templates_map(), None)
    assert exc_info.value.code == ErrorCode.DOCX_EXPORT_FAILED


def test_docx_exporter_renders_evolutive_report_without_tests_section(
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
):
    sample_aggregate.test_results = []
    sample_aggregate.report.report_title = "INFORME EVOLUTIVO - ÁREA PSICOPEDAGOGÍA"
    sample_aggregate.report.clinical_perception = ClinicalPerception(
        hypotheses="",
        diagnosis_mode=DiagnosisMode.CONFIRMED,
        diagnostic_impression="F81.0",
        diagnostic_codes=("6A03.0",),
        needs_cud=False,
        needs_mai=True,
        needs_at=False,
        key_family_notes="",
        key_school_notes="",
        referrals=(),
        patient_dni="54039527",
        report_type=ReportType.EVOLUTIVE,
        evaluation_period="Ciclo 2026",
    )
    sample_aggregate.report.generated_sections = [
        ReportSection("informe_evolutivo", "Informe evolutivo", "Evolución favorable.", None),
        ReportSection("objetivos_proxima_etapa", "Objetivos 2027", "- Lectura autónoma", None),
    ]
    exporter = DocxReportExporter()
    stream = exporter.export_docx(sample_aggregate, real_catalog_repo.get_templates_map(), None)
    doc = Document(stream)
    full_text = "\n".join(p.text for p in doc.paragraphs)
    assert "I.- DATOS IDENTIFICATORIOS DEL PACIENTE" in full_text
    assert "II.- DATOS DE LA PROFESIONAL TRATANTE" in full_text
    assert "PRUEBAS ADMINISTRADAS" not in full_text
    assert "54039527" in full_text
    assert "Ciclo 2026" in full_text
    assert sample_aggregate.build_export_filename() == "Informe_Evolutivo_Rodrigo_Alcaráz.docx"
