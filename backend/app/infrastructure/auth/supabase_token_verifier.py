import jwt

from app.domain.exceptions import (
    AuthenticationError,
    ConfigurationError,
    ErrorCode,
    ExternalDependencyError,
)
from app.domain.models import AuthenticatedUser
from app.domain.ports import TokenVerifierPort
from app.infrastructure.config import Settings
from app.infrastructure.logging import get_logger
from app.infrastructure.persistence.supabase_client_factory import create_anon_supabase_client


class SupabaseTokenVerifier(TokenVerifierPort):
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._logger = get_logger("informia.auth")

    async def verify_bearer_header(self, authorization_header: str | None) -> AuthenticatedUser:
        if not authorization_header:
            raise AuthenticationError(
                ErrorCode.AUTH_MISSING_TOKEN,
                "Tu sesión no es válida. Volvé a iniciar sesión.",
            )
        parts = authorization_header.strip().split(" ", 1)
        if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
            raise AuthenticationError(
                ErrorCode.AUTH_INVALID_TOKEN_FORMAT,
                "Tu sesión no es válida. Volvé a iniciar sesión.",
            )
        token = parts[1].strip()

        if self._settings.supabase_jwt_secret:
            return self._verify_locally(token)
        return self._verify_remotely(token)

    def _verify_locally(self, token: str) -> AuthenticatedUser:
        try:
            payload = jwt.decode(
                token,
                self._settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
        except jwt.ExpiredSignatureError as exc:
            raise AuthenticationError(
                ErrorCode.AUTH_TOKEN_EXPIRED,
                "Tu sesión expiró. Volvé a iniciar sesión.",
            ) from exc
        except jwt.PyJWTError as exc:
            raise AuthenticationError(
                ErrorCode.AUTH_INVALID_TOKEN,
                "Tu sesión no es válida. Volvé a iniciar sesión.",
            ) from exc

        user_id = str(payload.get("sub") or "").strip()
        if not user_id:
            raise AuthenticationError(
                ErrorCode.AUTH_INVALID_TOKEN,
                "Tu sesión no es válida. Volvé a iniciar sesión.",
            )
        return AuthenticatedUser(
            user_id=user_id,
            email=str(payload.get("email", "")),
            access_token=token,
        )

    def _verify_remotely(self, token: str) -> AuthenticatedUser:
        if not self._settings.supabase_url or not self._settings.supabase_anon_key:
            raise ConfigurationError(
                ErrorCode.AUTH_CONFIG_MISSING,
                "No pudimos verificar tu cuenta en este momento.",
            )
        try:
            client = create_anon_supabase_client(self._settings)
            response = client.auth.get_user(token)
        except Exception as exc:
            self._logger.warning(
                "Supabase token verification failed",
                extra={"context": {"error_type": type(exc).__name__}},
            )
            message = str(exc).lower()
            if "expired" in message:
                raise AuthenticationError(
                    ErrorCode.AUTH_TOKEN_EXPIRED,
                    "Tu sesión expiró. Volvé a iniciar sesión.",
                ) from exc
            if "timeout" in message or "connect" in message:
                raise ExternalDependencyError(
                    ErrorCode.PERSISTENCE_ERROR,
                    "No pudimos verificar tu sesión en este momento. Intentá nuevamente.",
                    http_status=503,
                ) from exc
            raise AuthenticationError(
                ErrorCode.AUTH_INVALID_TOKEN,
                "Tu sesión no es válida. Volvé a iniciar sesión.",
            ) from exc

        if not response or not response.user:
            raise AuthenticationError(
                ErrorCode.AUTH_INVALID_TOKEN,
                "Usuario no autenticado.",
            )
        return AuthenticatedUser(
            user_id=str(response.user.id),
            email=str(response.user.email or ""),
            access_token=token,
        )
