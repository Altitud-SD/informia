from fastapi import APIRouter, Depends

from app.application.use_cases import CatalogUseCase
from app.presentation.dependencies import get_catalog_use_case
from app.presentation.schemas.catalog_schemas import CatalogResponseSchema

router = APIRouter(prefix="/api/py/catalog", tags=["Catálogo"])


@router.get("", response_model=CatalogResponseSchema)
def get_test_catalog(
    use_case: CatalogUseCase = Depends(get_catalog_use_case),
) -> CatalogResponseSchema:
    return CatalogResponseSchema(templates=use_case.list_raw_templates())
