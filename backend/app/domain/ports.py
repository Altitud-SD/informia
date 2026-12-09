from abc import ABC, abstractmethod
from io import BytesIO
from typing import Any

from app.domain.events import DomainEvent
from app.domain.models import (
    AuthenticatedUser,
    ComputationContext,
    GenerationContext,
    ReportAggregate,
    ReportSection,
    SectionRegenerationContext,
    TestResult,
    TestTemplate,
)


class TokenVerifierPort(ABC):
    @abstractmethod
    async def verify_bearer_header(self, authorization_header: str | None) -> AuthenticatedUser:
        raise NotImplementedError


class CatalogRepositoryPort(ABC):
    @abstractmethod
    def list_serialized_templates(self) -> list[dict[str, Any]]:
        raise NotImplementedError

    @abstractmethod
    def get_templates_map(self) -> dict[str, TestTemplate]:
        raise NotImplementedError


class ReportsRepositoryPort(ABC):
    @abstractmethod
    def load_computation_context(self, user: AuthenticatedUser, report_id: str) -> ComputationContext:
        raise NotImplementedError

    @abstractmethod
    def load_generation_context(self, user: AuthenticatedUser, report_id: str) -> GenerationContext:
        raise NotImplementedError

    @abstractmethod
    def load_section_regeneration_context(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
    ) -> SectionRegenerationContext:
        raise NotImplementedError

    @abstractmethod
    def load_export_aggregate(self, user: AuthenticatedUser, report_id: str) -> ReportAggregate:
        raise NotImplementedError

    @abstractmethod
    def save_computed_results(
        self,
        user: AuthenticatedUser,
        report_id: str,
        age_at_evaluation: str,
        test_results: list[TestResult],
    ) -> None:
        raise NotImplementedError

    @abstractmethod
    def save_generated_sections(
        self,
        user: AuthenticatedUser,
        report_id: str,
        sections: list[ReportSection],
        new_status: str,
    ) -> None:
        raise NotImplementedError

    @abstractmethod
    def update_single_section_content(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
        new_content: str,
    ) -> list[dict[str, Any]]:
        raise NotImplementedError

    @abstractmethod
    def download_signature(self, user: AuthenticatedUser, signature_path: str | None) -> bytes | None:
        raise NotImplementedError


class ReportGeneratorPort(ABC):
    @abstractmethod
    def generate_full_report(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_style_examples: list[str],
    ) -> list[ReportSection]:
        raise NotImplementedError

    @abstractmethod
    def regenerate_section(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_section_title: str,
        anonymized_current_content: str,
        anonymized_instruction: str,
    ) -> str:
        raise NotImplementedError


class DocumentExporterPort(ABC):
    @abstractmethod
    def export_docx(
        self,
        aggregate: ReportAggregate,
        templates_by_code: dict[str, TestTemplate],
        signature_bytes: bytes | None,
    ) -> BytesIO:
        raise NotImplementedError


class EventBusPort(ABC):
    @abstractmethod
    def publish(self, event: DomainEvent) -> None:
        raise NotImplementedError


class StyleDocumentExtractorPort(ABC):
    @abstractmethod
    def extract_text(self, filename: str, content_bytes: bytes) -> str:
        raise NotImplementedError
