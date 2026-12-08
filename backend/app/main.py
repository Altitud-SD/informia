from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.controllers.catalog_controller import router as catalog_router
from app.controllers.reports_controller import router as reports_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = get_settings()
    app = FastAPI(title="Informia API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/py/health", tags=["Salud"])
    def healthcheck() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(catalog_router)
    app.include_router(reports_router)
    return app


app = create_app()
