from supabase import Client, ClientOptions, create_client

from app.domain.exceptions import ConfigurationError, ErrorCode
from app.infrastructure.config import Settings


def _build_client_options(settings: Settings, access_token: str | None = None) -> ClientOptions:
    headers = {"Authorization": f"Bearer {access_token}"} if access_token else {}
    return ClientOptions(
        headers=headers,
        postgrest_client_timeout=settings.supabase_timeout_seconds,
        storage_client_timeout=settings.supabase_timeout_seconds,
        postgrest_client_retry=True,
    )


def create_anon_supabase_client(settings: Settings, access_token: str | None = None) -> Client:
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise ConfigurationError(
            ErrorCode.AUTH_CONFIG_MISSING,
            "Falta configurar SUPABASE_URL o SUPABASE_ANON_KEY.",
        )
    return create_client(
        settings.supabase_url,
        settings.supabase_anon_key,
        options=_build_client_options(settings, access_token),
    )


def create_user_supabase_client(settings: Settings, access_token: str) -> Client:
    client = create_anon_supabase_client(settings, access_token=access_token)
    client.postgrest.auth(access_token)
    return client
