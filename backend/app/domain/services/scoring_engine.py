from typing import Any, Callable

from app.domain.models import ComputedTestAnalysis, TestTemplate, TestTemplateGroup, TestTemplateItem

WECHSLER_COMPOSITE_BANDS: tuple[tuple[float, str], ...] = (
    (130, "Muy alto (Punto fuerte normativo)"),
    (120, "Alto (Punto fuerte normativo)"),
    (110, "Medio alto (Fortaleza relativa)"),
    (90, "Medio (Dentro de límites normales)"),
    (80, "Medio bajo (Descenso leve)"),
    (70, "Bajo (Punto débil normativo)"),
    (-999, "Muy bajo (Descenso significativo)"),
)

WECHSLER_SCALAR_BANDS: tuple[tuple[float, str], ...] = (
    (13, "Por encima de lo normal"),
    (8, "Normal promedio"),
    (-999, "Debajo de lo normal"),
)

T_SCORE_BANDS: tuple[tuple[float, str], ...] = (
    (70, "Elevación muy significativa (Clínico)"),
    (65, "Clínicamente significativo"),
    (60, "Elevación leve"),
    (-999, "Dentro de límites normales"),
)

PERCENTILE_BANDS: tuple[tuple[float, str], ...] = (
    (75, "Por encima del promedio"),
    (25, "Dentro de límites promedio"),
    (11, "Medio bajo / Límite inferior"),
    (-999, "Descendido"),
)

DECATYPE_BANDS: tuple[tuple[float, str], ...] = (
    (8, "Alto"),
    (4, "Medio"),
    (-999, "Bajo / Descendido"),
)

ACE_TOTAL_BANDS: tuple[tuple[float, str], ...] = (
    (88, "Dentro de límites normativos"),
    (82, "Límite / Descenso leve"),
    (-999, "Descendido"),
)

ACE_DOMAIN_BANDS: tuple[tuple[float, str], ...] = (
    (85, "Conservado"),
    (70, "Descenso leve"),
    (-999, "Descendido"),
)


def classify_by_bands(value: float, bands: tuple[tuple[float, str], ...]) -> str:
    for threshold, label in bands:
        if value >= threshold:
            return label
    return bands[-1][1]


def _to_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(str(value).replace(",", "."))
    except ValueError:
        return None


def _format_num(value: float | None) -> str:
    if value is None:
        return "—"
    return str(int(value)) if value.is_integer() else f"{value:.2f}".rstrip("0").rstrip(".")


class _ScoringAccumulator:
    def __init__(self) -> None:
        self.rows: list[dict[str, Any]] = []
        self.strengths: list[str] = []
        self.weaknesses: list[str] = []
        self.discrepancies: list[str] = []
        self.summary_lines: list[str] = []
        self.chart_series: list[dict[str, Any]] = []
        self.primary_indices: dict[str, tuple[str, float]] = {}

    def record_numeric_row(
        self,
        group: TestTemplateGroup,
        item: TestTemplateItem,
        score_text: str,
        category: str,
    ) -> None:
        self.rows.append({
            "group": group.label,
            "key": item.key,
            "label": item.label,
            "score": score_text,
            "category": category,
        })
        self.summary_lines.append(f"{item.label}: {score_text} ({category})")


def _score_cutoff(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    score = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    cutoff = _to_float(entry.get("cutoff") if isinstance(entry, dict) else None)
    if cutoff is None:
        cutoff = float(item.default_cutoff or 0)
    if score is None:
        return
    is_present = score >= cutoff
    category = "Presencia" if is_present else "No Presencia"
    acc.rows.append({
        "group": group.label,
        "key": item.key,
        "label": item.label,
        "score": _format_num(score),
        "cutoff": _format_num(cutoff),
        "category": category,
    })
    acc.summary_lines.append(
        f"{item.label}: directa {_format_num(score)} vs. corte {_format_num(cutoff)} -> {category}"
    )
    target = acc.weaknesses if is_present else acc.strengths
    target.append(f"{item.label} ({category})")


def _score_percentile_pair(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    raw_val = _to_float(entry.get("raw") if isinstance(entry, dict) else None)
    pc_val = _to_float(entry.get("percentile") if isinstance(entry, dict) else entry)
    custom_note = str(entry.get("note", "") if isinstance(entry, dict) else "").strip()
    if raw_val is None and pc_val is None and not custom_note:
        return

    is_composite_pair = group.score_kind == "composite_and_percentile"
    if is_composite_pair and raw_val is not None and pc_val is None:
        category = classify_by_bands(raw_val, WECHSLER_COMPOSITE_BANDS)
    elif pc_val is not None:
        category = classify_by_bands(pc_val, PERCENTILE_BANDS)
    else:
        category = "Registrado"

    if custom_note:
        category = f"{category} — {custom_note}" if category != "Registrado" else custom_note

    acc.rows.append({
        "group": group.label,
        "key": item.key,
        "label": item.label,
        "raw": _format_num(raw_val),
        "percentile": _format_num(pc_val),
        "category": category,
    })
    acc.summary_lines.append(
        f"{item.label}: puntaje {_format_num(raw_val)}, Pc {_format_num(pc_val)} ({category})"
    )
    if (pc_val is not None and pc_val <= 15) or (is_composite_pair and raw_val is not None and raw_val < 80):
        acc.weaknesses.append(f"{item.label} ({category})")
    elif (pc_val is not None and pc_val >= 50) or (is_composite_pair and raw_val is not None and raw_val >= 90):
        acc.strengths.append(f"{item.label} ({category})")


def _score_composite(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    category = classify_by_bands(val, WECHSLER_COMPOSITE_BANDS)
    if group.id == "indices_primarios":
        acc.primary_indices[item.key] = (item.label, val)
        short_label = item.label.split("(")[-1].rstrip(")") or item.label
        acc.chart_series.append({"label": short_label, "value": val})
    if val >= 110:
        acc.strengths.append(f"{item.label} ({_format_num(val)}, {category})")
    elif val < 80:
        acc.weaknesses.append(f"{item.label} ({_format_num(val)}, {category})")
    acc.record_numeric_row(group, item, _format_num(val), category)


def _score_scalar(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    category = classify_by_bands(val, WECHSLER_SCALAR_BANDS)
    if val >= 13:
        acc.strengths.append(f"{item.label} (PE={_format_num(val)})")
    elif val <= 7:
        acc.weaknesses.append(f"{item.label} (PE={_format_num(val)})")
    acc.record_numeric_row(group, item, _format_num(val), category)


def _score_t_score(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    category = classify_by_bands(val, T_SCORE_BANDS)
    if val >= 65:
        acc.weaknesses.append(f"{item.label} (T={_format_num(val)}, {category})")
    elif val < 60:
        acc.strengths.append(f"{item.label} (T={_format_num(val)})")
    acc.record_numeric_row(group, item, _format_num(val), category)


def _score_decatype(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    category = classify_by_bands(val, DECATYPE_BANDS)
    if val <= 3:
        acc.weaknesses.append(f"{item.label} (Decatipo={_format_num(val)})")
    elif val >= 7:
        acc.strengths.append(f"{item.label} (Decatipo={_format_num(val)})")
    acc.record_numeric_row(group, item, _format_num(val), category)


def _score_with_max(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    max_val = item.max_score
    pct = (val / max_val * 100.0) if max_val and max_val > 0 else 0.0
    bands = ACE_TOTAL_BANDS if item.is_total else ACE_DOMAIN_BANDS
    category = classify_by_bands(pct, bands)
    score_display = f"{_format_num(val)} / {_format_num(max_val)}" if max_val else _format_num(val)
    weak_threshold = 82 if item.is_total else 85
    if pct < weak_threshold:
        acc.weaknesses.append(f"{item.label} ({score_display}, {category})")
    else:
        acc.strengths.append(f"{item.label} ({score_display})")
    acc.record_numeric_row(group, item, score_display, category)


def _score_fallback(
    acc: _ScoringAccumulator,
    group: TestTemplateGroup,
    item: TestTemplateItem,
    entry: Any,
) -> None:
    val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
    if val is None:
        return
    acc.record_numeric_row(group, item, _format_num(val), "Registrado")


ScoreHandler = Callable[[_ScoringAccumulator, TestTemplateGroup, TestTemplateItem, Any], None]

SCORE_STRATEGIES: dict[str, ScoreHandler] = {
    "cutoff": _score_cutoff,
    "raw_and_percentile": _score_percentile_pair,
    "composite_and_percentile": _score_percentile_pair,
    "composite": _score_composite,
    "scalar": _score_scalar,
    "t_score": _score_t_score,
    "decatype": _score_decatype,
    "score_with_max": _score_with_max,
}


class ScoringEngine:
    def evaluate(
        self,
        template: TestTemplate,
        raw_scores: dict[str, Any],
        variant: str | None = None,
    ) -> ComputedTestAnalysis:
        if template.ui_type == "diva5":
            return self._evaluate_diva5(template, raw_scores, variant)
        if template.ui_type == "pedagogical":
            return self._evaluate_pedagogical(template, raw_scores, variant)
        return self._evaluate_structured_scores(template, raw_scores, variant)

    def _evaluate_structured_scores(
        self,
        template: TestTemplate,
        raw_scores: dict[str, Any],
        variant: str | None,
    ) -> ComputedTestAnalysis:
        acc = _ScoringAccumulator()
        for group in template.groups:
            strategy = SCORE_STRATEGIES.get(group.score_kind, _score_fallback)
            for item in group.items:
                entry = raw_scores.get(item.key)
                if entry is None or entry == "":
                    continue
                strategy(acc, group, item, entry)

        non_total = {k: v for k, v in acc.primary_indices.items() if k != "cit"}
        if len(non_total) >= 2:
            max_item = max(non_total.values(), key=lambda pair: pair[1])
            min_item = min(non_total.values(), key=lambda pair: pair[1])
            diff = max_item[1] - min_item[1]
            if diff >= 15:
                acc.discrepancies.append(
                    f"Disarmonía intratest significativa de {_format_num(diff)} puntos entre "
                    f"{max_item[0]} ({_format_num(max_item[1])}) y {min_item[0]} ({_format_num(min_item[1])})."
                )

        return ComputedTestAnalysis(
            variant=variant,
            rows=acc.rows,
            strengths=acc.strengths,
            weaknesses=acc.weaknesses,
            discrepancies=acc.discrepancies,
            summary_lines=acc.summary_lines,
            chart_series=acc.chart_series if template.has_chart else [],
        )

    def _evaluate_pedagogical(
        self,
        template: TestTemplate,
        raw_scores: dict[str, Any],
        variant: str | None,
    ) -> ComputedTestAnalysis:
        rows: list[dict[str, Any]] = []
        summary_lines: list[str] = []
        for group in template.groups:
            for item in group.items:
                entry = raw_scores.get(item.key)
                text = str(entry.get("notes", "") if isinstance(entry, dict) else (entry or "")).strip()
                if text:
                    rows.append({"group": group.label, "label": item.label, "notes": text})
                    summary_lines.append(f"{item.label}: {text}")
        return ComputedTestAnalysis(
            variant=variant,
            rows=rows,
            strengths=[],
            weaknesses=[],
            discrepancies=[],
            summary_lines=summary_lines,
            chart_series=[],
        )

    def _evaluate_diva5(
        self,
        template: TestTemplate,
        raw_scores: dict[str, Any],
        variant: str | None,
    ) -> ComputedTestAnalysis:
        rows: list[dict[str, Any]] = []
        counts: dict[str, dict[str, int]] = {}
        summary_lines: list[str] = []
        is_young = bool(variant and "young" in variant.lower())
        current_threshold = 6 if is_young else 5
        current_label = "actual (niñez/adolescencia)" if is_young else "adultez"

        for group in template.groups:
            adult_count = 0
            child_count = 0
            for item in group.items:
                entry = raw_scores.get(item.key, {})
                if not isinstance(entry, dict):
                    entry = {}
                adult = bool(entry.get("adultez", False))
                child = bool(entry.get("infancia", False))
                adult_count += int(adult)
                child_count += int(child)
                rows.append({
                    "group": group.label,
                    "key": item.key,
                    "label": item.label,
                    "adultez": "Sí" if adult else "No",
                    "infancia": "Sí" if child else "No",
                })
            counts[group.id] = {"adultez": adult_count, "infancia": child_count}
            summary_lines.append(
                f"{group.label}: {adult_count}/9 criterios en {current_label} "
                f"(umbral DSM-5 >={current_threshold}) y {child_count}/9 en infancia (umbral >=6)."
            )

        inat = counts.get("inatencion", {"adultez": 0, "infancia": 0})
        hiper = counts.get("hiperactividad", {"adultez": 0, "infancia": 0})
        weaknesses: list[str] = []
        if inat["adultez"] >= current_threshold or inat["infancia"] >= 6:
            weaknesses.append(
                f"Inatención sobre umbral ({inat['adultez']}/9 {current_label}, {inat['infancia']}/9 infancia)"
            )
        if hiper["adultez"] >= current_threshold or hiper["infancia"] >= 6:
            weaknesses.append(
                f"Hiperactividad/Impulsividad sobre umbral ({hiper['adultez']}/9 {current_label}, {hiper['infancia']}/9 infancia)"
            )

        return ComputedTestAnalysis(
            variant=variant,
            rows=rows,
            counts=counts,
            strengths=[],
            weaknesses=weaknesses,
            discrepancies=[],
            summary_lines=summary_lines,
            chart_series=[],
        )
