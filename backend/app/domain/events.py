from dataclasses import dataclass, field
from datetime import UTC, datetime
from uuid import uuid4


@dataclass(frozen=True)
class DomainEvent:
    event_id: str = field(default_factory=lambda: str(uuid4()))
    occurred_at: datetime = field(default_factory=lambda: datetime.now(UTC))


@dataclass(frozen=True)
class ReportComputedEvent(DomainEvent):
    report_id: str = ""
    owner_id: str = ""
    age_at_evaluation: str = ""
    tests_count: int = 0


@dataclass(frozen=True)
class ReportGeneratedEvent(DomainEvent):
    report_id: str = ""
    owner_id: str = ""
    sections_count: int = 0


@dataclass(frozen=True)
class ReportSectionRegeneratedEvent(DomainEvent):
    report_id: str = ""
    owner_id: str = ""
    section_key: str = ""


@dataclass(frozen=True)
class ReportExportedEvent(DomainEvent):
    report_id: str = ""
    owner_id: str = ""
    filename: str = ""
