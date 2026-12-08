from typing import Any
from pydantic import BaseModel, Field


class RegenerateSectionRequestDTO(BaseModel):
    section_key: str = Field(min_length=1)
    instruction: str = ""


class ComputeReportResponseDTO(BaseModel):
    age_at_evaluation: str
    test_results: list[dict[str, Any]]


class ReportSectionDTO(BaseModel):
    key: str = Field(description="Identificador único en snake_case de la sección")
    title: str = Field(description="Título clínico de la sección en español")
    content: str = Field(
        description="Redacción profesional en español (puede usar listas '- ' y **negritas**, sin inventar puntajes)"
    )
    linked_test_code: str | None = Field(
        default=None,
        description="Si la sección analiza un test puntual, su template_code exacto; si no, null",
    )


class GeneratedReportDTO(BaseModel):
    sections: list[ReportSectionDTO]


class RegeneratedSectionContentDTO(BaseModel):
    content: str = Field(description="Nuevo contenido redactado para la sección solicitada")


class GenerateReportResponseDTO(BaseModel):
    age_at_evaluation: str
    sections: list[dict[str, Any]]
    status: str


class RegenerateSectionResponseDTO(BaseModel):
    sections: list[dict[str, Any]]
