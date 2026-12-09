from io import BytesIO
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

PRIMARY_COLOR = RGBColor(0x46, 0x84, 0x86)
TEXT_COLOR = RGBColor(0x1F, 0x29, 0x37)
MUTED_COLOR = RGBColor(0x6B, 0x72, 0x80)


def _set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill_hex)
    tc_pr.append(shd)


def _generate_profile_chart(chart_series: list[dict[str, Any]], title: str) -> BytesIO | None:
    if len(chart_series) < 2:
        return None

    labels = [str(item["label"]) for item in chart_series]
    values = [float(item["value"]) for item in chart_series]

    fig, ax = plt.subplots(figsize=(6.4, 2.8), dpi=200)
    ax.axhspan(90, 109, color="#DEECEC", alpha=0.6)
    ax.axhline(100, color="#94A3B8", linestyle="--", linewidth=0.8)
    ax.plot(labels, values, marker="o", color="#468486", linewidth=2.2, markersize=6)

    for idx, val in enumerate(values):
        ax.annotate(
            f"{int(val) if val.is_integer() else val}",
            (idx, val),
            textcoords="offset points",
            xytext=(0, 8),
            ha="center",
            fontsize=8.5,
            fontweight="bold",
            color="#2E5658",
        )

    ax.set_ylim(40, 160)
    ax.set_yticks(range(40, 161, 20))
    ax.set_title(title, fontsize=10, fontweight="bold", color="#468486", pad=10)
    ax.grid(axis="y", linestyle=":", alpha=0.5)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    plt.xticks(fontsize=8.5)
    plt.yticks(fontsize=8)
    plt.tight_layout()

    buf = BytesIO()
    fig.savefig(buf, format="png", dpi=200)
    plt.close(fig)
    buf.seek(0)
    return buf


def _add_formatted_paragraph(doc: Document, text: str) -> None:
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        is_bullet = line.startswith("- ") or line.startswith("• ") or line.startswith("* ")
        clean_line = line[2:].strip() if is_bullet else line

        p = doc.add_paragraph(style="List Bullet" if is_bullet else None)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15

        parts = clean_line.split("**")
        for idx, part in enumerate(parts):
            if not part:
                continue
            run = p.add_run(part)
            run.bold = idx % 2 == 1
            run.font.name = "Calibri"
            run.font.size = Pt(10.5)
            run.font.color.rgb = TEXT_COLOR


def _add_test_table(doc: Document, test_result: dict[str, Any], template_name: str) -> None:
    analysis = test_result.get("computed_analysis") or {}
    rows = analysis.get("rows") or []
    if not rows:
        return

    variant = test_result.get("variant")
    heading_text = f"Resultados: {template_name}" + (f" ({variant})" if variant else "")
    h = doc.add_paragraph()
    h.paragraph_format.space_before = Pt(6)
    h.paragraph_format.space_after = Pt(3)
    hr = h.add_run(heading_text)
    hr.bold = True
    hr.font.name = "Calibri"
    hr.font.size = Pt(10.5)
    hr.font.color.rgb = PRIMARY_COLOR

    sample = rows[0]
    if "adultez" in sample:
        current_col = "Actual" if (variant and "young" in str(variant).lower()) else "Adultez"
        headers, col_keys = ["Criterio", current_col, "Infancia"], ["label", "adultez", "infancia"]
    elif "cutoff" in sample:
        headers, col_keys = ["Dimensión", "P. Directa", "Corte", "Categoría"], ["label", "score", "cutoff", "category"]
    elif "percentile" in sample:
        headers, col_keys = ["Indicador / Escala", "Puntaje", "Percentil", "Valoración"], ["label", "raw", "percentile", "category"]
    elif "notes" in sample:
        headers, col_keys = ["Área", "Observación Pedagógica"], ["label", "notes"]
    else:
        headers, col_keys = ["Índice / Subprueba", "Puntaje", "Nivel / Categoría"], ["label", "score", "category"]

    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    for idx, title in enumerate(headers):
        cell = table.rows[0].cells[idx]
        _set_cell_shading(cell, "468486")
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(title)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(9.5)
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    for r_idx, item in enumerate(rows):
        row_cells = table.add_row().cells
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, key in enumerate(col_keys):
            cell = row_cells[c_idx]
            _set_cell_shading(cell, bg)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            run = p.add_run(str(item.get(key, "—")))
            run.font.name = "Calibri"
            run.font.size = Pt(9.5)
            run.font.color.rgb = TEXT_COLOR

    chart_series = analysis.get("chart_series") or []
    chart_buf = _generate_profile_chart(chart_series, f"Perfil Cognitivo — {template_name}")
    if chart_buf:
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(6)
        p_img.add_run().add_picture(chart_buf, width=Inches(5.6))


def build_report_docx(
    profile: dict[str, Any],
    patient: dict[str, Any],
    report: dict[str, Any],
    test_results: list[dict[str, Any]],
    templates_by_code: dict[str, dict[str, Any]],
    signature_bytes: bytes | None = None,
) -> BytesIO:
    """Build a complete formatted Word document (.docx) from structured report data."""
    doc = Document()

    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.9)
        section.right_margin = Inches(0.9)

    header_p = doc.add_paragraph()
    header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header_p.paragraph_format.space_after = Pt(12)
    header_lines = [
        profile.get("clinic_header", "").strip(),
        profile.get("title", "").strip(),
        profile.get("full_name", "").strip(),
        profile.get("contact_email", "").strip(),
        f"Tel: {profile['phone']}" if profile.get("phone") else "",
    ]
    for line in [l for l in header_lines if l]:
        r = header_p.add_run(line + "\n")
        r.font.name = "Calibri"
        r.font.size = Pt(9.5)
        r.font.color.rgb = PRIMARY_COLOR

    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_p.paragraph_format.space_after = Pt(14)
    title_r = title_p.add_run(report.get("report_title") or "INFORME PSICOPEDAGÓGICO")
    title_r.bold = True
    title_r.underline = True
    title_r.font.name = "Calibri"
    title_r.font.size = Pt(13)
    title_r.font.color.rgb = PRIMARY_COLOR

    meta_fields = [
        ("NOMBRE Y APELLIDO", patient.get("full_name", "")),
        ("FECHA DE NACIMIENTO", str(patient.get("birth_date", ""))),
        ("EDAD CRONOLÓGICA", report.get("age_at_evaluation", "")),
        ("ESCOLARIDAD / OCUPACIÓN", report.get("education_snapshot") or patient.get("education_level", "")),
        ("INSTITUCIÓN", patient.get("school_name") or ""),
        ("PROFESIONAL INTERVINIENTE", f"{profile.get('full_name', '')} ({profile.get('license_info', '')})".strip(" ()")),
        ("FECHA DE EVALUACIÓN", str(report.get("evaluation_date", ""))),
    ]
    for label, value in meta_fields:
        if not value:
            continue
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        r_lbl = p.add_run(f"{label}: ")
        r_lbl.bold = True
        r_lbl.font.name = "Calibri"
        r_lbl.font.size = Pt(10)
        r_val = p.add_run(value)
        r_val.font.name = "Calibri"
        r_val.font.size = Pt(10)

    if test_results:
        p_t = doc.add_paragraph()
        p_t.paragraph_format.space_before = Pt(10)
        p_t.paragraph_format.space_after = Pt(3)
        r_t = p_t.add_run("PRUEBAS ADMINISTRADAS")
        r_t.bold = True
        r_t.underline = True
        r_t.font.name = "Calibri"
        r_t.font.size = Pt(11)
        r_t.font.color.rgb = PRIMARY_COLOR
        for tr in test_results:
            tpl = templates_by_code.get(tr["template_code"], {})
            name = tpl.get("name", tr["template_code"])
            if tr.get("variant"):
                name = f"{name} ({tr['variant']})"
            bp = doc.add_paragraph(style="List Bullet")
            bp.paragraph_format.space_after = Pt(2)
            br = bp.add_run(name)
            br.font.name = "Calibri"
            br.font.size = Pt(10)

    tests_by_code: dict[str, list[dict[str, Any]]] = {}
    for tr in test_results:
        tests_by_code.setdefault(tr["template_code"], []).append(tr)

    rendered_test_codes: set[str] = set()
    for sec in report.get("generated_sections") or []:
        sec_title = sec.get("title", "").strip()
        sec_content = sec.get("content", "").strip()
        linked_code = sec.get("linked_test_code")

        if sec_title:
            sp = doc.add_paragraph()
            sp.paragraph_format.space_before = Pt(12)
            sp.paragraph_format.space_after = Pt(4)
            sr = sp.add_run(sec_title.upper())
            sr.bold = True
            sr.underline = True
            sr.font.name = "Calibri"
            sr.font.size = Pt(11)
            sr.font.color.rgb = PRIMARY_COLOR

        if linked_code and linked_code in tests_by_code and linked_code not in rendered_test_codes:
            rendered_test_codes.add(linked_code)
            tpl_name = templates_by_code.get(linked_code, {}).get("short_name", linked_code)
            for tr in tests_by_code[linked_code]:
                _add_test_table(doc, tr, tpl_name)

        if sec_content:
            _add_formatted_paragraph(doc, sec_content)

    sig_p = doc.add_paragraph()
    sig_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    sig_p.paragraph_format.space_before = Pt(24)
    if signature_bytes:
        sig_p.add_run().add_picture(BytesIO(signature_bytes), width=Inches(1.6))
        sig_p.add_run("\n")
    for sline in [profile.get("full_name", ""), profile.get("title", ""), profile.get("license_info", "")]:
        if sline.strip():
            sr = sig_p.add_run(sline.strip() + "\n")
            sr.font.name = "Calibri"
            sr.font.size = Pt(9.5)
            sr.font.color.rgb = MUTED_COLOR

    out = BytesIO()
    doc.save(out)
    out.seek(0)
    return out
