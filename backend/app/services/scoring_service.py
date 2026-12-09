from datetime import date
from typing import Any


def calculate_chronological_age(birth_date: date, eval_date: date) -> str:
    """Return chronological age formatted in Spanish (e.g. '8 años y 4 meses')."""
    if eval_date < birth_date:
        return "Fecha inválida"
    years = eval_date.year - birth_date.year
    months = eval_date.month - birth_date.month
    if eval_date.day < birth_date.day:
        months -= 1
    if months < 0:
        years -= 1
        months += 12
    if years <= 0:
        return f"{months} meses"
    if months == 0:
        return f"{years} años"
    return f"{years} años y {months} {'mes' if months == 1 else 'meses'}"


def _to_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        return float(str(val).replace(",", "."))
    except ValueError:
        return None


WECHSLER_COMPOSITE_BANDS: list[tuple[float, str]] = [
    (130, "Muy alto (Punto fuerte normativo)"),
    (120, "Alto (Punto fuerte normativo)"),
    (110, "Medio alto (Fortaleza relativa)"),
    (90, "Medio (Dentro de límites normales)"),
    (80, "Medio bajo (Descenso leve)"),
    (70, "Bajo (Punto débil normativo)"),
    (-999, "Muy bajo (Descenso significativo)"),
]


def classify_by_bands(value: float, bands: list[tuple[float, str]]) -> str:
    for threshold, label in bands:
        if value >= threshold:
            return label
    return bands[-1][1]


def classify_wechsler_composite(score: float) -> str:
    return classify_by_bands(score, WECHSLER_COMPOSITE_BANDS)


def classify_wechsler_scalar(score: float) -> str:
    return classify_by_bands(
        score,
        [(13, "Por encima de lo normal"), (8, "Normal promedio"), (-999, "Debajo de lo normal")],
    )


def classify_t_score(score: float) -> str:
    return classify_by_bands(
        score,
        [
            (70, "Elevación muy significativa (Clínico)"),
            (65, "Clínicamente significativo"),
            (60, "Elevación leve"),
            (-999, "Dentro de límites normales"),
        ],
    )


def classify_percentile(pc: float) -> str:
    return classify_by_bands(
        pc,
        [
            (75, "Por encima del promedio"),
            (25, "Dentro de límites promedio"),
            (11, "Medio bajo / Límite inferior"),
            (-999, "Descendido"),
        ],
    )


def classify_decatype(dec: float) -> str:
    return classify_by_bands(dec, [(8, "Alto"), (4, "Medio"), (-999, "Bajo / Descendido")])


def _format_num(val: float | None) -> str:
    if val is None:
        return "—"
    return str(int(val)) if val.is_integer() else f"{val:.2f}".rstrip("0").rstrip(".")


def compute_test_analysis(
    template: dict[str, Any],
    raw_scores: dict[str, Any],
    variant: str | None = None,
) -> dict[str, Any]:
    """Compute normative categories, discrepancies, and chart series deterministically."""
    ui_type = template.get("ui_type", "")
    rows: list[dict[str, Any]] = []
    strengths: list[str] = []
    weaknesses: list[str] = []
    discrepancies: list[str] = []
    summary_lines: list[str] = []
    chart_series: list[dict[str, Any]] = []

    if ui_type == "diva5":
        return _compute_diva5(template, raw_scores, variant=variant)

    if ui_type == "pedagogical":
        for group in template.get("groups", []):
            for item in group.get("items", []):
                entry = raw_scores.get(item["key"])
                text = str(entry.get("notes", "") if isinstance(entry, dict) else (entry or "")).strip()
                if text:
                    rows.append({"group": group["label"], "label": item["label"], "notes": text})
                    summary_lines.append(f"{item['label']}: {text}")
        return {
            "rows": rows,
            "strengths": [],
            "weaknesses": [],
            "discrepancies": [],
            "summary_lines": summary_lines,
            "chart_series": [],
        }

    primary_indices: dict[str, tuple[str, float]] = {}

    for group in template.get("groups", []):
        score_kind = group.get("score_kind", "")
        for item in group.get("items", []):
            key = item["key"]
            entry = raw_scores.get(key)
            if entry is None or entry == "":
                continue

            if score_kind == "cutoff":
                score = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
                cutoff = _to_float(entry.get("cutoff") if isinstance(entry, dict) else None)
                if cutoff is None:
                    cutoff = float(item.get("default_cutoff", 0))
                if score is None:
                    continue
                is_present = score >= cutoff
                category = "Presencia" if is_present else "No Presencia"
                rows.append({
                    "group": group["label"],
                    "key": key,
                    "label": item["label"],
                    "score": _format_num(score),
                    "cutoff": _format_num(cutoff),
                    "category": category,
                })
                summary_lines.append(
                    f"{item['label']}: directa {_format_num(score)} vs. corte {_format_num(cutoff)} -> {category}"
                )
                (weaknesses if is_present else strengths).append(f"{item['label']} ({category})")

            elif score_kind in ("raw_and_percentile", "composite_and_percentile"):
                raw_val = _to_float(entry.get("raw") if isinstance(entry, dict) else None)
                pc_val = _to_float(entry.get("percentile") if isinstance(entry, dict) else entry)
                custom_note = str(entry.get("note", "") if isinstance(entry, dict) else "").strip()
                if raw_val is None and pc_val is None and not custom_note:
                    continue
                if score_kind == "composite_and_percentile" and raw_val is not None and pc_val is None:
                    category = classify_wechsler_composite(raw_val)
                elif pc_val is not None:
                    category = classify_percentile(pc_val)
                else:
                    category = "Registrado"
                if custom_note:
                    category = f"{category} — {custom_note}" if category != "Registrado" else custom_note
                rows.append({
                    "group": group["label"],
                    "key": key,
                    "label": item["label"],
                    "raw": _format_num(raw_val),
                    "percentile": _format_num(pc_val),
                    "category": category,
                })
                summary_lines.append(
                    f"{item['label']}: puntaje {_format_num(raw_val)}, Pc {_format_num(pc_val)} ({category})"
                )
                if (pc_val is not None and pc_val <= 15) or (
                    score_kind == "composite_and_percentile" and raw_val is not None and raw_val < 80
                ):
                    weaknesses.append(f"{item['label']} ({category})")
                elif (pc_val is not None and pc_val >= 50) or (
                    score_kind == "composite_and_percentile" and raw_val is not None and raw_val >= 90
                ):
                    strengths.append(f"{item['label']} ({category})")

            else:
                val = _to_float(entry.get("score") if isinstance(entry, dict) else entry)
                if val is None:
                    continue
                if score_kind == "composite":
                    category = classify_wechsler_composite(val)
                    if group["id"] == "indices_primarios":
                        primary_indices[key] = (item["label"], val)
                        chart_series.append(
                            {"label": item["label"].split("(")[-1].rstrip(")") or item["label"], "value": val}
                        )
                    if val >= 110:
                        strengths.append(f"{item['label']} ({_format_num(val)}, {category})")
                    elif val < 80:
                        weaknesses.append(f"{item['label']} ({_format_num(val)}, {category})")
                elif score_kind == "scalar":
                    category = classify_wechsler_scalar(val)
                    if val >= 13:
                        strengths.append(f"{item['label']} (PE={_format_num(val)})")
                    elif val <= 7:
                        weaknesses.append(f"{item['label']} (PE={_format_num(val)})")
                elif score_kind == "t_score":
                    category = classify_t_score(val)
                    if val >= 65:
                        weaknesses.append(f"{item['label']} (T={_format_num(val)}, {category})")
                    elif val < 60:
                        strengths.append(f"{item['label']} (T={_format_num(val)})")
                elif score_kind == "decatype":
                    category = classify_decatype(val)
                    if val <= 3:
                        weaknesses.append(f"{item['label']} (Decatipo={_format_num(val)})")
                    elif val >= 7:
                        strengths.append(f"{item['label']} (Decatipo={_format_num(val)})")
                elif score_kind == "score_with_max":
                    max_val = _to_float(item.get("max_score"))
                    pct = (val / max_val * 100.0) if max_val and max_val > 0 else 0.0
                    if item.get("is_total"):
                        category = classify_by_bands(
                            pct,
                            [
                                (88, "Dentro de límites normativos"),
                                (82, "Límite / Descenso leve"),
                                (-999, "Descendido"),
                            ],
                        )
                    else:
                        category = classify_by_bands(
                            pct,
                            [
                                (85, "Conservado"),
                                (70, "Descenso leve"),
                                (-999, "Descendido"),
                            ],
                        )
                    score_display = f"{_format_num(val)} / {_format_num(max_val)}" if max_val else _format_num(val)
                    if pct < 82 if item.get("is_total") else pct < 85:
                        weaknesses.append(f"{item['label']} ({score_display}, {category})")
                    else:
                        strengths.append(f"{item['label']} ({score_display})")
                    rows.append({
                        "group": group["label"],
                        "key": key,
                        "label": item["label"],
                        "score": score_display,
                        "category": category,
                    })
                    summary_lines.append(f"{item['label']}: {score_display} ({category})")
                    continue
                else:
                    category = "Registrado"

                rows.append({
                    "group": group["label"],
                    "key": key,
                    "label": item["label"],
                    "score": _format_num(val),
                    "category": category,
                })
                summary_lines.append(f"{item['label']}: {_format_num(val)} ({category})")

    non_total = {k: v for k, v in primary_indices.items() if k != "cit"}
    if len(non_total) >= 2:
        max_item = max(non_total.values(), key=lambda x: x[1])
        min_item = min(non_total.values(), key=lambda x: x[1])
        diff = max_item[1] - min_item[1]
        if diff >= 15:
            discrepancies.append(
                f"Disarmonía intratest significativa de {_format_num(diff)} puntos entre {max_item[0]} ({_format_num(max_item[1])}) y {min_item[0]} ({_format_num(min_item[1])})."
            )

    return {
        "variant": variant,
        "rows": rows,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "discrepancies": discrepancies,
        "summary_lines": summary_lines,
        "chart_series": chart_series if template.get("has_chart") else [],
    }


def _compute_diva5(
    template: dict[str, Any],
    raw_scores: dict[str, Any],
    variant: str | None = None,
) -> dict[str, Any]:
    rows: list[dict[str, Any]] = []
    counts: dict[str, dict[str, int]] = {}
    summary_lines: list[str] = []
    is_young = bool(variant and "young" in variant.lower())
    current_threshold = 6 if is_young else 5
    current_label = "actual (niñez/adolescencia)" if is_young else "adultez"

    for group in template.get("groups", []):
        gid = group["id"]
        adult_count = 0
        child_count = 0
        for item in group.get("items", []):
            entry = raw_scores.get(item["key"], {})
            if not isinstance(entry, dict):
                entry = {}
            adult = bool(entry.get("adultez", False))
            child = bool(entry.get("infancia", False))
            if adult:
                adult_count += 1
            if child:
                child_count += 1
            rows.append({
                "group": group["label"],
                "key": item["key"],
                "label": item["label"],
                "adultez": "Sí" if adult else "No",
                "infancia": "Sí" if child else "No",
            })
        counts[gid] = {"adultez": adult_count, "infancia": child_count}
        summary_lines.append(
            f"{group['label']}: {adult_count}/9 criterios en {current_label} (umbral DSM-5 >={current_threshold}) y {child_count}/9 en infancia (umbral >=6)."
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

    return {
        "variant": variant,
        "rows": rows,
        "counts": counts,
        "strengths": [],
        "weaknesses": weaknesses,
        "discrepancies": [],
        "summary_lines": summary_lines,
        "chart_series": [],
    }
