from typing import Any
from pydantic import BaseModel, Field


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
