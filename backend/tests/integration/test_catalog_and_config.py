import asyncio
from datetime import UTC, datetime, timedelta
import json
from pathlib import Path
from types import SimpleNamespace
import jwt
import pytest

from app.domain.events import ReportComputedEvent
from app.domain.exceptions import (
    AuthenticationError,
    ConfigurationError,
    ErrorCode,
    ExternalDependencyError,
)
from app.infrastructure.auth.supabase_token_verifier import SupabaseTokenVerifier
from app.infrastructure.config import Settings, get_settings
from app.infrastructure.events.in_memory_bus import InMemoryEventBus
from app.infrastructure.logging import get_logger
from app.infrastructure.persistence.json_catalog_repository import JsonCatalogRepository
from app.infrastructure.persistence.supabase_client_factory import (
    create_anon_supabase_client,
    create_user_supabase_client,
)


def _settings(**overrides) -> Settings:
    base = {
        "supabase_url": "https://example.supabase.co",
        "supabase_anon_key": "anon-key",
        "supabase_service_key": "",
        "supabase_jwt_secret": "",
        "gemini_api_key": "",
        "gemini_model": "gemini-3.5-flash-lite",
        "cors_origins": ("http://localhost:3000",),
        "ai_timeout_ms": 90000,
        "ai_max_retries": 2,
        "supabase_timeout_seconds": 15,
    }
    base.update(overrides)
    return Settings(**base)


def test_settings_normalizes_supabase_url_and_parses_ints(monkeypatch: pytest.MonkeyPatch):
    get_settings.cache_clear()
    monkeypatch.setattr("app.infrastructure.config.load_dotenv", lambda *_a, **_k: False)
    monkeypatch.setenv("SUPABASE_URL", "https://abc.supabase.co/rest/v1/")
    monkeypatch.setenv("SUPABASE_ANON_KEY", " pub-key ")
    monkeypatch.setenv("CORS_ORIGINS", "http://a.com, https://b.com")
    monkeypatch.setenv("AI_TIMEOUT_SECONDS", "5")
    monkeypatch.setenv("AI_MAX_RETRIES", "not-an-int")
    monkeypatch.setenv("SUPABASE_TIMEOUT_SECONDS", "20")

    settings = get_settings()
    assert settings.supabase_url == "https://abc.supabase.co"
    assert settings.supabase_anon_key == "pub-key"
    assert settings.cors_origins == ("http://a.com", "https://b.com")
    assert settings.ai_timeout_ms == 90000
    assert settings.ai_max_retries == 2
    assert settings.supabase_timeout_seconds == 20
    get_settings.cache_clear()


def test_dependency_container_wiring_and_get_current_user(monkeypatch: pytest.MonkeyPatch):
    from app.domain.models import AuthenticatedUser
    from app.presentation.dependencies import (
        get_catalog_use_case,
        get_compute_report_use_case,
        get_container,
        get_current_user,
        get_export_report_docx_use_case,
        get_generate_report_use_case,
        get_regenerate_section_use_case,
    )

    get_container.cache_clear()
    container = get_container()
    assert get_catalog_use_case(container)
    assert get_compute_report_use_case(container)
    assert get_generate_report_use_case(container)
    assert get_regenerate_section_use_case(container)
    assert get_export_report_docx_use_case(container)

    expected = AuthenticatedUser("u1", "u@test.com", "tok")

    async def fake_verify(_header):
        return expected

    monkeypatch.setattr(container.token_verifier, "verify_bearer_header", fake_verify)
    assert asyncio.run(get_current_user("Bearer tok", container)) == expected
    get_container.cache_clear()


def test_json_catalog_repository_caches_and_raises_on_corrupt_file(tmp_path: Path):
    repo = JsonCatalogRepository()
    serialized = repo.list_serialized_templates()
    mapped = repo.get_templates_map()
    assert len(serialized) == 16
    assert "wisc_v" in mapped
    assert "ace_iii" in mapped

    broken = JsonCatalogRepository(catalog_path=tmp_path / "missing.json")
    with pytest.raises(ConfigurationError) as exc_info:
        broken.list_serialized_templates()
    assert exc_info.value.code == ErrorCode.CATALOG_LOAD_FAILED

    invalid_json = tmp_path / "bad.json"
    invalid_json.write_text("{not json", encoding="utf-8")
    with pytest.raises(ConfigurationError):
        JsonCatalogRepository(catalog_path=invalid_json).get_templates_map()


def test_in_memory_event_bus_and_structured_logger():
    bus = InMemoryEventBus()
    received = []
    bus.subscribe(ReportComputedEvent, lambda ev: received.append(ev))
    event = ReportComputedEvent(report_id="r1", owner_id="u1", age_at_evaluation="8 años", tests_count=1)
    bus.publish(event)
    assert received == [event]

    logger = get_logger("informia.test")
    logger.info("Test log", extra={"context": {"k": "v"}})


def test_supabase_client_factory_missing_config_raises():
    with pytest.raises(ConfigurationError) as exc_info:
        create_anon_supabase_client(_settings(supabase_url="", supabase_anon_key=""))
    assert exc_info.value.code == ErrorCode.AUTH_CONFIG_MISSING


def test_supabase_client_factory_creates_user_client(monkeypatch: pytest.MonkeyPatch):
    captured = {}

    class FakePostgrest:
        def auth(self, token: str):
            captured["auth_token"] = token

    class FakeClient:
        postgrest = FakePostgrest()

    def fake_create(url: str, key: str, options=None):
        captured["url"] = url
        captured["key"] = key
        captured["timeout"] = options.postgrest_client_timeout
        return FakeClient()

    monkeypatch.setattr("app.infrastructure.persistence.supabase_client_factory.create_client", fake_create)
    create_user_supabase_client(_settings(), "jwt-123")
    assert captured["url"] == "https://example.supabase.co"
    assert captured["auth_token"] == "jwt-123"
    assert captured["timeout"] == 15


def test_token_verifier_header_and_local_jwt_scenarios():
    secret = "super-secret-jwt-key-32-chars-minimum!!"
    verifier = SupabaseTokenVerifier(_settings(supabase_jwt_secret=secret))

    with pytest.raises(AuthenticationError) as exc_missing:
        asyncio.run(verifier.verify_bearer_header(None))
    assert exc_missing.value.code == ErrorCode.AUTH_MISSING_TOKEN

    with pytest.raises(AuthenticationError) as exc_fmt:
        asyncio.run(verifier.verify_bearer_header("Basic abc"))
    assert exc_fmt.value.code == ErrorCode.AUTH_INVALID_TOKEN_FORMAT

    valid_jwt = jwt.encode(
        {
            "sub": "user-123",
            "email": "user@test.com",
            "aud": "authenticated",
            "exp": datetime.now(UTC) + timedelta(minutes=10),
        },
        secret,
        algorithm="HS256",
    )
    user = asyncio.run(verifier.verify_bearer_header(f"Bearer {valid_jwt}"))
    assert user.user_id == "user-123"
    assert user.email == "user@test.com"

    expired_jwt = jwt.encode(
        {
            "sub": "user-123",
            "aud": "authenticated",
            "exp": datetime.now(UTC) - timedelta(minutes=1),
        },
        secret,
        algorithm="HS256",
    )
    with pytest.raises(AuthenticationError) as exc_exp:
        asyncio.run(verifier.verify_bearer_header(f"Bearer {expired_jwt}"))
    assert exc_exp.value.code == ErrorCode.AUTH_TOKEN_EXPIRED

    no_sub_jwt = jwt.encode(
        {"aud": "authenticated", "exp": datetime.now(UTC) + timedelta(minutes=5)},
        secret,
        algorithm="HS256",
    )
    with pytest.raises(AuthenticationError) as exc_nosub:
        asyncio.run(verifier.verify_bearer_header(f"Bearer {no_sub_jwt}"))
    assert exc_nosub.value.code == ErrorCode.AUTH_INVALID_TOKEN

    with pytest.raises(AuthenticationError) as exc_bad:
        asyncio.run(verifier.verify_bearer_header("Bearer malformed.jwt.token"))
    assert exc_bad.value.code == ErrorCode.AUTH_INVALID_TOKEN


def test_token_verifier_remote_supabase_auth(monkeypatch: pytest.MonkeyPatch):
    verifier_no_cfg = SupabaseTokenVerifier(_settings(supabase_url="", supabase_anon_key=""))
    with pytest.raises(ConfigurationError) as exc_cfg:
        asyncio.run(verifier_no_cfg.verify_bearer_header("Bearer some-token"))
    assert exc_cfg.value.code == ErrorCode.AUTH_CONFIG_MISSING

    verifier = SupabaseTokenVerifier(_settings())

    class FakeAuth:
        def __init__(self, result=None, error: Exception | None = None):
            self._result = result
            self._error = error

        def get_user(self, _token: str):
            if self._error:
                raise self._error
            return self._result

    monkeypatch.setattr(
        "app.infrastructure.auth.supabase_token_verifier.create_anon_supabase_client",
        lambda _s: SimpleNamespace(auth=FakeAuth(SimpleNamespace(user=SimpleNamespace(id="u1", email="a@b.com")))),
    )
    user = asyncio.run(verifier.verify_bearer_header("Bearer ok-token"))
    assert user.user_id == "u1"

    monkeypatch.setattr(
        "app.infrastructure.auth.supabase_token_verifier.create_anon_supabase_client",
        lambda _s: SimpleNamespace(auth=FakeAuth(SimpleNamespace(user=None))),
    )
    with pytest.raises(AuthenticationError) as exc_none:
        asyncio.run(verifier.verify_bearer_header("Bearer ok-token"))
    assert exc_none.value.code == ErrorCode.AUTH_INVALID_TOKEN

    monkeypatch.setattr(
        "app.infrastructure.auth.supabase_token_verifier.create_anon_supabase_client",
        lambda _s: SimpleNamespace(auth=FakeAuth(error=RuntimeError("JWT expired"))),
    )
    with pytest.raises(AuthenticationError) as exc_rem_exp:
        asyncio.run(verifier.verify_bearer_header("Bearer ok-token"))
    assert exc_rem_exp.value.code == ErrorCode.AUTH_TOKEN_EXPIRED

    monkeypatch.setattr(
        "app.infrastructure.auth.supabase_token_verifier.create_anon_supabase_client",
        lambda _s: SimpleNamespace(auth=FakeAuth(error=RuntimeError("Request timeout"))),
    )
    with pytest.raises(ExternalDependencyError) as exc_rem_to:
        asyncio.run(verifier.verify_bearer_header("Bearer ok-token"))
    assert exc_rem_to.value.code == ErrorCode.PERSISTENCE_ERROR

    monkeypatch.setattr(
        "app.infrastructure.auth.supabase_token_verifier.create_anon_supabase_client",
        lambda _s: SimpleNamespace(auth=FakeAuth(error=RuntimeError("Invalid JWT"))),
    )
    with pytest.raises(AuthenticationError) as exc_rem_inv:
        asyncio.run(verifier.verify_bearer_header("Bearer ok-token"))
    assert exc_rem_inv.value.code == ErrorCode.AUTH_INVALID_TOKEN
