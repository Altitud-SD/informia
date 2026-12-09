from fastapi import APIRouter, Depends, File, UploadFile

from app.application.dtos import ExtractStyleExampleCommand
from app.application.use_cases import ExtractStyleExampleUseCase
from app.domain.models import AuthenticatedUser
from app.presentation.dependencies import (
    get_current_user,
    get_extract_style_example_use_case,
)
from app.presentation.schemas.profile_schemas import ExtractStyleExampleResponseSchema

router = APIRouter(prefix="/api/py/profile", tags=["Perfil Profesional"])


@router.post(
    "/style-examples/extract",
    response_model=ExtractStyleExampleResponseSchema,
)
async def extract_style_example(
    file: UploadFile = File(...),
    _user: AuthenticatedUser = Depends(get_current_user),
    use_case: ExtractStyleExampleUseCase = Depends(get_extract_style_example_use_case),
) -> ExtractStyleExampleResponseSchema:
    content_bytes = await file.read()
    command = ExtractStyleExampleCommand(
        filename=file.filename or "",
        content_bytes=content_bytes,
    )
    result = use_case.execute(command)
    return ExtractStyleExampleResponseSchema(
        filename=result.filename,
        extracted_text=result.extracted_text,
        char_count=result.char_count,
        truncated=result.truncated,
    )
