import base64
import ipaddress
import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from urllib.parse import urlparse

import httpx
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt

from app.infrastructure.export.docx_formatting import apply_run_style, normalize_image_bytes
from app.infrastructure.logging import get_logger

_LOGGER = get_logger("informia.export")
_MAX_IMAGE_BYTES = 5 * 1024 * 1024

_ALIGN_MAP = {
    "left": WD_ALIGN_PARAGRAPH.LEFT,
    "center": WD_ALIGN_PARAGRAPH.CENTER,
    "right": WD_ALIGN_PARAGRAPH.RIGHT,
    "justify": WD_ALIGN_PARAGRAPH.JUSTIFY,
}


@dataclass
class _InlineSegment:
    text: str = ""
    bold: bool = False
    italic: bool = False
    underline: bool = False
    image_src: str | None = None
    width_px: int | None = None


@dataclass
class _ParagraphBlock:
    align: WD_ALIGN_PARAGRAPH | None = None
    segments: list[_InlineSegment] = field(default_factory=list)


@dataclass
class _TableBlock:
    rows: list[list[list[_ParagraphBlock]]] = field(default_factory=list)


def _parse_inline_style(style_attr: str | None) -> dict[str, str]:
    styles: dict[str, str] = {}
    if not style_attr:
        return styles
    for chunk in style_attr.split(";"):
        if ":" not in chunk:
            continue
        k, v = chunk.split(":", 1)
        styles[k.strip().lower()] = v.strip().lower()
    return styles


class _HeaderHtmlParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.blocks: list[_ParagraphBlock | _TableBlock] = []
        self._format_stack: list[tuple[bool, bool, bool]] = []
        self._current_para: _ParagraphBlock | None = None
        self._current_table: _TableBlock | None = None
        self._current_row: list[list[_ParagraphBlock]] | None = None
        self._current_cell: list[_ParagraphBlock] | None = None
        self._align_stack: list[WD_ALIGN_PARAGRAPH | None] = []

    def _active_format(self) -> tuple[bool, bool, bool]:
        b = any(item[0] for item in self._format_stack)
        i = any(item[1] for item in self._format_stack)
        u = any(item[2] for item in self._format_stack)
        return b, i, u

    def _active_align(self) -> WD_ALIGN_PARAGRAPH | None:
        for align in reversed(self._align_stack):
            if align is not None:
                return align
        return None

    def _ensure_paragraph(self) -> _ParagraphBlock:
        if self._current_para is None:
            self._current_para = _ParagraphBlock(align=self._active_align())
        return self._current_para

    def _flush_paragraph(self) -> None:
        if self._current_para is None:
            return
        has_content = any(
            seg.image_src or seg.text.strip() for seg in self._current_para.segments
        )
        if has_content:
            if self._current_cell is not None:
                self._current_cell.append(self._current_para)
            else:
                self.blocks.append(self._current_para)
        self._current_para = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        styles = _parse_inline_style(attr_map.get("style"))

        if tag == "table":
            self._flush_paragraph()
            self._current_table = _TableBlock()
            return
        if tag == "tr" and self._current_table is not None:
            self._current_row = []
            return
        if tag in ("td", "th") and self._current_row is not None:
            self._current_cell = []
            align_val = _ALIGN_MAP.get(styles.get("text-align", attr_map.get("align", "").lower()))
            self._align_stack.append(align_val)
            return

        if tag in ("p", "div", "h1", "h2", "h3", "h4", "li"):
            self._flush_paragraph()
            align_val = _ALIGN_MAP.get(styles.get("text-align", attr_map.get("align", "").lower()))
            self._align_stack.append(align_val)
            if tag in ("h1", "h2", "h3", "h4"):
                self._format_stack.append((True, False, False))
            else:
                b = styles.get("font-weight") in ("bold", "700", "600")
                i = styles.get("font-style") == "italic"
                u = "underline" in styles.get("text-decoration", "")
                self._format_stack.append((b, i, u))
            return

        if tag == "br":
            para = self._ensure_paragraph()
            para.segments.append(_InlineSegment(text="\n"))
            return

        if tag == "img":
            src = attr_map.get("src", "").strip()
            if src:
                width_raw = attr_map.get("width", "").strip()
                width_px = int(float(width_raw)) if re.fullmatch(r"\d+(\.\d+)?", width_raw) else None
                para = self._ensure_paragraph()
                para.segments.append(_InlineSegment(image_src=src, width_px=width_px))
            return

        b = tag in ("b", "strong") or styles.get("font-weight") in ("bold", "700", "600")
        i = tag in ("i", "em") or styles.get("font-style") == "italic"
        u = tag == "u" or "underline" in styles.get("text-decoration", "")
        if tag == "b" and styles.get("font-weight") in ("normal", "400"):
            b = False
        self._format_stack.append((b, i, u))

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag == "table" and self._current_table is not None:
            if self._current_table.rows:
                self.blocks.append(self._current_table)
            self._current_table = None
            return
        if tag == "tr" and self._current_table is not None and self._current_row is not None:
            if self._current_row:
                self._current_table.rows.append(self._current_row)
            self._current_row = None
            return
        if tag in ("td", "th") and self._current_row is not None and self._current_cell is not None:
            self._flush_paragraph()
            self._current_row.append(self._current_cell)
            self._current_cell = None
            if self._align_stack:
                self._align_stack.pop()
            return

        if tag in ("p", "div", "h1", "h2", "h3", "h4", "li"):
            self._flush_paragraph()
            if self._align_stack:
                self._align_stack.pop()
            if self._format_stack:
                self._format_stack.pop()
            return

        if tag not in ("br", "img") and self._format_stack:
            self._format_stack.pop()

    def handle_data(self, data: str) -> None:
        if not data:
            return
        cleaned = re.sub(r"[ \t\r\n]+", " ", data)
        if not cleaned.strip():
            return
        para = self._ensure_paragraph()
        bold, italic, underline = self._active_format()
        para.segments.append(
            _InlineSegment(
                text=cleaned,
                bold=bold,
                italic=italic,
                underline=underline,
            )
        )

    def close(self) -> None:
        super().close()
        self._flush_paragraph()


def _is_safe_remote_url(url: str) -> bool:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return False
    host = parsed.hostname.lower()
    if host in ("localhost", "127.0.0.1", "::1"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return True


def _load_image_bytes(src: str) -> bytes | None:
    if src.startswith("data:image/"):
        match = re.match(r"^data:image/[a-zA-Z0-9.+-]+;base64,(.+)$", src, re.DOTALL)
        if not match:
            return None
        try:
            raw = base64.b64decode(match.group(1), validate=True)
            return raw if len(raw) <= _MAX_IMAGE_BYTES else None
        except Exception:
            return None

    if _is_safe_remote_url(src):
        try:
            with httpx.Client(timeout=8.0, follow_redirects=True) as client:
                resp = client.get(src)
                if resp.status_code == 200 and len(resp.content) <= _MAX_IMAGE_BYTES:
                    return resp.content
        except Exception as exc:
            _LOGGER.warning(
                "Failed downloading header image",
                extra={"context": {"error_type": type(exc).__name__}},
            )
    return None


def _clear_table_borders(table) -> None:
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "none")
        borders.append(el)
    tbl_pr.append(borders)


def _render_paragraph(
    target_paragraph,
    block: _ParagraphBlock,
    max_image_inches: float,
) -> None:
    if block.align is not None:
        target_paragraph.alignment = block.align
    target_paragraph.paragraph_format.space_after = Pt(2)
    target_paragraph.paragraph_format.space_before = Pt(0)
    target_paragraph.paragraph_format.line_spacing = 1.1

    for seg in block.segments:
        if seg.image_src:
            raw_bytes = _load_image_bytes(seg.image_src)
            if not raw_bytes:
                continue
            try:
                stream, width_px, _ = normalize_image_bytes(raw_bytes)
                target_inches = (
                    min(seg.width_px / 96.0, max_image_inches)
                    if seg.width_px
                    else min(width_px / 96.0, max_image_inches)
                )
                target_paragraph.add_run().add_picture(stream, width=Inches(max(target_inches, 0.3)))
            except Exception:
                continue
        elif seg.text:
            run = target_paragraph.add_run(seg.text)
            apply_run_style(
                run,
                9.5,
                bold=seg.bold,
                italic=seg.italic,
                underline=seg.underline,
            )


def render_custom_header_html(header, raw_html: str) -> None:
    parser = _HeaderHtmlParser()
    parser.feed(raw_html)
    parser.close()

    if not parser.blocks:
        return

    first_default_p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
    used_first_p = False

    for block in parser.blocks:
        if isinstance(block, _ParagraphBlock):
            p = first_default_p if not used_first_p else header.add_paragraph()
            used_first_p = True
            _render_paragraph(p, block, max_image_inches=6.2)
        elif isinstance(block, _TableBlock):
            cols = max((len(r) for r in block.rows), default=1)
            if cols <= 0:
                continue
            table = header.add_table(rows=len(block.rows), cols=cols, width=Inches(6.5))
            table.alignment = WD_TABLE_ALIGNMENT.CENTER
            _clear_table_borders(table)
            max_cell_img = max(1.2, 6.2 / cols)
            for row_idx, row_cells in enumerate(block.rows):
                for col_idx in range(min(cols, len(row_cells))):
                    cell = table.rows[row_idx].cells[col_idx]
                    cell_paras = row_cells[col_idx]
                    if not cell_paras:
                        continue
                    for p_idx, cell_para in enumerate(cell_paras):
                        p = cell.paragraphs[0] if p_idx == 0 else cell.add_paragraph()
                        _render_paragraph(p, cell_para, max_image_inches=max_cell_img)
