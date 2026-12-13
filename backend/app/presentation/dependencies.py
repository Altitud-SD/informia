from functools import lru_cache
from fastapi import Depends, Header

from app.application.use_cases import (
    CatalogUseCase,
    ComputeReportUseCase,
    ExportReportDocxUseCase,
    ExtractStyleExampleUseCase,
    GenerateReportUseCase,
    PreviewAnonymizedUseCase,
    RegenerateSectionUseCase,
    ReportComputationCoordinator,
)
from app.domain.models import AuthenticatedUser
from app.domain.services.scoring_engine import ScoringEngine
from app.infrastructure.ai.gemini_report_generator import GeminiReportGenerator
from app.infrastructure.auth.supabase_token_verifier import SupabaseTokenVerifier
from app.infrastructure.config import get_settings
from app.infrastructure.events.in_memory_bus import InMemoryEventBus
from app.infrastructure.export.docx_report_exporter import DocxReportExporter
from app.infrastructure.extractors.document_text_extractor import DocumentTextExtractor
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository
from app.infrastructure.persistence.supabase_reports_repository import SupabaseReportsRepository


class AppContainer:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.event_bus = InMemoryEventBus()
        self.token_verifier = SupabaseTokenVerifier(self.settings)
        self.catalog_repo = JsonCatalogRepository()
        self.reports_repo = SupabaseReportsRepository(self.settings)
        self.ai_generator = GeminiReportGenerator(self.settings)
        self.docx_exporter = DocxReportExporter()
        self.document_extractor = DocumentTextExtractor()
        self.scoring_engine = ScoringEngine()
        self.coordinator = ReportComputationCoordinator(
            reports_repo=self.reports_repo,
            catalog_repo=self.catalog_repo,
            scoring_engine=self.scoring_engine,
        )


@lru_cache
def get_container() -> AppContainer:
    return AppContainer()


async def get_current_user(
    authorization: str | None = Header(default=None),
    container: AppContainer = Depends(get_container),
) -> AuthenticatedUser:
    return await container.token_verifier.verify_bearer_header(authorization)


def get_catalog_use_case(
    container: AppContainer = Depends(get_container),
) -> CatalogUseCase:
    return CatalogUseCase(catalog_repo=container.catalog_repo)


def get_compute_report_use_case(
    container: AppContainer = Depends(get_container),
) -> ComputeReportUseCase:
    return ComputeReportUseCase(
        reports_repo=container.reports_repo,
        coordinator=container.coordinator,
        event_bus=container.event_bus,
    )


def get_generate_report_use_case(
    container: AppContainer = Depends(get_container),
) -> GenerateReportUseCase:
    return GenerateReportUseCase(
        coordinator=container.coordinator,
        reports_repo=container.reports_repo,
        catalog_repo=container.catalog_repo,
        ai_generator=container.ai_generator,
        event_bus=container.event_bus,
    )


def get_regenerate_section_use_case(
    container: AppContainer = Depends(get_container),
) -> RegenerateSectionUseCase:
    return RegenerateSectionUseCase(
        coordinator=container.coordinator,
        reports_repo=container.reports_repo,
        catalog_repo=container.catalog_repo,
        ai_generator=container.ai_generator,
        event_bus=container.event_bus,
    )


def get_export_report_docx_use_case(
    container: AppContainer = Depends(get_container),
) -> ExportReportDocxUseCase:
    return ExportReportDocxUseCase(
        coordinator=container.coordinator,
        reports_repo=container.reports_repo,
        catalog_repo=container.catalog_repo,
        exporter=container.docx_exporter,
        event_bus=container.event_bus,
    )


def get_preview_anonymized_use_case(
    container: AppContainer = Depends(get_container),
) -> PreviewAnonymizedUseCase:
    return PreviewAnonymizedUseCase(
        coordinator=container.coordinator,
        reports_repo=container.reports_repo,
        catalog_repo=container.catalog_repo,
    )


def get_extract_style_example_use_case(
    container: AppContainer = Depends(get_container),
) -> ExtractStyleExampleUseCase:
    return ExtractStyleExampleUseCase(extractor=container.document_extractor)
