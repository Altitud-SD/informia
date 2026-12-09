from typing import Any
from pydantic import BaseModel


class CatalogResponseSchema(BaseModel):
    templates: list[dict[str, Any]]
