from fastapi import Header, HTTPException, status
import jwt
from supabase import create_client

from app.core.config import get_settings
from app.models.domain import AuthenticatedUser


async def get_current_user(authorization: str | None = Header(default=None)) -> AuthenticatedUser:
    """Validate Supabase Bearer JWT locally or via Supabase Auth API."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Falta token de autenticación Bearer.",
        )

    token = authorization.split(" ", 1)[1].strip()
    settings = get_settings()

    if settings.supabase_jwt_secret:
        try:
            payload = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
            return AuthenticatedUser(
                user_id=str(payload["sub"]),
                email=str(payload.get("email", "")),
                access_token=token,
            )
        except jwt.PyJWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sesión inválida o expirada.",
            ) from exc

    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Configuración de Supabase incompleta en el backend.",
        )
    try:
        client = create_client(settings.supabase_url, settings.supabase_anon_key)
        res = client.auth.get_user(token)
        if not res or not res.user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no autenticado.")
        return AuthenticatedUser(
            user_id=str(res.user.id),
            email=str(res.user.email or ""),
            access_token=token,
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No se pudo validar la sesión con Supabase.",
        ) from exc
