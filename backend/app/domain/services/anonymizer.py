import re
import unicodedata
from typing import Any

from app.domain.models import Patient, ProfessionalProfile

PATIENT_TOKEN = "[PACIENTE]"
PATIENT_FULL_TOKEN = "[PACIENTE_COMPLETO]"
SCHOOL_TOKEN = "[ESCUELA]"
PROFESSIONAL_TOKEN = "[PROFESIONAL]"
CLINIC_TOKEN = "[CONSULTORIO]"
DNI_TOKEN = "[DNI]"
EMAIL_TOKEN = "[EMAIL]"
PHONE_TOKEN = "[TELÉFONO]"
ADDRESS_TOKEN = "[DOMICILIO]"
THIRD_PARTY_TOKEN = "[TERCERO]"
RELATIVE_TOKEN = "[FAMILIAR]"

VOWEL_ACCENTS: dict[str, str] = {
    "a": "[aáäà]",
    "e": "[eéëè]",
    "i": "[iíïì]",
    "o": "[oóöò]",
    "u": "[uúüù]",
}

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_GENERIC_DNI_RE = re.compile(
    r"(?:\bD\.?N\.?I\.?\s*[:.]?\s*\d{1,3}(?:\.?\d{3}){2}\b|\b\d{1,2}\.\d{3}\.\d{3}\b)",
    re.IGNORECASE,
)
_PHONE_RE = re.compile(
    r"(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s.-])\d{3,4}[\s.-]\d{4}\b"
)
_ADDRESS_RE = re.compile(
    r"\b(?:calle|av\.?|avenida|pasaje|bulevar|bv\.?)\s+[A-ZÁÉÍÓÚÑa-záéíóúñ0-9.\s]{2,35}\s+\d{1,5}\b",
    re.IGNORECASE,
)
_TITLE_PERSON_RE = re.compile(
    r"\b(Dr\.?|Dra\.?|Lic\.?|Prof\.?|Sr\.?|Sra\.?|Mg\.?|Ing\.?|Psic\.?|Psicop\.?|Neurolog[oa]|Neur[oó]log[oa]|Pediatra|Psiquiatra|Fonoaudi[oó]log[oa]|Terapista|Docente|Maestr[oa]|Se[nñ]o)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}(?:\s+(?:de|del|la|las|los)?\s*[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}){0,2})"
)
_KINSHIP_PERSON_RE = re.compile(
    r"\b(madre|mam[aá]|padre|pap[aá]|abuel[oa]|herman[oa]|t[ií][oa]|tutor[a]?|prim[oa]|compa[nñ]er[oa]|pareja|novi[oa]|espos[oa]|hij[oa]|cuidador[a]?|madrina|padrino)(?:\s+(?:mayor|menor|patern[oa]|matern[oa]|llamad[oa]))?\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}){0,2})",
    re.IGNORECASE,
)
_CAPITALIZED_PAIR_RE = re.compile(
    r"\b([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})(?:\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}))?\b"
)

_HONORIFIC_WORDS = {"lic", "lic.", "dr", "dr.", "dra", "dra.", "prof", "prof.", "mg", "mg."}

_NON_NAME_CAPITALIZED_WORDS = {
    "trastorno", "deficit", "atencion", "memoria", "comprension", "velocidad", "procesamiento",
    "razonamiento", "visoespacial", "fluidez", "ejecutivo", "ejecutiva", "ejecutivas",
    "psicopedagogia", "psicopedagogico", "psicopedagogica", "neuropsicologico", "neuropsicologica",
    "neurocognitivo", "neurocognitiva", "fonoaudiologia", "psicologia", "neurologia",
    "psiquiatria", "terapia", "ocupacional", "acompanante", "terapeutico", "maestra",
    "integradora", "nivel", "inicial", "primario", "primaria", "secundario", "secundaria",
    "jardin", "escuela", "colegio", "instituto", "institucion", "consultorio", "consultorios",
    "buenos", "aires", "capital", "federal", "provincia", "argentina", "chile", "espana",
    "lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo",
    "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre", "informe", "evaluacion",
    "motivo", "consulta", "conclusiones", "orientaciones", "familia", "sugerencias",
    "fortalezas", "debilidades", "observacion", "conducta", "actitud", "pruebas",
    "administradas", "indice", "compuesto", "puntaje", "percentil", "escalar", "promedio",
    "superior", "descendido", "inferior", "limitrofe", "presencia", "ausencia",
    "lectura", "escritura", "calculo", "dislexia", "discalculia", "autismo", "espectro",
    "autista", "hiperactividad", "impulsividad", "inatencion", "educacion", "fisica",
    "lengua", "matematica", "matematicas", "ciencias", "sociales", "naturales", "ingles",
    "diagnostico", "presuntivo", "clinico", "clinica", "medico", "medica", "pediatra",
    "certificado", "unico", "discapacidad", "paciente", "edad", "cronologica", "escolaridad",
}

_COMMON_SPANISH_GIVEN_NAMES = {
    "agustin", "alejandro", "alexis", "alfonso", "alicia", "alvaro", "amparo", "ana",
    "andrea", "andres", "antonella", "antonio", "ariel", "axel", "bautista", "beatriz",
    "belen", "benjamin", "bianca", "bruno", "camila", "candela", "carla", "carlos",
    "carmen", "carolina", "catalina", "cecilia", "celeste", "clara", "claudia", "cristian",
    "daniel", "daniela", "dante", "david", "delfina", "diego", "dolores", "eduardo",
    "elena", "elias", "emilia", "emiliano", "emilio", "emma", "enrique", "enzo",
    "esteban", "estefania", "eugenia", "eva", "ezequiel", "fabian", "facundo", "federico",
    "felipe", "fernanda", "fernando", "florencia", "francesco", "francisco", "franco",
    "gabriel", "gabriela", "gaston", "german", "gianluca", "gonzalo", "graciela",
    "guadalupe", "guillermo", "gustavo", "hector", "hernan", "hugo", "ignacio", "ines",
    "isabel", "isabella", "ivan", "jacinto", "javier", "jeronimo", "jesica", "joaquin",
    "jorge", "jose", "juan", "juana", "julia", "julian", "juliana", "justina", "karina",
    "laura", "lautaro", "leandro", "leonardo", "leticia", "lidia", "liliana", "lorenzo",
    "lucas", "lucia", "luciana", "luciano", "luis", "luisa", "malena", "manuel",
    "marcela", "marcelo", "marcos", "margarita", "maria", "mariana", "mariano", "marina",
    "mario", "marta", "martin", "martina", "mateo", "matias", "mauricio", "maximiliano",
    "maximo", "melina", "mercedes", "micaela", "miguel", "milagros", "miriam", "monica",
    "morena", "nadia", "nahuel", "natalia", "nicolas", "noelia", "nora", "norma",
    "olivia", "oscar", "pablo", "paloma", "patricia", "paula", "pedro", "pilar",
    "rafael", "ramiro", "raul", "renata", "ricardo", "roberto", "rocio", "rodrigo",
    "romina", "rosa", "rosario", "ruben", "sabrina", "salome", "samuel", "sandra",
    "santiago", "santino", "sara", "sebastian", "sergio", "silvana", "silvia", "silvina",
    "sofia", "soledad", "susana", "tadeo", "tatiana", "thiago", "tomas", "trinidad",
    "ulises", "valentina", "valentin", "valeria", "vanesa", "veronica", "vicente",
    "victoria", "virginia", "viviana", "walter", "yamila", "yanina", "zoe",
}

_STANDALONE_NAME_RE = re.compile(r"\b([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})\b")


def _strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def _build_accent_tolerant_pattern(term: str) -> re.Pattern[str]:
    escaped_chars: list[str] = []
    for ch in term:
        base = _strip_accents(ch.lower())
        escaped_chars.append(VOWEL_ACCENTS[base] if base in VOWEL_ACCENTS else re.escape(ch))
    return re.compile(rf"\b{''.join(escaped_chars)}\b", re.IGNORECASE)


def _is_non_name_phrase(words: list[str]) -> bool:
    return any(_strip_accents(word).lower() in _NON_NAME_CAPITALIZED_WORDS for word in words)


def sanitize_unstructured_pii(text: str) -> tuple[str, bool]:
    if not text:
        return text, False

    original = text
    masked = _EMAIL_RE.sub(EMAIL_TOKEN, text)
    masked = _GENERIC_DNI_RE.sub(DNI_TOKEN, masked)
    masked = _PHONE_RE.sub(PHONE_TOKEN, masked)
    masked = _ADDRESS_RE.sub(ADDRESS_TOKEN, masked)

    def _replace_titled_person(match: re.Match[str]) -> str:
        role = match.group(1)
        return f"{role} {THIRD_PARTY_TOKEN}"

    masked = _TITLE_PERSON_RE.sub(_replace_titled_person, masked)

    def _replace_kinship_person(match: re.Match[str]) -> str:
        relation = match.group(1)
        return f"{relation} {RELATIVE_TOKEN}"

    masked = _KINSHIP_PERSON_RE.sub(_replace_kinship_person, masked)

    def _replace_capitalized_pair(match: re.Match[str]) -> str:
        parts = [p for p in match.groups() if p]
        if _is_non_name_phrase(parts):
            return match.group(0)
        return THIRD_PARTY_TOKEN

    masked = _CAPITALIZED_PAIR_RE.sub(_replace_capitalized_pair, masked)

    def _replace_standalone_given_name(match: re.Match[str]) -> str:
        word = match.group(1)
        norm = _strip_accents(word).lower()
        if norm in _COMMON_SPANISH_GIVEN_NAMES:
            return THIRD_PARTY_TOKEN
        return word

    masked = _STANDALONE_NAME_RE.sub(_replace_standalone_given_name, masked)
    return masked, masked != original


class AnonymizationSession:
    def __init__(
        self,
        patient_full_name: str,
        patient_first_name: str,
        school_name: str,
        professional_name: str,
        patient_dni: str = "",
        clinic_name: str = "",
        clinic_address: str = "",
    ) -> None:
        self._patient_full_name = patient_full_name.strip()
        self._patient_first_name = patient_first_name.strip()
        self._school_name = school_name.strip()
        self._professional_name = professional_name.strip()
        self._patient_dni = patient_dni.strip()
        self._clinic_name = clinic_name.strip()
        self._clinic_address = clinic_address.strip()
        self._mask_rules = self._compile_rules()

    @classmethod
    def from_patient_and_profile(
        cls,
        patient: Patient,
        profile: ProfessionalProfile,
        patient_dni: str = "",
        clinic_name: str = "",
        clinic_address: str = "",
    ) -> "AnonymizationSession":
        return cls(
            patient_full_name=patient.full_name,
            patient_first_name=patient.first_name(),
            school_name=patient.school_name,
            professional_name=profile.full_name,
            patient_dni=patient_dni,
            clinic_name=clinic_name,
            clinic_address=clinic_address,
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
        if self._clinic_name:
            raw_pairs.append((self._clinic_name, CLINIC_TOKEN))
        if self._clinic_address:
            raw_pairs.append((self._clinic_address, ADDRESS_TOKEN))
        if self._professional_name:
            raw_pairs.append((self._professional_name, PROFESSIONAL_TOKEN))
            prof_parts = [
                p.strip()
                for p in re.split(r"[\s,]+", self._professional_name)
                if len(p.strip()) >= 3 and p.strip().lower() not in _HONORIFIC_WORDS
            ]
            for part in prof_parts:
                raw_pairs.append((part, PROFESSIONAL_TOKEN))
        if self._patient_dni:
            raw_pairs.append((self._patient_dni, DNI_TOKEN))
            digits_only = re.sub(r"\D+", "", self._patient_dni)
            if len(digits_only) >= 6:
                raw_pairs.append((digits_only, DNI_TOKEN))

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
        masked, _ = sanitize_unstructured_pii(masked)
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
        restored = restored.replace(PROFESSIONAL_TOKEN, self._professional_name or "la profesional")
        return restored
