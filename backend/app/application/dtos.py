from dataclasses import dataclass
from io import BytesIO
from typing import Any


@dataclass(frozen=True)
class ComputeReportResult:
    age_at_evaluation: str
    test_results: list[dict[str, Any]]


@dataclass(frozen=True)
class GenerateReportResult:
    age_at_evaluation: str
    sections: list[dict[str, Any]]
    status: str


@dataclass(frozen=True)
class RegenerateSectionCommand:
    report_id: str
    section_key: str
    instruction: str


@dataclass(frozen=True)
class RegenerateSectionResult:
    sections: list[dict[str, Any]]


@dataclass(frozen=True)
class ExportReportDocxResult:
    stream: BytesIO
    filename: str


@dataclass(frozen=True)
class ExtractStyleExampleCommand:
    filename: str
    content_bytes: bytes


@dataclass(frozen=True)
class ExtractStyleExampleResult:
    filename: str
    extracted_text: str
    char_count: int
    truncated: bool


@dataclass(frozen=True)
class PreviewAnonymizedResult:
    age_at_evaluation: str
    reason_for_consultation: str
    attitude_during_eval: str
    clinical_hypotheses: str
    key_family_notes: str
    key_school_notes: str
    style_examples_count: int
    tests_count: int
