from io import BytesIO
from typing import Any
import pytest

from app.application.dtos import RegenerateSectionCommand
from app.application.use_cases import (
    CatalogUseCase,
    ComputeReportUseCase,
    ExportReportDocxUseCase,
    GenerateReportUseCase,
    RegenerateSectionUseCase,
    ReportComputationCoordinator,
)
from app.domain.events import (
    DomainEvent,
    ReportComputedEvent,
    ReportExportedEvent,
    ReportGeneratedEvent,
    ReportSectionRegeneratedEvent,
)
from app.domain.exceptions import ErrorCode, ValidationDomainError
from app.domain.models import (
    AuthenticatedUser,
    CaseSnapshot,
    ClinicalPerception,
    ComputationContext,
    DiagnosisMode,
    GenerationContext,
    ReportAggregate,
    ReportSection,
    SectionRegenerationContext,
    TestResult,
    TestTemplate,
)
from app.domain.ports import (
    DocumentExporterPort,
    EventBusPort,
    ReportGeneratorPort,
    ReportsRepositoryPort,
)
from app.domain.services.scoring_engine import ScoringEngine
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository


class FakeEventBus(EventBusPort):
    def __init__(self) -> None:
        self.events: list[DomainEvent] = []

    def publish(self, event: DomainEvent) -> None:
        self.events.append(event)


class FakeAiGenerator(ReportGeneratorPort):
    def __init__(self) -> None:
        self.last_payload: dict[str, Any] = {}
        self.last_examples: list[str] = []
        self.last_instruction: str = ""

    def generate_full_report(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_style_examples: list[str],
    ) -> list[ReportSection]:
        self.last_payload = anonymized_case_payload
        self.last_examples = anonymized_style_examples
        return [
            ReportSection(
                key="motivo_consulta",
                title="Motivo de [PACIENTE]",
                content="[PACIENTE] concurre a [ESCUELA].",
                linked_test_code=None,
            ),
            ReportSection(
                key="wisc_v",
                title="WISC-V",
                content="Análisis de [PACIENTE].",
                linked_test_code="wisc_v",
            ),
        ]

    def regenerate_section(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_section_title: str,
        anonymized_current_content: str,
        anonymized_instruction: str,
    ) -> str:
        self.last_payload = anonymized_case_payload
        self.last_instruction = anonymized_instruction
        return "[PACIENTE] mejoró su organización en [ESCUELA]."


class FakeDocxExporter(DocumentExporterPort):
    def __init__(self) -> None:
        self.captured_signature: bytes | None = None

    def export_docx(
        self,
        aggregate: ReportAggregate,
        templates_by_code: dict[str, TestTemplate],
        signature_bytes: bytes | None,
    ) -> BytesIO:
        self.captured_signature = signature_bytes
        return BytesIO(b"PK-fake-docx")


class FakeReportsRepository(ReportsRepositoryPort):
    def __init__(self, aggregate: ReportAggregate) -> None:
        self.aggregate = aggregate
        self.saved_computations: list[tuple[str, str, int]] = []
        self.saved_sections: list[ReportSection] = []
        self.updated_single: tuple[str, str] | None = None

    def load_computation_context(self, user: AuthenticatedUser, report_id: str) -> ComputationContext:
        return ComputationContext(
            report_id=report_id,
            birth_date=self.aggregate.patient.birth_date,
            evaluation_date=self.aggregate.report.evaluation_date,
            stored_age_at_evaluation=self.aggregate.report.age_at_evaluation,
            test_results=self.aggregate.test_results,
        )

    def _case_snapshot(self) -> CaseSnapshot:
        return CaseSnapshot(
            report_id=self.aggregate.report.id,
            patient_full_name=self.aggregate.patient.full_name,
            patient_first_name=self.aggregate.patient.first_name(),
            patient_gender=self.aggregate.patient.gender,
            school_name=self.aggregate.patient.school_name,
            professional_full_name=self.aggregate.profile.full_name,
            birth_date=self.aggregate.patient.birth_date,
            evaluation_date=self.aggregate.report.evaluation_date,
            stored_age_at_evaluation=self.aggregate.report.age_at_evaluation,
            education_level=self.aggregate.effective_education_level(),
            referral_source=self.aggregate.report.referral_source,
            reason_for_consultation=self.aggregate.report.reason_for_consultation,
            attitude_during_eval=self.aggregate.report.attitude_during_eval,
            clinical_perception=self.aggregate.report.clinical_perception,
            test_results=self.aggregate.test_results,
        )

    def load_generation_context(self, user: AuthenticatedUser, report_id: str) -> GenerationContext:
        return GenerationContext(
            case=self._case_snapshot(),
            style_examples=self.aggregate.profile.style_examples,
        )

    def load_section_regeneration_context(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
    ) -> SectionRegenerationContext:
        return SectionRegenerationContext(
            case=self._case_snapshot(),
            target_section=self.aggregate.report.generated_sections[0],
        )

    def load_export_aggregate(self, user: AuthenticatedUser, report_id: str) -> ReportAggregate:
        return self.aggregate

    def save_computed_results(
        self,
        user: AuthenticatedUser,
        report_id: str,
        age_at_evaluation: str,
        test_results: list[TestResult],
    ) -> None:
        self.saved_computations.append((report_id, age_at_evaluation, len(test_results)))

    def save_generated_sections(
        self,
        user: AuthenticatedUser,
        report_id: str,
        sections: list[ReportSection],
        new_status: str,
    ) -> None:
        self.saved_sections = sections

    def update_single_section_content(
        self,
        user: AuthenticatedUser,
        report_id: str,
        section_key: str,
        new_content: str,
    ) -> list[dict[str, Any]]:
        self.updated_single = (section_key, new_content)
        return [{"key": section_key, "title": "Motivo de consulta", "content": new_content}]

    def download_signature(self, user: AuthenticatedUser, signature_path: str | None) -> bytes | None:
        return b"png-bytes" if signature_path else None


def test_catalog_use_case_returns_16_templates(real_catalog_repo: JsonCatalogRepository):
    templates = CatalogUseCase(real_catalog_repo).list_raw_templates()
    assert len(templates) == 16
    assert any(t["code"] == "ace_iii" for t in templates)


def test_compute_use_case_rejects_invalid_uuid(
    sample_user: AuthenticatedUser,
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
):
    repo = FakeReportsRepository(sample_aggregate)
    coordinator = ReportComputationCoordinator(repo, real_catalog_repo, ScoringEngine())
    use_case = ComputeReportUseCase(repo, coordinator, FakeEventBus())

    with pytest.raises(ValidationDomainError) as exc_info:
        use_case.execute(sample_user, "not-a-uuid")
    assert exc_info.value.code == ErrorCode.INVALID_REPORT_ID


def test_compute_use_case_skips_unknown_template_and_skips_save_when_unchanged(
    sample_user: AuthenticatedUser,
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
):
    sample_aggregate.report.age_at_evaluation = "10 años y 11 meses"
    sample_aggregate.test_results = [
        TestResult("t1", sample_aggregate.report.id, "non_existent", None, 0, {}, None, "")
    ]
    repo = FakeReportsRepository(sample_aggregate)
    coordinator = ReportComputationCoordinator(repo, real_catalog_repo, ScoringEngine())
    bus = FakeEventBus()

    res = ComputeReportUseCase(repo, coordinator, bus).execute(sample_user, sample_aggregate.report.id)
    assert res.age_at_evaluation == "10 años y 11 meses"
    assert res.test_results[0]["computed_analysis"] == {}

    sample_aggregate.test_results = []
    ComputeReportUseCase(repo, coordinator, bus).execute(sample_user, sample_aggregate.report.id)
    assert len(repo.saved_computations) == 1


def test_compute_generate_regenerate_and_export_use_cases(
    sample_user: AuthenticatedUser,
    sample_aggregate: ReportAggregate,
    real_catalog_repo: JsonCatalogRepository,
):
    repo = FakeReportsRepository(sample_aggregate)
    ai = FakeAiGenerator()
    exporter = FakeDocxExporter()
    bus = FakeEventBus()
    coordinator = ReportComputationCoordinator(repo, real_catalog_repo, ScoringEngine())

    comp = ComputeReportUseCase(repo, coordinator, bus).execute(sample_user, sample_aggregate.report.id)
    assert comp.age_at_evaluation == "10 años y 11 meses"
    assert isinstance(bus.events[-1], ReportComputedEvent)

    gen = GenerateReportUseCase(coordinator, repo, real_catalog_repo, ai, bus).execute(
        sample_user, sample_aggregate.report.id
    )
    assert gen.status == "review"
    assert "Rodrigo" in gen.sections[0]["content"]
    assert "Instituto Pellegrini" in gen.sections[0]["content"]
    assert "Rodrigo" not in str(ai.last_payload)
    assert isinstance(bus.events[-1], ReportGeneratedEvent)

    regen = RegenerateSectionUseCase(coordinator, repo, real_catalog_repo, ai, bus).execute(
        sample_user,
        RegenerateSectionCommand(
            report_id=sample_aggregate.report.id,
            section_key="motivo_consulta",
            instruction="Hacer más breve para Rodrigo",
        ),
    )
    assert "[PACIENTE]" in ai.last_instruction
    assert "Rodrigo mejoró su organización en Instituto Pellegrini." == regen.sections[0]["content"]
    assert isinstance(bus.events[-1], ReportSectionRegeneratedEvent)

    exported = ExportReportDocxUseCase(coordinator, repo, real_catalog_repo, exporter, bus).execute(
        sample_user, sample_aggregate.report.id
    )
    assert exported.filename == "Informe_Rodrigo_Alcaráz.docx"
    assert exporter.captured_signature == b"png-bytes"
    assert exported.stream.getvalue() == b"PK-fake-docx"
    assert isinstance(bus.events[-1], ReportExportedEvent)
