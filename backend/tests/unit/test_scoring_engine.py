import pytest

from app.domain.models import TestTemplate
from app.domain.services.scoring_engine import (
    WECHSLER_COMPOSITE_BANDS,
    ScoringEngine,
    classify_by_bands,
)
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository


@pytest.fixture
def engine() -> ScoringEngine:
    return ScoringEngine()


@pytest.fixture
def catalog_map(real_catalog_repo: JsonCatalogRepository) -> dict[str, TestTemplate]:
    return real_catalog_repo.get_templates_map()


def test_classify_by_bands_covers_boundaries_and_fallback():
    assert classify_by_bands(135, WECHSLER_COMPOSITE_BANDS).startswith("Muy alto")
    assert classify_by_bands(120, WECHSLER_COMPOSITE_BANDS).startswith("Alto")
    assert classify_by_bands(110, WECHSLER_COMPOSITE_BANDS).startswith("Medio alto")
    assert classify_by_bands(90, WECHSLER_COMPOSITE_BANDS).startswith("Medio (")
    assert classify_by_bands(80, WECHSLER_COMPOSITE_BANDS).startswith("Medio bajo")
    assert classify_by_bands(70, WECHSLER_COMPOSITE_BANDS).startswith("Bajo")
    assert classify_by_bands(65, WECHSLER_COMPOSITE_BANDS).startswith("Muy bajo")
    assert classify_by_bands(-2000, WECHSLER_COMPOSITE_BANDS).startswith("Muy bajo")


def test_wisc_v_scoring_detects_strengths_weaknesses_discrepancy_and_chart(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    analysis = engine.evaluate(
        catalog_map["wisc_v"],
        {
            "icv": "115",
            "ive": "100",
            "irf": "92",
            "imt": "75",
            "ivp": "85",
            "cit": "93",
            "cubos": {"score": "14"},
            "digitos": "6",
            "claves": "invalid",
            "vocabulario": "",
        },
    )
    assert len(analysis.chart_series) == 6
    assert any("Disarmonía intratest significativa de 40 puntos" in d for d in analysis.discrepancies)
    assert any("Comprensión Verbal" in s for s in analysis.strengths)
    assert any("Cubos (PE=14)" in s for s in analysis.strengths)
    assert any("Memoria de Trabajo" in w for w in analysis.weaknesses)
    assert any("Dígitos (PE=6)" in w for w in analysis.weaknesses)
    assert not any(r["key"] == "claves" for r in analysis.rows)

    balanced = engine.evaluate(
        catalog_map["wisc_v"],
        {
            "icv": "100",
            "ive": "105",
            "cubos": "invalid",
            "digitos": "10",
        },
    )
    assert balanced.discrepancies == []


def test_numeric_strategies_ignore_invalid_non_numeric_values(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    assert engine.evaluate(catalog_map["snap_iv"], {"inatencion": {"score": "bad"}}).rows == []
    assert engine.evaluate(catalog_map["wisc_v"], {"icv": "bad", "cubos": "bad"}).rows == []
    assert engine.evaluate(catalog_map["brief_2"], {"bri": "bad"}).rows == []
    assert engine.evaluate(catalog_map["enfen"], {"anillas": "bad"}).rows == []
    assert engine.evaluate(catalog_map["ace_iii"], {"atencion": "bad"}).rows == []


def test_snap_iv_cutoff_evaluates_presence_and_default_cutoff(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    analysis = engine.evaluate(
        catalog_map["snap_iv"],
        {
            "inatencion": {"score": "1,88"},
            "hiperactividad_impulsividad": {"score": "0.5", "cutoff": "1.44"},
            "odd": {"score": ""},
        },
        variant="Familia",
    )
    assert analysis.variant == "Familia"
    assert analysis.rows[0]["category"] == "Presencia"
    assert analysis.rows[0]["cutoff"] == "1.78"
    assert analysis.rows[1]["category"] == "No Presencia"
    assert any("Inatención" in w for w in analysis.weaknesses)
    assert any("Hiperactividad" in s for s in analysis.strengths)


def test_brief_2_t_scores_classify_all_levels(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    analysis = engine.evaluate(
        catalog_map["brief_2"],
        {"bri": "72", "eri": "66", "cri": "61", "gec": "54"},
        variant="Escuela",
    )
    categories = {row["key"]: row["category"] for row in analysis.rows}
    assert "muy significativa" in categories["bri"]
    assert categories["eri"] == "Clínicamente significativo"
    assert categories["cri"] == "Elevación leve"
    assert categories["gec"] == "Dentro de límites normales"


def test_enfen_decatype_scoring(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    analysis = engine.evaluate(
        catalog_map["enfen"],
        {"fluidez_fonologica": "9", "sendero_gris": "5", "anillas": "2"},
    )
    categories = {row["key"]: row["category"] for row in analysis.rows}
    assert categories["fluidez_fonologica"] == "Alto"
    assert categories["sendero_gris"] == "Medio"
    assert categories["anillas"] == "Bajo / Descendido"


def test_percentile_and_composite_percentile_pairs(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    d2_analysis = engine.evaluate(
        catalog_map["d2"],
        {
            "tr": {"raw": "345", "percentile": "15", "note": ""},
            "tot": {"raw": "293", "percentile": "10", "note": "Descendido"},
            "con": {"raw": "200", "percentile": "60", "note": ""},
            "var": {"raw": "22", "percentile": "", "note": "Fluctuante"},
            "omisiones": {"raw": "", "percentile": "", "note": ""},
        },
    )
    assert len(d2_analysis.rows) == 4
    assert any("Descendido — Descendido" in r["category"] for r in d2_analysis.rows)
    assert any(r["category"] == "Fluctuante" for r in d2_analysis.rows)

    vmi_analysis = engine.evaluate(
        catalog_map["vmi"],
        {
            "integracion_visomotora": {"raw": "68", "percentile": ""},
            "percepcion_visual": {"raw": "95", "percentile": ""},
        },
    )
    assert "Muy bajo" in vmi_analysis.rows[0]["category"]
    assert any("Integración Visomotora" in w for w in vmi_analysis.weaknesses)
    assert any("Percepción Visual" in s for s in vmi_analysis.strengths)


def test_ace_iii_score_with_max_scoring(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    analysis = engine.evaluate(
        catalog_map["ace_iii"],
        {
            "atencion": "15",
            "memoria": "20",
            "fluencia_verbal": "13",
            "lenguaje": "26",
            "habilidades_visoespaciales": "15",
            "total_ace_iii": "91",
        },
    )
    rows = {r["key"]: r for r in analysis.rows}
    assert rows["atencion"]["score"] == "15 / 18"
    assert rows["atencion"]["category"] == "Descenso leve"
    assert rows["total_ace_iii"]["score"] == "91 / 100"
    assert rows["total_ace_iii"]["category"] == "Dentro de límites normativos"

    low_total = engine.evaluate(catalog_map["ace_iii"], {"total_ace_iii": "79"})
    assert low_total.rows[0]["category"] == "Descendido"
    assert len(low_total.weaknesses) == 1


def test_diva5_evaluates_adult_and_young_thresholds(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
):
    raw_5_inatt = {
        f"A1{c}": {"adultez": True, "infancia": True} for c in ("a", "b", "c", "d", "e")
    }
    raw_5_inatt["A2a"] = {"adultez": True, "infancia": False}
    raw_5_inatt["A1f"] = "invalid_entry"

    adult = engine.evaluate(catalog_map["diva_5"], raw_5_inatt, variant="Adultos")
    assert adult.counts == {"inatencion": {"adultez": 5, "infancia": 5}, "hiperactividad": {"adultez": 1, "infancia": 0}}
    assert len(adult.weaknesses) == 1
    assert "adultez" in adult.summary_lines[0]

    young = engine.evaluate(catalog_map["diva_5"], raw_5_inatt, variant="Young (Niños/Adolescentes)")
    assert young.weaknesses == []
    assert "umbral DSM-5 >=6" in young.summary_lines[0]

    young_over = engine.evaluate(
        catalog_map["diva_5"],
        {f"A2{c}": {"adultez": True, "infancia": True} for c in ("a", "b", "c", "d", "e", "f")},
        variant="Young (Niños/Adolescentes)",
    )
    assert any("Hiperactividad/Impulsividad sobre umbral" in w for w in young_over.weaknesses)


def test_pedagogical_and_fallback_strategy(
    engine: ScoringEngine,
    catalog_map: dict[str, TestTemplate],
    sample_custom_template: TestTemplate,
):
    ped = engine.evaluate(
        catalog_map["pedagogical"],
        {
            "lectura": {"notes": "Lectura silábica."},
            "escritura": "Escribe al dictado.",
            "matematica": {"notes": "   "},
        },
    )
    assert len(ped.rows) == 2
    assert ped.summary_lines[0] == "Lectura y Comprensión de Textos: Lectura silábica."

    fallback = engine.evaluate(sample_custom_template, {"k1": "42"})
    assert fallback.rows[0]["category"] == "Registrado"
    assert fallback.rows[0]["score"] == "42"
    assert engine.evaluate(sample_custom_template, {"k1": None}).rows == []
