import os
from dataclasses import dataclass
from functools import lru_cache
from dotenv import load_dotenv


def _normalize_supabase_url(raw_url: str) -> str:
    cleaned = raw_url.strip().rstrip("/")
    if cleaned.lower().endswith("/rest/v1"):
        return cleaned[:-8]
    return cleaned


def _parse_int(raw_value: str | None, default: int, minimum: int) -> int:
    if not raw_value:
        return default
    try:
        parsed = int(raw_value)
        return parsed if parsed >= minimum else default
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    supabase_anon_key: str
    supabase_service_key: str
    supabase_jwt_secret: str
    gemini_api_key: str
    gemini_model: str
    cors_origins: tuple[str, ...]
    ai_timeout_ms: int
    ai_max_retries: int
    supabase_timeout_seconds: int


@lru_cache
def get_settings() -> Settings:
    load_dotenv()
    load_dotenv(".env.local", override=True)

    raw_sb_url = os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
    raw_anon_key = os.getenv("SUPABASE_ANON_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
    raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000")
    cors_origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())

    timeout_seconds = _parse_int(os.getenv("AI_TIMEOUT_SECONDS"), default=90, minimum=10)
    return Settings(
        supabase_url=_normalize_supabase_url(raw_sb_url),
        supabase_anon_key=raw_anon_key.strip(),
        supabase_service_key=os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip(),
        supabase_jwt_secret=os.getenv("SUPABASE_JWT_SECRET", "").strip(),
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip(),
        cors_origins=cors_origins,
        ai_timeout_ms=timeout_seconds * 1000,
        ai_max_retries=_parse_int(os.getenv("AI_MAX_RETRIES"), default=2, minimum=0),
        supabase_timeout_seconds=_parse_int(os.getenv("SUPABASE_TIMEOUT_SECONDS"), default=15, minimum=3),
    )
