from io import BytesIO
from pathlib import Path
import re

from docx import Document
from pypdf import PdfReader

from app.domain.exceptions import ErrorCode, ValidationDomainError
from app.domain.ports import StyleDocumentExtractorPort

_SUPPORTED_EXTENSIONS = {".pdf", ".docx"}
_PII_HEADER_LINE_RE = re.compile(
    r"^\s*(?:nombre(?:\s+y\s+apellido)?|paciente|alumno|alumna|fecha\s+de\s+nacimiento|edad|dni|documento|escuela|colegio|instituci[oó]n)\s*[:\-].*$",
    re.IGNORECASE | re.MULTILINE,
)
_DNI_INLINE_RE = re.compile(r"\bD\.?N\.?I\.?\s*[:.]?\s*\d{1,3}(?:\.?\d{3}){2}\b", re.IGNORECASE)
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")


class DocumentTextExtractor(StyleDocumentExtractorPort):
    def extract_text(self, filename: str, content_bytes: bytes) -> str:
        extension = Path(filename or "").suffix.lower()
        if extension not in _SUPPORTED_EXTENSIONS:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_UNSUPPORTED_TYPE,
                "Solo se admiten archivos PDF (.pdf) o Word (.docx).",
            )

        if extension == ".pdf":
            raw_text = self._extract_pdf_text(content_bytes)
        else:
            raw_text = self._extract_docx_text(content_bytes)

        normalized = self._sanitize_and_normalize(raw_text)
        if not normalized:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_EMPTY_TEXT,
                "No se encontró texto seleccionable en el archivo. Si es un PDF escaneado como imagen, pegá el texto manualmente.",
            )
        return normalized

    def _extract_pdf_text(self, content_bytes: bytes) -> str:
        try:
            reader = PdfReader(BytesIO(content_bytes))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n\n".join(part for part in pages if part.strip())
        except Exception as exc:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_EXTRACTION_FAILED,
                "No se pudo leer el archivo PDF. Verificá que no esté dañado ni protegido con contraseña.",
            ) from exc

    def _extract_docx_text(self, content_bytes: bytes) -> str:
        try:
            document = Document(BytesIO(content_bytes))
            paragraphs = [paragraph.text for paragraph in document.paragraphs if paragraph.text.strip()]
            return "\n".join(paragraphs)
        except Exception as exc:
            raise ValidationDomainError(
                ErrorCode.STYLE_FILE_EXTRACTION_FAILED,
                "No se pudo leer el archivo Word (.docx). Verificá que no esté dañado.",
            ) from exc

    def _sanitize_and_normalize(self, raw_text: str) -> str:
        cleaned = _PII_HEADER_LINE_RE.sub("", raw_text)
        cleaned = _DNI_INLINE_RE.sub("[DNI]", cleaned)
        cleaned = _EMAIL_RE.sub("[EMAIL]", cleaned)
        cleaned = re.sub(r"[ \t]+\n", "\n", cleaned)
        cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
        return cleaned.strip()
