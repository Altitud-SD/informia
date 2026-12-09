import re
import unicodedata
from typing import Any

from app.domain.models import Patient, ProfessionalProfile

PATIENT_TOKEN = "[PACIENTE]"
PATIENT_FULL_TOKEN = "[PACIENTE_COMPLETO]"
SCHOOL_TOKEN = "[ESCUELA]"
PROFESSIONAL_TOKEN = "[PROFESIONAL]"

VOWEL_ACCENTS: dict[str, str] = {
    "a": "[aáäà]",
    "e": "[eéëè]",
    "i": "[iíïì]",
    "o": "[oóöò]",
    "u": "[uúüù]",
}


def _strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def _build_accent_tolerant_pattern(term: str) -> re.Pattern[str]:
    escaped_chars: list[str] = []
    for ch in term:
        base = _strip_accents(ch.lower())
        escaped_chars.append(VOWEL_ACCENTS[base] if base in VOWEL_ACCENTS else re.escape(ch))
    return re.compile(rf"\b{''.join(escaped_chars)}\b", re.IGNORECASE)


class AnonymizationSession:
    def __init__(
        self,
        patient_full_name: str,
        patient_first_name: str,
        school_name: str,
        professional_name: str,
    ) -> None:
        self._patient_full_name = patient_full_name.strip()
        self._patient_first_name = patient_first_name.strip()
        self._school_name = school_name.strip()
        self._professional_name = professional_name.strip()
        self._mask_rules = self._compile_rules()

    @classmethod
    def from_patient_and_profile(cls, patient: Patient, profile: ProfessionalProfile) -> "AnonymizationSession":
        return cls(
            patient_full_name=patient.full_name,
            patient_first_name=patient.first_name(),
            school_name=patient.school_name,
            professional_name=profile.full_name,
        )

    def _compile_rules(self) -> list[tuple[re.Pattern[str], str]]:
        raw_pairs: list[tuple[str, str]] = []
        if self._patient_full_name:
            raw_pairs.append((self._patient_full_name, PATIENT_TOKEN))
            parts = [p.strip() for p in re.split(r"[\s,]+", self._patient_full_name) if len(p.strip()) >= 3]
            for part in parts:
                raw_pairs.append((part, PATIENT_TOKEN))
        if self._school_name:
            raw_pairs.append((self._school_name, SCHOOL_TOKEN))
        if self._professional_name:
            raw_pairs.append((self._professional_name, PROFESSIONAL_TOKEN))

        raw_pairs.sort(key=lambda pair: len(pair[0]), reverse=True)
        seen: set[str] = set()
        compiled: list[tuple[re.Pattern[str], str]] = []
        for original, placeholder in raw_pairs:
            norm = _strip_accents(original).lower()
            if norm in seen:
                continue
            seen.add(norm)
            compiled.append((_build_accent_tolerant_pattern(original), placeholder))
        return compiled

    def mask_text(self, text: str) -> str:
        if not text:
            return text
        masked = text
        for pattern, placeholder in self._mask_rules:
            masked = pattern.sub(placeholder, masked)
        return re.sub(r"(\[PACIENTE\]\s*){2,}", f"{PATIENT_TOKEN} ", masked).strip()

    def mask_structure(self, data: Any) -> Any:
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
        first_or_full = self._patient_first_name or self._patient_full_name or "el/la paciente"
        restored = text.replace(PATIENT_FULL_TOKEN, self._patient_full_name or first_or_full)
        restored = restored.replace(PATIENT_TOKEN, first_or_full)
        restored = restored.replace(SCHOOL_TOKEN, self._school_name or "la institución educativa")
        if self._professional_name:
            restored = restored.replace(PROFESSIONAL_TOKEN, self._professional_name)
        return restored
