from urllib.parse import quote
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.core.security import get_current_user
from app.dtos.report_dtos import (
    ComputeReportResponseDTO,
    GenerateReportResponseDTO,
    RegenerateSectionRequestDTO,
    RegenerateSectionResponseDTO,
)
from app.models.domain import AuthenticatedUser
from app.services.report_service import ReportService

router = APIRouter(prefix="/api/py/reports", tags=["Informes"])


@router.post("/{report_id}/compute", response_model=ComputeReportResponseDTO)
def compute_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> ComputeReportResponseDTO:
    age_str, updated_tests = ReportService(user).compute(report_id)
    return ComputeReportResponseDTO(age_at_evaluation=age_str, test_results=updated_tests)


@router.post("/{report_id}/generate", response_model=GenerateReportResponseDTO)
def generate_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> GenerateReportResponseDTO:
    age_str, sections = ReportService(user).generate(report_id)
    return GenerateReportResponseDTO(age_at_evaluation=age_str, sections=sections, status="review")


@router.post("/{report_id}/regenerate-section", response_model=RegenerateSectionResponseDTO)
def regenerate_section(
    report_id: str,
    body: RegenerateSectionRequestDTO,
    user: AuthenticatedUser = Depends(get_current_user),
) -> RegenerateSectionResponseDTO:
    sections = ReportService(user).regenerate_section(report_id, body.section_key, body.instruction)
    return RegenerateSectionResponseDTO(sections=sections)


@router.get("/{report_id}/export/docx")
def export_report_docx(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> StreamingResponse:
    docx_stream, filename = ReportService(user).export_docx(report_id)
    return StreamingResponse(
        docx_stream,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )
