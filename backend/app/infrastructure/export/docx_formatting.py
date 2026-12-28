from io import BytesIO
from PIL import Image, ImageOps
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor

BLACK_COLOR = RGBColor(0x00, 0x00, 0x00)
HEADER_HEX = "E5E7EB"
FONT_NAME = "Arial"


def force_arial_rfonts(element_with_rpr) -> None:
    r_pr = element_with_rpr._element.get_or_add_rPr()
    r_fonts = r_pr.find(qn("w:rFonts"))
    if r_fonts is None:
        r_fonts = OxmlElement("w:rFonts")
        r_pr.insert(0, r_fonts)
    for theme_attr in ("w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"):
        if qn(theme_attr) in r_fonts.attrib:
            del r_fonts.attrib[qn(theme_attr)]
    for font_attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        r_fonts.set(qn(font_attr), FONT_NAME)


def apply_run_style(
    run,
    size_pt: float,
    *,
    bold: bool = False,
    italic: bool = False,
    underline: bool = False,
) -> None:
    run.bold = bold
    run.italic = italic
    run.underline = underline
    run.font.name = FONT_NAME
    run.font.size = Pt(size_pt)
    run.font.color.rgb = BLACK_COLOR
    force_arial_rfonts(run)


def apply_style_arial_black(style) -> None:
    style.font.name = FONT_NAME
    style.font.color.rgb = BLACK_COLOR
    force_arial_rfonts(style)


def normalize_image_bytes(image_bytes: bytes) -> tuple[BytesIO, int, int]:
    with Image.open(BytesIO(image_bytes)) as img:
        transposed = ImageOps.exif_transpose(img)
        if transposed.mode not in ("RGB", "RGBA"):
            transposed = transposed.convert("RGBA")
        width_px, height_px = transposed.size
        out = BytesIO()
        transposed.save(out, format="PNG")
        out.seek(0)
        return out, width_px, height_px
