from dataclasses import dataclass, field
from datetime import date
from enum import StrEnum
from typing import Any

from app.domain.exceptions import ErrorCode, ValidationDomainError


class ReportStatus(StrEnum):
    DRAFT = "draft"
    REVIEW = "review"
    FINAL = "final"


class DiagnosisMode(StrEnum):
    CONFIRMED = "confirmed"
    PRESUMPTIVE = "presumptive"
    INCONCLUSIVE = "inconclusive"
    DESCRIPTIVE_ONLY = "descriptive_only"


class Gender(StrEnum):
    MASCULINE = "M"
    FEMININE = "F"
    NEUTRAL = "X"


class GenerationMode(StrEnum):
    AI_ASSISTED = "ai_assisted"
    TEMPLATE_FROM_REFERENCES = "template_from_references"


class ReportType(StrEnum):
    TESTS = "tests"
    EVOLUTIVE = "evolutive"


def parse_style_examples(raw_value: Any) -> tuple[tuple[str, ...], tuple[str, ...]]:
    if isinstance(raw_value, dict):
        raw_tests = raw_value.get("tests") or []
        raw_evolutive = raw_value.get("evolutive") or []
        tests = tuple(str(ex) for ex in raw_tests if ex and str(ex).strip())[:3]
        evolutive = tuple(str(ex) for ex in raw_evolutive if ex and str(ex).strip())[:3]
        return tests, evolutive
    if isinstance(raw_value, (list, tuple)):
        tests = tuple(str(ex) for ex in raw_value if ex and str(ex).strip())[:3]
        return tests, ()
    return (), ()


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: str
    access_token: str


@dataclass(frozen=True)
class ChronologicalAge:
    years: int
    months: int

    @classmethod
    def from_dates(cls, birth_date: date, evaluation_date: date) -> "ChronologicalAge":
        if evaluation_date < birth_date:
            raise ValidationDomainError(
                ErrorCode.REPORT_EVALUATION_BEFORE_BIRTH,
                "La fecha de evaluación no puede ser anterior a la fecha de nacimiento del paciente.",
            )
        years = evaluation_date.year - birth_date.year
        months = evaluation_date.month - birth_date.month
        if evaluation_date.day < birth_date.day:
            months -= 1
        if months < 0:
            years -= 1
            months += 12
        return cls(years=years, months=months)

    def format_spanish(self) -> str:
        if self.years <= 0:
            return f"{self.months} {'mes' if self.months == 1 else 'meses'}"
        if self.months == 0:
            return f"{self.years} años"
        return f"{self.years} años y {self.months} {'mes' if self.months == 1 else 'meses'}"


@dataclass(frozen=True)
class ProfessionalProfile:
    full_name: str
    title: str
    license_info: str
    clinic_header: str
    contact_email: str
    phone: str
    signature_path: str | None
    style_examples: tuple[str, ...]
    evolutive_style_examples: tuple[str, ...] = ()

    def style_examples_for(self, report_type: ReportType) -> tuple[str, ...]:
        if report_type == ReportType.EVOLUTIVE:
            return self.evolutive_style_examples
        return self.style_examples

    def display_signature_lines(self) -> tuple[str, ...]:
        return tuple(
            line.strip()
            for line in (self.full_name, self.title, self.license_info)
            if line and line.strip()
        )

    def display_header_lines(self) -> tuple[str, ...]:
        phone_line = f"Tel: {self.phone.strip()}" if self.phone and self.phone.strip() else ""
        return tuple(
            line.strip()
            for line in (self.clinic_header, self.title, self.full_name, self.contact_email, phone_line)
            if line and line.strip()
        )

    def without_document_identity(self) -> "ProfessionalProfile":
        return ProfessionalProfile(
            full_name="",
            title="",
            license_info="",
            clinic_header="",
            contact_email="",
            phone="",
            signature_path=self.signature_path,
            style_examples=self.style_examples,
            evolutive_style_examples=self.evolutive_style_examples,
        )


@dataclass(frozen=True)
class Patient:
    id: str
    full_name: str
    birth_date: date
    gender: Gender
    school_name: str
    education_level: str

    def first_name(self) -> str:
        cleaned = self.full_name.strip()
        return cleaned.split()[0] if cleaned else ""


@dataclass(frozen=True)
class ClinicalPerception:
    hypotheses: str
    diagnosis_mode: DiagnosisMode
    diagnostic_impression: str
    diagnostic_codes: tuple[str, ...]
    needs_cud: bool
    needs_mai: bool
    needs_at: bool
    key_family_notes: str
    key_school_notes: str
    referrals: tuple[str, ...]
    clinic_name: str = ""
    clinic_address: str = ""
    patient_dni: str = ""
    report_type: ReportType = ReportType.TESTS
    evaluation_period: str = ""
    target_period: str = ""
    current_situation: str = ""
    progress_and_work_done: str = ""
    next_stage_objectives: str = ""
    school_articulation: str = ""
    family_notifications: str = ""
    general_recommendations: str = ""
    custom_header_html: str = ""

    def has_meaningful_content(self) -> bool:
        return bool(
            self.hypotheses.strip()
            or self.diagnostic_impression.strip()
            or self.diagnostic_codes
            or self.key_family_notes.strip()
            or self.key_school_notes.strip()
            or self.referrals
            or self.current_situation.strip()
            or self.progress_and_work_done.strip()
            or self.next_stage_objectives.strip()
            or self.school_articulation.strip()
            or self.family_notifications.strip()
            or self.general_recommendations.strip()
        )

    def to_payload(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "hypotheses": self.hypotheses,
            "diagnosis_mode": self.diagnosis_mode.value,
            "diagnostic_impression": self.diagnostic_impression,
            "diagnostic_codes": list(self.diagnostic_codes),
            "needs_cud": self.needs_cud,
            "needs_mai": self.needs_mai,
            "needs_at": self.needs_at,
            "key_family_notes": self.key_family_notes,
            "key_school_notes": self.key_school_notes,
            "referrals": list(self.referrals),
        }
        if self.report_type == ReportType.EVOLUTIVE:
            payload.update({
                "report_type": self.report_type.value,
                "evaluation_period": self.evaluation_period,
                "target_period": self.target_period,
                "current_situation": self.current_situation,
                "progress_and_work_done": self.progress_and_work_done,
                "next_stage_objectives": self.next_stage_objectives,
                "school_articulation": self.school_articulation,
                "family_notifications": self.family_notifications,
                "general_recommendations": self.general_recommendations,
            })
        return payload


@dataclass(frozen=True)
class ReportSection:
    key: str
    title: str
    content: str
    linked_test_code: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return {
            "key": self.key,
            "title": self.title,
            "content": self.content,
            "linked_test_code": self.linked_test_code,
        }


@dataclass(frozen=True)
class TestTemplateItem:
    key: str
    label: str
    is_total: bool = False
    default_cutoff: float | None = None
    max_score: float | None = None


@dataclass(frozen=True)
class TestTemplateGroup:
    id: str
    label: str
    score_kind: str
    items: tuple[TestTemplateItem, ...]


@dataclass(frozen=True)
class TestTemplate:
    code: str
    name: str
    short_name: str
    category: str
    ui_type: str
    has_chart: bool
    variants: tuple[str, ...]
    description: str
    groups: tuple[TestTemplateGroup, ...]


@dataclass(frozen=True)
class ComputedTestAnalysis:
    variant: str | None
    rows: list[dict[str, Any]]
    strengths: list[str]
    weaknesses: list[str]
    discrepancies: list[str]
    summary_lines: list[str]
    chart_series: list[dict[str, Any]]
    counts: dict[str, dict[str, int]] | None = None

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "variant": self.variant,
            "rows": self.rows,
            "strengths": self.strengths,
            "weaknesses": self.weaknesses,
            "discrepancies": self.discrepancies,
            "summary_lines": self.summary_lines,
            "chart_series": self.chart_series,
        }
        if self.counts is not None:
            payload["counts"] = self.counts
        return payload


@dataclass
class TestResult:
    id: str
    report_id: str
    template_code: str
    variant: str | None
    display_order: int
    raw_scores: dict[str, Any]
    computed_analysis: ComputedTestAnalysis | None
    behavioral_observation: str

    def apply_computed_analysis(self, analysis: ComputedTestAnalysis) -> None:
        self.computed_analysis = analysis

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "report_id": self.report_id,
            "template_code": self.template_code,
            "variant": self.variant,
            "display_order": self.display_order,
            "raw_scores": self.raw_scores,
            "computed_analysis": self.computed_analysis.to_dict() if self.computed_analysis else {},
            "behavioral_observation": self.behavioral_observation,
        }


@dataclass
class Report:
    id: str
    owner_id: str
    patient_id: str
    status: ReportStatus
    report_title: str
    evaluation_date: date
    age_at_evaluation: str
    education_snapshot: str
    referral_source: str
    reason_for_consultation: str
    attitude_during_eval: str
    clinical_perception: ClinicalPerception
    generated_sections: list[ReportSection] = field(default_factory=list)

    def update_age(self, age: ChronologicalAge) -> str:
        formatted = age.format_spanish()
        self.age_at_evaluation = formatted
        return formatted


@dataclass
class ReportAggregate:
    profile: ProfessionalProfile
    patient: Patient
    report: Report
    test_results: list[TestResult]

    def effective_education_level(self) -> str:
        return self.report.education_snapshot or self.patient.education_level

    def build_export_filename(self) -> str:
        safe_name = (self.patient.full_name or "Paciente").strip().replace(" ", "_")
        if self.report.clinical_perception.report_type == ReportType.EVOLUTIVE:
            return f"Informe_Evolutivo_{safe_name}.docx"
        return f"Informe_{safe_name}.docx"

    def display_clinic_header_lines(self) -> tuple[str, ...]:
        clinic_lines = tuple(
            line.strip()
            for line in (
                self.report.clinical_perception.clinic_name,
                self.report.clinical_perception.clinic_address,
            )
            if line and line.strip()
        )
        if clinic_lines:
            return clinic_lines
        return self.profile.display_header_lines()


@dataclass
class ComputationContext:
    report_id: str
    birth_date: date
    evaluation_date: date
    stored_age_at_evaluation: str
    test_results: list[TestResult]


@dataclass
class CaseSnapshot:
    report_id: str
    patient_full_name: str
    patient_first_name: str
    patient_gender: Gender
    school_name: str
    professional_full_name: str
    birth_date: date
    evaluation_date: date
    stored_age_at_evaluation: str
    education_level: str
    referral_source: str
    reason_for_consultation: str
    attitude_during_eval: str
    clinical_perception: ClinicalPerception
    test_results: list[TestResult]

    def validate_ready_for_generation(self) -> None:
        if self.clinical_perception.report_type == ReportType.EVOLUTIVE:
            has_evolutive_context = bool(
                self.reason_for_consultation.strip()
                or self.attitude_during_eval.strip()
                or self.clinical_perception.has_meaningful_content()
            )
            if not has_evolutive_context:
                raise ValidationDomainError(
                    ErrorCode.REPORT_INSUFFICIENT_DATA_FOR_GENERATION,
                    "Cargá la situación actual, los avances u objetivos antes de generar el informe evolutivo.",
                )
            return

        has_tests = len(self.test_results) > 0
        has_context = bool(
            self.reason_for_consultation.strip()
            or self.attitude_during_eval.strip()
            or self.clinical_perception.has_meaningful_content()
        )
        if not has_tests and not has_context:
            raise ValidationDomainError(
                ErrorCode.REPORT_INSUFFICIENT_DATA_FOR_GENERATION,
                "Cargá al menos un test o notas clínicas antes de generar el informe con IA.",
            )


@dataclass
class GenerationContext:
    case: CaseSnapshot
    style_examples: tuple[str, ...]


@dataclass
class SectionRegenerationContext:
    case: CaseSnapshot
    target_section: ReportSection
