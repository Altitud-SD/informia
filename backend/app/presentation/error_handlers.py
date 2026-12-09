from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.domain.exceptions import AppError, ErrorCode
from app.infrastructure.logging import get_logger
from app.presentation.schemas.error_schemas import ErrorResponseSchema

_logger = get_logger("informia.http")


def _build_error_response(
    status_code: int,
    code: str,
    message: str,
    errors: list[dict] | None = None,
) -> JSONResponse:
    payload = ErrorResponseSchema(
        code=code,
        message=message,
        detail=message,
        errors=errors,
    )
    return JSONResponse(status_code=status_code, content=payload.model_dump(exclude_none=True))


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return _build_error_response(
            status_code=exc.http_status,
            code=exc.code.value,
            message=exc.message,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        sanitized_errors = [
            {
                "field": ".".join(str(part) for part in err.get("loc", ())),
                "message": str(err.get("msg", "Valor inválido")),
            }
            for err in exc.errors()
        ]
        return _build_error_response(
            status_code=422,
            code=ErrorCode.VALIDATION_ERROR.value,
            message="Los datos enviados en la solicitud no son válidos.",
            errors=sanitized_errors,
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(_request: Request, exc: HTTPException) -> JSONResponse:
        message = exc.detail if isinstance(exc.detail, str) else "Error en la solicitud."
        return _build_error_response(
            status_code=exc.status_code,
            code=f"HTTP_{exc.status_code}",
            message=message,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        _logger.error(
            "Unhandled backend exception",
            extra={
                "context": {
                    "path": request.url.path,
                    "method": request.method,
                    "error_type": type(exc).__name__,
                }
            },
        )
        return _build_error_response(
            status_code=500,
            code=ErrorCode.INTERNAL_SERVER_ERROR.value,
            message="Ocurrió un error interno inesperado.",
        )
