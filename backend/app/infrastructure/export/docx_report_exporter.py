import re
import unicodedata
from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt

from app.domain.exceptions import ErrorCode, ExternalDependencyError
from app.domain.models import DiagnosisMode, ReportAggregate, ReportType, TestResult, TestTemplate
from app.domain.ports import DocumentExporterPort
from app.infrastructure.export.chart_renderer import render_cognitive_profile_chart
from app.infrastructure.export.docx_formatting import (
    HEADER_HEX,
    apply_run_style,
    apply_style_arial_black,
    normalize_image_bytes,
)
from app.infrastructure.export.header_html_renderer import render_custom_header_html
from app.infrastructure.logging import get_logger


def _normalize_heading(text: str) -> str:
    stripped = unicodedata.normalize("NFKD", text or "")
    no_accents = "".join(ch for ch in stripped if not unicodedata.combining(ch))
    cleaned = re.sub(r"^[#*\-\d.\s]+", "", no_accents)
    cleaned = re.sub(r"[:.*#\s]+$", "", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip().lower()


def _strip_duplicate_leading_title(
    text: str,
    forbidden_titles: tuple[str, ...],
) -> str:
    normalized_forbidden = {_normalize_heading(t) for t in forbidden_titles if t and t.strip()}
    lines = text.splitlines()
    while lines and not lines[0].strip():
        lines.pop(0)
    if lines and _normalize_heading(lines[0]) in normalized_forbidden:
        lines.pop(0)
    return "\n".join(lines)


def _normalize_signature_image(signature_bytes: bytes):
    stream, _, _ = normalize_image_bytes(signature_bytes)
    return stream


def _set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill_hex)
    tc_pr.append(shd)


def _resolve_table_columns(sample_row: dict[str, Any], variant: str | None) -> tuple[list[str], list[str]]:
    if "adultez" in sample_row:
        current_col = "Actual" if (variant and "young" in variant.lower()) else "Adultez"
        return ["Criterio", current_col, "Infancia"], ["label", "adultez", "infancia"]
    if "cutoff" in sample_row:
        return ["Dimensión", "P. Directa", "Corte", "Categoría"], ["label", "score", "cutoff", "category"]
    if "percentile" in sample_row:
        return ["Indicador / Escala", "Puntaje", "Percentil", "Valoración"], ["label", "raw", "percentile", "category"]
    if "notes" in sample_row:
        return ["Área", "Observación Pedagógica"], ["label", "notes"]
    return ["Índice / Subprueba", "Puntaje", "Nivel / Categoría"], ["label", "score", "category"]


def _add_formatted_paragraphs(
    doc: Document,
    text: str,
    *,
    forbidden_titles: tuple[str, ...] = (),
) -> None:
    effective_text = _strip_duplicate_leading_title(text, forbidden_titles) if forbidden_titles else text
    for raw_line in effective_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        is_bullet = line.startswith("- ") or line.startswith("• ") or line.startswith("* ")
        clean_line = line[2:].strip() if is_bullet else line

        paragraph = doc.add_paragraph(style="List Bullet" if is_bullet else None)
        paragraph.paragraph_format.space_after = Pt(4)
        paragraph.paragraph_format.line_spacing = 1.15

        parts = clean_line.split("**")
        for idx, part in enumerate(parts):
            if not part:
                continue
            run = paragraph.add_run(part)
            apply_run_style(run, 10.5, bold=(idx % 2 == 1))


def _add_test_table(doc: Document, test_result: TestResult, template_name: str) -> None:
    analysis = test_result.computed_analysis
    if not analysis or not analysis.rows:
        return

    heading_text = f"Resultados: {template_name}" + (
        f" ({test_result.variant})" if test_result.variant else ""
    )
    heading = doc.add_paragraph()
    heading.paragraph_format.space_before = Pt(6)
    heading.paragraph_format.space_after = Pt(3)
    heading_run = heading.add_run(heading_text)
    apply_run_style(heading_run, 10.5, bold=True)

    headers, col_keys = _resolve_table_columns(analysis.rows[0], test_result.variant)
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    for idx, header_title in enumerate(headers):
        cell = table.rows[0].cells[idx]
        _set_cell_shading(cell, HEADER_HEX)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(header_title)
        apply_run_style(run, 9.5, bold=True)

    for row_idx, item in enumerate(analysis.rows):
        row_cells = table.add_row().cells
        bg_hex = "F8FAFC" if row_idx % 2 == 1 else "FFFFFF"
        for col_idx, key in enumerate(col_keys):
            cell = row_cells[col_idx]
            _set_cell_shading(cell, bg_hex)
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            run = p.add_run(str(item.get(key, "—")))
            apply_run_style(run, 9.5)

    chart_buffer = render_cognitive_profile_chart(
        analysis.chart_series,
        f"Perfil Cognitivo — {template_name}",
    )
    if chart_buffer:
        img_paragraph = doc.add_paragraph()
        img_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        img_paragraph.paragraph_format.space_before = Pt(6)
        img_paragraph.add_run().add_picture(chart_buffer, width=Inches(5.6))


class DocxReportExporter(DocumentExporterPort):
    def __init__(self) -> None:
        self._logger = get_logger("informia.export")

    def export_docx(
        self,
        aggregate: ReportAggregate,
        templates_by_code: dict[str, TestTemplate],
        signature_bytes: bytes | None,
    ) -> BytesIO:
        try:
            return self._render(aggregate, templates_by_code, signature_bytes)
        except Exception as exc:
            self._logger.error(
                "DOCX generation failed",
                extra={"context": {"report_id": aggregate.report.id, "error_type": type(exc).__name__}},
            )
            raise ExternalDependencyError(
                ErrorCode.DOCX_EXPORT_FAILED,
                "No se pudo generar el documento Word.",
                http_status=500,
            ) from exc

    def _render(
        self,
        aggregate: ReportAggregate,
        templates_by_code: dict[str, TestTemplate],
        signature_bytes: bytes | None,
    ) -> BytesIO:
        doc = Document()
        apply_style_arial_black(doc.styles["Normal"])
        if "List Bullet" in doc.styles:
            apply_style_arial_black(doc.styles["List Bullet"])
        for section in doc.sections:
            section.top_margin = Inches(0.8)
            section.bottom_margin = Inches(0.8)
            section.left_margin = Inches(0.9)
            section.right_margin = Inches(0.9)
            section.header_distance = Inches(0.35)

        custom_header_html = aggregate.report.clinical_perception.custom_header_html.strip()
        if custom_header_html:
            render_custom_header_html(doc.sections[0].header, custom_header_html)
        else:
            header_lines = aggregate.display_clinic_header_lines()
            if header_lines:
                header_p = doc.add_paragraph()
                header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
                header_p.paragraph_format.space_after = Pt(12)
                for line in header_lines:
                    run = header_p.add_run(line + "\n")
                    apply_run_style(run, 9.5)

        is_evolutive = aggregate.report.clinical_perception.report_type == ReportType.EVOLUTIVE
        default_title = (
            "INFORME EVOLUTIVO"
            if is_evolutive
            else "INFORME PSICOPEDAGÓGICO"
        )
        effective_doc_title = aggregate.report.report_title.strip() or default_title

        title_p = doc.add_paragraph()
        title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        title_p.paragraph_format.space_after = Pt(14)
        title_run = title_p.add_run(effective_doc_title)
        apply_run_style(title_run, 13, bold=True, underline=True)

        if is_evolutive:
            self._render_evolutive_header_blocks(doc, aggregate)
        else:
            self._render_tests_header_blocks(doc, aggregate, templates_by_code)

        tests_by_code: dict[str, list[TestResult]] = {}
        for tr in aggregate.test_results:
            tests_by_code.setdefault(tr.template_code, []).append(tr)

        rendered_codes: set[str] = set()
        seen_section_titles: set[str] = {_normalize_heading(effective_doc_title)}
        for sec in aggregate.report.generated_sections:
            sec_title = sec.title.strip()
            sec_content = sec.content.strip()
            linked_code = sec.linked_test_code

            norm_title = _normalize_heading(sec_title)
            if sec_title and norm_title not in seen_section_titles:
                seen_section_titles.add(norm_title)
                sp = doc.add_paragraph()
                sp.paragraph_format.space_before = Pt(12)
                sp.paragraph_format.space_after = Pt(4)
                sr = sp.add_run(sec_title.upper())
                apply_run_style(sr, 11, bold=True, underline=True)

            if linked_code and linked_code in tests_by_code and linked_code not in rendered_codes:
                rendered_codes.add(linked_code)
                tpl = templates_by_code.get(linked_code)
                tpl_name = tpl.short_name if tpl else linked_code
                for tr in tests_by_code[linked_code]:
                    _add_test_table(doc, tr, tpl_name)

            if sec_content:
                _add_formatted_paragraphs(
                    doc,
                    sec_content,
                    forbidden_titles=(sec_title, effective_doc_title),
                )

        sig_p = doc.add_paragraph()
        sig_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        sig_p.paragraph_format.space_before = Pt(24)
        if signature_bytes:
            try:
                normalized_sig = _normalize_signature_image(signature_bytes)
                sig_p.add_run().add_picture(normalized_sig, width=Inches(1.6))
                sig_p.add_run("\n")
            except Exception as exc:
                self._logger.warning(
                    "Invalid signature image ignored during DOCX export",
                    extra={"context": {"error_type": type(exc).__name__}},
                )
        for line in aggregate.profile.display_signature_lines():
            sr = sig_p.add_run(line + "\n")
            apply_run_style(sr, 9.5)

        output = BytesIO()
        doc.save(output)
        output.seek(0)
        return output

    def _add_sub_heading(self, doc: Document, heading: str) -> None:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(3)
        run = p.add_run(heading)
        apply_run_style(run, 11, bold=True, underline=True)

    def _add_meta_rows(self, doc: Document, meta_fields: tuple[tuple[str, str], ...]) -> None:
        for label, value in meta_fields:
            if not value:
                continue
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            r_lbl = p.add_run(f"{label}: ")
            apply_run_style(r_lbl, 10, bold=True)
            r_val = p.add_run(value)
            apply_run_style(r_val, 10)

    def _render_evolutive_header_blocks(self, doc: Document, aggregate: ReportAggregate) -> None:
        perception = aggregate.report.clinical_perception
        dx_parts = [
            part.strip()
            for part in (
                perception.diagnostic_impression,
                ", ".join(perception.diagnostic_codes) if perception.diagnostic_codes else "",
            )
            if part and part.strip()
        ]
        dx_value = " — ".join(dx_parts)
        dx_row_label = (
            "Dx presuntivo"
            if perception.diagnosis_mode == DiagnosisMode.PRESUMPTIVE
            else "Dx"
        )

        self._add_sub_heading(doc, "I.- DATOS IDENTIFICATORIOS DEL PACIENTE")
        patient_fields = (
            ("Nombre y apellido", aggregate.patient.full_name),
            ("Fecha de nacimiento", aggregate.patient.birth_date.isoformat()),
            ("Edad", aggregate.report.age_at_evaluation),
            ("DNI", perception.patient_dni.strip()),
            ("Escolaridad", aggregate.effective_education_level()),
            ("Institución", aggregate.patient.school_name),
            (dx_row_label, dx_value),
            ("Período evaluado", perception.evaluation_period.strip()),
            ("Fecha de emisión", aggregate.report.evaluation_date.isoformat()),
        )
        self._add_meta_rows(doc, patient_fields)

        prof_fields = (
            ("Profesional", aggregate.profile.full_name.strip()),
            ("Título", aggregate.profile.title.strip()),
            ("Matrícula", aggregate.profile.license_info.strip()),
        )
        if any(val for _, val in prof_fields):
            self._add_sub_heading(doc, "II.- DATOS DE LA PROFESIONAL TRATANTE")
            self._add_meta_rows(doc, prof_fields)

    def _render_tests_header_blocks(
        self,
        doc: Document,
        aggregate: ReportAggregate,
        templates_by_code: dict[str, TestTemplate],
    ) -> None:
        prof_line = f"{aggregate.profile.full_name} ({aggregate.profile.license_info})".strip(" ()")
        meta_fields = (
            ("NOMBRE Y APELLIDO", aggregate.patient.full_name),
            ("DNI", aggregate.report.clinical_perception.patient_dni.strip()),
            ("FECHA DE NACIMIENTO", aggregate.patient.birth_date.isoformat()),
            ("EDAD CRONOLÓGICA", aggregate.report.age_at_evaluation),
            ("ESCOLARIDAD / OCUPACIÓN", aggregate.effective_education_level()),
            ("INSTITUCIÓN", aggregate.patient.school_name),
            ("PROFESIONAL INTERVINIENTE", prof_line),
            ("FECHA DE EVALUACIÓN", aggregate.report.evaluation_date.isoformat()),
        )
        self._add_meta_rows(doc, meta_fields)

        if aggregate.test_results:
            self._add_sub_heading(doc, "PRUEBAS ADMINISTRADAS")
            for tr in aggregate.test_results:
                tpl = templates_by_code.get(tr.template_code)
                name = tpl.name if tpl else tr.template_code
                if tr.variant:
                    name = f"{name} ({tr.variant})"
                bullet_p = doc.add_paragraph(style="List Bullet")
                bullet_p.paragraph_format.space_after = Pt(2)
                bullet_r = bullet_p.add_run(name)
                apply_run_style(bullet_r, 10)
