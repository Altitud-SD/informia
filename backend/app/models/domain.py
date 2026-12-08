from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class AuthenticatedUser:
    """Represents the authenticated Supabase user extracted from JWT."""

    user_id: str
    email: str
    access_token: str


@dataclass
class ReportBundle:
    """Aggregate domain entity containing everything needed to evaluate/export a report."""

    profile: dict[str, Any]
    patient: dict[str, Any]
    report: dict[str, Any]
    test_results: list[dict[str, Any]]
