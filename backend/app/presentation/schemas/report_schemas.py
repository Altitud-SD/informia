from typing import Any, Literal
from pydantic import BaseModel, Field


class GenerateReportRequestSchema(BaseModel):
    mode: Literal["ai_assisted", "template_from_references"] = "ai_assisted"


class RegenerateSectionRequestSchema(BaseModel):
    section_key: str = Field(min_length=1, max_length=120)
    instruction: str = Field(default="", max_length=2000)


class ComputeReportResponseSchema(BaseModel):
    age_at_evaluation: str
    test_results: list[dict[str, Any]]


class GenerateReportResponseSchema(BaseModel):
    age_at_evaluation: str
    sections: list[dict[str, Any]]
    status: str


class RegenerateSectionResponseSchema(BaseModel):
    sections: list[dict[str, Any]]


class PreviewAnonymizedResponseSchema(BaseModel):
    age_at_evaluation: str
    reason_for_consultation: str
    attitude_during_eval: str
    clinical_hypotheses: str
    key_family_notes: str
    key_school_notes: str
    style_examples_count: int
    tests_count: int
    report_type: str = "tests"
    evaluation_period: str = ""
    target_period: str = ""
    current_situation: str = ""
    progress_and_work_done: str = ""
    next_stage_objectives: str = ""
    school_articulation: str = ""
    family_notifications: str = ""
    general_recommendations: str = ""
