import re
import unicodedata
from dataclasses import dataclass, field


def _strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


@dataclass
class AnonymizationSession:
    """Reversible PII mapper that masks names/schools before calling an external LLM."""

    patient_full_name: str
    patient_first_name: str
    school_name: str
    professional_name: str
    extra_replacements: list[tuple[str, str]] = field(default_factory=list)
    _mask_rules: list[tuple[re.Pattern[str], str]] = field(init=False, default_factory=list)

    def __post_init__(self) -> None:
        raw_pairs: list[tuple[str, str]] = []

        full = self.patient_full_name.strip()
        if full:
            raw_pairs.append((full, "[PACIENTE]"))
            parts = [p.strip() for p in re.split(r"[\s,]+", full) if len(p.strip()) >= 3]
            for part in parts:
                raw_pairs.append((part, "[PACIENTE]"))

        if self.school_name.strip():
            raw_pairs.append((self.school_name.strip(), "[ESCUELA]"))

        if self.professional_name.strip():
            raw_pairs.append((self.professional_name.strip(), "[PROFESIONAL]"))

        for original, placeholder in self.extra_replacements:
            if original.strip():
                raw_pairs.append((original.strip(), placeholder))

        raw_pairs.sort(key=lambda pair: len(pair[0]), reverse=True)

        seen: set[str] = set()
        for original, placeholder in raw_pairs:
            norm = _strip_accents(original).lower()
            if norm in seen:
                continue
            seen.add(norm)
            escaped_chars = []
            for ch in original:
                base = _strip_accents(ch.lower())
                if base in "aeiou":
                    accented = {
                        "a": "[aáäà]",
                        "e": "[eéëè]",
                        "i": "[iíïì]",
                        "o": "[oóöò]",
                        "u": "[uúüù]",
                    }[base]
                    escaped_chars.append(accented)
                else:
                    escaped_chars.append(re.escape(ch))
            pattern = re.compile(rf"\b{''.join(escaped_chars)}\b", re.IGNORECASE)
            self._mask_rules.append((pattern, placeholder))

    def mask_text(self, text: str) -> str:
        if not text:
            return text
        masked = text
        for pattern, placeholder in self._mask_rules:
            masked = pattern.sub(placeholder, masked)
        masked = re.sub(r"(\[PACIENTE\]\s*){2,}", "[PACIENTE] ", masked).strip()
        return masked

    def mask_structure(self, data):
        if isinstance(data, str):
            return self.mask_text(data)
        if isinstance(data, list):
            return [self.mask_structure(item) for item in data]
        if isinstance(data, dict):
            return {k: self.mask_structure(v) for k, v in data.items()}
        return data

    def restore_text(self, text: str) -> str:
        if not text:
            return text
        first_or_full = self.patient_first_name.strip() or self.patient_full_name.strip() or "el/la paciente"
        restored = text.replace("[PACIENTE_COMPLETO]", self.patient_full_name.strip() or first_or_full)
        restored = restored.replace("[PACIENTE]", first_or_full)
        if self.school_name.strip():
            restored = restored.replace("[ESCUELA]", self.school_name.strip())
        else:
            restored = restored.replace("[ESCUELA]", "la institución educativa")
        if self.professional_name.strip():
            restored = restored.replace("[PROFESIONAL]", self.professional_name.strip())
        return restored
