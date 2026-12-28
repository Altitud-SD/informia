from urllib.parse import quote
from fastapi import APIRouter, Body, Depends
from fastapi.responses import StreamingResponse

from app.application.dtos import RegenerateSectionCommand
from app.application.use_cases import (
    ComputeReportUseCase,
    ExportReportDocxUseCase,
    GenerateReportUseCase,
    PreviewAnonymizedUseCase,
    RegenerateSectionUseCase,
)
from app.domain.models import AuthenticatedUser, GenerationMode
from app.presentation.dependencies import (
    get_compute_report_use_case,
    get_current_user,
    get_export_report_docx_use_case,
    get_generate_report_use_case,
    get_preview_anonymized_use_case,
    get_regenerate_section_use_case,
)
from app.presentation.schemas.report_schemas import (
    ComputeReportResponseSchema,
    GenerateReportRequestSchema,
    GenerateReportResponseSchema,
    PreviewAnonymizedResponseSchema,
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


@router.post("/{report_id}/preview-anonymized", response_model=PreviewAnonymizedResponseSchema)
def preview_anonymized_report(
    report_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: PreviewAnonymizedUseCase = Depends(get_preview_anonymized_use_case),
) -> PreviewAnonymizedResponseSchema:
    result = use_case.execute(user, report_id)
    return PreviewAnonymizedResponseSchema(
        age_at_evaluation=result.age_at_evaluation,
        reason_for_consultation=result.reason_for_consultation,
        attitude_during_eval=result.attitude_during_eval,
        clinical_hypotheses=result.clinical_hypotheses,
        key_family_notes=result.key_family_notes,
        key_school_notes=result.key_school_notes,
        style_examples_count=result.style_examples_count,
        tests_count=result.tests_count,
        report_type=result.report_type,
        evaluation_period=result.evaluation_period,
        target_period=result.target_period,
        current_situation=result.current_situation,
        progress_and_work_done=result.progress_and_work_done,
        next_stage_objectives=result.next_stage_objectives,
        school_articulation=result.school_articulation,
        family_notifications=result.family_notifications,
        general_recommendations=result.general_recommendations,
    )


@router.post("/{report_id}/generate", response_model=GenerateReportResponseSchema)
def generate_report(
    report_id: str,
    body: GenerateReportRequestSchema | None = Body(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    use_case: GenerateReportUseCase = Depends(get_generate_report_use_case),
) -> GenerateReportResponseSchema:
    raw_mode = body.mode if body else GenerationMode.AI_ASSISTED.value
    overrides = (
        body.anonymized_overrides.model_dump(exclude_none=True)
        if body and body.anonymized_overrides
        else None
    )
    result = use_case.execute(
        user,
        report_id,
        mode=GenerationMode(raw_mode),
        anonymized_overrides=overrides,
    )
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
