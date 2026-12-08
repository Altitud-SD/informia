from fastapi import APIRouter

from app.dtos.catalog_dtos import CatalogResponseDTO
from app.repositories.catalog_repository import load_catalog

router = APIRouter(prefix="/api/py/catalog", tags=["Catálogo"])


@router.get("", response_model=CatalogResponseDTO)
def get_test_catalog() -> CatalogResponseDTO:
    """List all built-in standardized test templates."""
    return CatalogResponseDTO(templates=load_catalog())
