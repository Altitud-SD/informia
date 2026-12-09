import os
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()
load_dotenv(".env.local", override=True)


class Settings:
    """Backend application settings loaded from environment variables."""

    def __init__(self) -> None:
        raw_sb_url = (os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")).strip().rstrip("/")
        if raw_sb_url.lower().endswith("/rest/v1"):
            raw_sb_url = raw_sb_url[:-8]
        self.supabase_url: str = raw_sb_url
        self.supabase_anon_key: str = os.getenv("SUPABASE_ANON_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
        self.supabase_service_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        self.supabase_jwt_secret: str = os.getenv("SUPABASE_JWT_SECRET", "")
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000")
        self.cors_origins: list[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
