from typing import Any
from pydantic import BaseModel


class CatalogResponseDTO(BaseModel):
    """Response schema for the built-in test template catalog."""

    templates: list[dict[str, Any]]
