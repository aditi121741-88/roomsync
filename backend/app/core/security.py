from dataclasses import dataclass
from functools import lru_cache
from typing import Any
from uuid import UUID

import jwt
from jwt import InvalidTokenError, PyJWKClient, PyJWKClientError

from app.core.config import Settings
from app.core.exceptions import ServiceUnavailableError, UnauthorizedError

ASYMMETRIC_ALGORITHMS = ("ES256", "ES384", "ES512", "RS256", "RS384", "RS512", "EdDSA")


@dataclass(frozen=True)
class AuthenticatedClaims:
    user_id: UUID
    email: str | None
    role: str
    raw_claims: dict[str, Any]


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, timeout=5)


class SupabaseJWTVerifier:
    """Verifies Supabase Auth access tokens using JWKS or configured HS256 secret."""

    def __init__(self, settings: Settings, jwk_client: PyJWKClient | None = None) -> None:
        self._settings = settings
        self._jwk_client = jwk_client

    def verify_token(self, token: str) -> AuthenticatedClaims:
        if not token or not token.strip():
            raise UnauthorizedError("Missing bearer access token.", code="MISSING_TOKEN")

        issuer = self._settings.effective_supabase_issuer
        audience = self._settings.supabase_jwt_audience.strip() or "authenticated"
        if not issuer:
            raise ServiceUnavailableError(
                "Supabase JWT issuer is not configured on the backend.",
                code="AUTH_NOT_CONFIGURED",
            )

        try:
            header = jwt.get_unverified_header(token)
        except InvalidTokenError as exc:
            raise UnauthorizedError("Malformed authentication token.", code="INVALID_TOKEN") from exc

        algorithm = str(header.get("alg", "")).strip()
        if not algorithm or algorithm.lower() == "none":
            raise UnauthorizedError("Unsupported token signing algorithm.", code="INVALID_TOKEN")

        signing_key: Any
        allowed_algorithms: list[str]

        if algorithm in ASYMMETRIC_ALGORITHMS:
            jwks_url = self._settings.effective_jwks_url
            if not jwks_url and self._jwk_client is None:
                raise ServiceUnavailableError(
                    "Supabase JWKS endpoint is not configured on the backend.",
                    code="AUTH_NOT_CONFIGURED",
                )
            client = self._jwk_client or _get_jwk_client(jwks_url)
            try:
                signing_key = client.get_signing_key_from_jwt(token).key
            except (PyJWKClientError, InvalidTokenError) as exc:
                raise UnauthorizedError(
                    "Unable to verify token signing key.",
                    code="INVALID_TOKEN",
                ) from exc
            allowed_algorithms = [algorithm]
        elif algorithm == "HS256":
            secret = self._settings.supabase_jwt_secret.strip()
            if not secret or secret.startswith("<"):
                raise UnauthorizedError(
                    "HS256 token rejected because symmetric JWT verification is not configured.",
                    code="INVALID_TOKEN",
                )
            signing_key = secret
            allowed_algorithms = ["HS256"]
        else:
            raise UnauthorizedError("Unsupported token signing algorithm.", code="INVALID_TOKEN")

        try:
            payload = jwt.decode(
                token,
                signing_key,
                algorithms=allowed_algorithms,
                audience=audience,
                issuer=issuer,
                options={
                    "require": ["sub", "exp", "iss", "aud"],
                    "verify_signature": True,
                    "verify_exp": True,
                    "verify_iss": True,
                    "verify_aud": True,
                },
            )
        except jwt.ExpiredSignatureError as exc:
            raise UnauthorizedError("Authentication token has expired.", code="TOKEN_EXPIRED") from exc
        except jwt.InvalidIssuerError as exc:
            raise UnauthorizedError("Invalid authentication token issuer.", code="INVALID_TOKEN") from exc
        except jwt.InvalidAudienceError as exc:
            raise UnauthorizedError("Invalid authentication token audience.", code="INVALID_TOKEN") from exc
        except InvalidTokenError as exc:
            raise UnauthorizedError("Invalid authentication token.", code="INVALID_TOKEN") from exc

        raw_sub = payload.get("sub")
        if not isinstance(raw_sub, str) or not raw_sub.strip():
            raise UnauthorizedError("Token subject (sub) is missing.", code="INVALID_TOKEN")

        try:
            user_id = UUID(raw_sub)
        except ValueError as exc:
            raise UnauthorizedError("Token subject (sub) is not a valid UUID.", code="INVALID_TOKEN") from exc

        email = payload.get("email") if isinstance(payload.get("email"), str) else None
        role = payload.get("role") if isinstance(payload.get("role"), str) else "authenticated"

        return AuthenticatedClaims(
            user_id=user_id,
            email=email,
            role=role,
            raw_claims=payload,
        )
