from typing import Any
from pydantic import BaseModel


class ErrorResponseSchema(BaseModel):
    code: str
    message: str
    detail: str
    errors: list[dict[str, Any]] | None = None
