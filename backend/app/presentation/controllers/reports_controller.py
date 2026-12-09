from urllib.parse import quote
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.application.dtos import RegenerateSectionCommand
from app.application.use_cases import (
    ComputeReportUseCase,
    ExportReportDocxUseCase,
    GenerateReportUseCase,
    RegenerateSectionUseCase,
)
from app.domain.models import AuthenticatedUser
from app.presentation.dependencies import (
    get_compute_report_use_case,
    get_current_user,
    get_export_report_docx_use_case,
    get_generate_report_use_case,
    get_regenerate_section_use_case,
)
from app.presentation.schemas.report_schemas import (
    ComputeReportResponseSchema,
    GenerateReportResponseSchema,
    RegenerateSectionRequestSchema,
    RegenerateSectionResponseSchema,
)

router = APIRouter(prefix="/api/py/reports", tags=["Informes"])


@router.post("/{report_id}/compute", response_model=ComputeReportResponseSchema)
def compute_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: ComputeReportUseCase = Depends(get_compute_report_use_case),
) -> ComputeReportResponseSchema:
    result = use_case.execute(user, report_id)
    return ComputeReportResponseSchema(
        age_at_evaluation=result.age_at_evaluation,
        test_results=result.test_results,
    )


@router.post("/{report_id}/generate", response_model=GenerateReportResponseSchema)
def generate_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: GenerateReportUseCase = Depends(get_generate_report_use_case),
) -> GenerateReportResponseSchema:
    result = use_case.execute(user, report_id)
    return GenerateReportResponseSchema(
        age_at_evaluation=result.age_at_evaluation,
        sections=result.sections,
        status=result.status,
    )


@router.post("/{report_id}/regenerate-section", response_model=RegenerateSectionResponseSchema)
def regenerate_section(
    report_id: str,
    body: RegenerateSectionRequestSchema,
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: RegenerateSectionUseCase = Depends(get_regenerate_section_use_case),
) -> RegenerateSectionResponseSchema:
    command = RegenerateSectionCommand(
        report_id=report_id,
        section_key=body.section_key,
        instruction=body.instruction,
    )
    result = use_case.execute(user, command)
    return RegenerateSectionResponseSchema(sections=result.sections)


@router.get("/{report_id}/export/docx")
def export_report_docx(
    report_id: str,
    include_signature_data: bool = True,
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: ExportReportDocxUseCase = Depends(get_export_report_docx_use_case),
) -> StreamingResponse:
    result = use_case.execute(
        user,
        report_id,
        include_signature_data=include_signature_data,
    )
    return StreamingResponse(
        result.stream,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(result.filename)}"},
    )
