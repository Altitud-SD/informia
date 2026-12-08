from fastapi import HTTPException, status
from supabase import Client, create_client

from app.core.config import get_settings


def create_user_supabase_client(access_token: str) -> Client:
    """Create a Supabase client scoped to the authenticated user's JWT (RLS enforced)."""
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Falta configurar SUPABASE_URL o SUPABASE_ANON_KEY.",
        )
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    client.postgrest.auth(access_token)
    return client
