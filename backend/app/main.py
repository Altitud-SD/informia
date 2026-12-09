from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.infrastructure.config import get_settings
from app.presentation.controllers.catalog_controller import router as catalog_router
from app.presentation.controllers.profile_controller import router as profile_router
from app.presentation.controllers.reports_controller import router as reports_router
from app.presentation.error_handlers import register_exception_handlers


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(title="Informia API", version="0.2.0")

    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    @application.get("/", tags=["Salud"])
    def root() -> dict[str, str]:
        return {"service": "informia-api", "status": "ok"}

    @application.get("/api/py/health", tags=["Salud"])
    def healthcheck() -> dict[str, str]:
        return {"status": "ok"}

    application.include_router(catalog_router)
    application.include_router(profile_router)
    application.include_router(reports_router)
    return application


app = create_app()
