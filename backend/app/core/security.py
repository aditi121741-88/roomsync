from dataclasses import dataclass
from functools import lru_cache
import logging
import threading
import time
from typing import Any
from uuid import UUID

from cryptography.hazmat.primitives.asymmetric import ec, ed448, ed25519, rsa
import httpx
import jwt
from jwt import InvalidTokenError, PyJWK, PyJWKClientError, PyJWKError, PyJWKSet

from app.core.config import Settings
from app.core.exceptions import ServiceUnavailableError, UnauthorizedError

logger = logging.getLogger(__name__)

ASYMMETRIC_ALGORITHMS = ("ES256", "ES384", "ES512", "RS256", "RS384", "RS512", "EdDSA")
EC_ALGORITHMS = {"ES256", "ES384", "ES512"}
RSA_ALGORITHMS = {"RS256", "RS384", "RS512"}
EDDSA_ALGORITHMS = {"EdDSA"}


@dataclass(frozen=True)
class AuthenticatedClaims:
    user_id: UUID
    email: str | None
    role: str
    raw_claims: dict[str, Any]


def _validate_public_key_matches_algorithm(public_key: Any, expected_alg: str) -> bool:
    if expected_alg in EC_ALGORITHMS:
        return isinstance(public_key, ec.EllipticCurvePublicKey)
    if expected_alg in RSA_ALGORITHMS:
        return isinstance(public_key, rsa.RSAPublicKey)
    if expected_alg in EDDSA_ALGORITHMS:
        return isinstance(public_key, (ed25519.Ed25519PublicKey, ed448.Ed448PublicKey))
    return False


class SupabaseJWKSProvider:
    """Thread-safe TTL-cached JWKS fetcher using httpx with kid selection and rotation refresh."""

    def __init__(
        self,
        jwks_url: str,
        *,
        cache_ttl_seconds: float = 300.0,
        refresh_cooldown_seconds: float = 15.0,
        timeout_seconds: float = 5.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.jwks_url = jwks_url
        self.cache_ttl_seconds = cache_ttl_seconds
        self.refresh_cooldown_seconds = refresh_cooldown_seconds
        self.timeout_seconds = timeout_seconds
        self._transport = transport
        self._lock = threading.RLock()
        self._cached_keys: dict[str, PyJWK] = {}
        self._cached_at: float | None = None
        self._last_refresh_attempt: float | None = None

    def _fetch_jwks_map(self) -> dict[str, PyJWK]:
        if not self.jwks_url.startswith(("http://", "https://")):
            raise ServiceUnavailableError(
                "Supabase JWKS endpoint URL is invalid on the backend.",
                code="AUTH_NOT_CONFIGURED",
            )

        try:
            with httpx.Client(
                timeout=self.timeout_seconds,
                follow_redirects=False,
                transport=self._transport,
                headers={
                    "Accept": "application/json",
                    "User-Agent": "RoomSync-FastAPI/1.0",
                },
            ) as client:
                response = client.get(self.jwks_url)
                response.raise_for_status()
                payload = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            logger.warning("Failed to fetch Supabase JWKS (%s): %s", self.jwks_url, type(exc).__name__)
            raise ServiceUnavailableError(
                "Unable to retrieve authentication signing keys.",
                code="AUTH_JWKS_UNAVAILABLE",
            ) from exc

        if not isinstance(payload, dict) or not isinstance(payload.get("keys"), list):
            logger.warning("Supabase JWKS response did not contain a valid 'keys' array.")
            raise ServiceUnavailableError(
                "Authentication signing key payload is invalid.",
                code="AUTH_JWKS_UNAVAILABLE",
            )

        try:
            jwk_set = PyJWKSet.from_dict(payload)
        except (PyJWKError, InvalidTokenError, KeyError, TypeError, ValueError) as exc:
            logger.warning("Unable to parse Supabase JWKS key set: %s", type(exc).__name__)
            raise ServiceUnavailableError(
                "Authentication signing key set could not be parsed.",
                code="AUTH_JWKS_UNAVAILABLE",
            ) from exc

        keys_by_kid: dict[str, PyJWK] = {}
        for jwk in jwk_set.keys:
            if not jwk.key_id:
                continue
            if jwk.public_key_use not in (None, "sig"):
                continue
            keys_by_kid[jwk.key_id] = jwk

        if not keys_by_kid:
            logger.warning("Supabase JWKS endpoint returned no usable signing keys.")
            raise ServiceUnavailableError(
                "No active authentication signing keys were available.",
                code="AUTH_JWKS_UNAVAILABLE",
            )

        return keys_by_kid

    def get_signing_key_for_kid(self, kid: str, *, expected_alg: str) -> Any:
        now = time.monotonic()
        with self._lock:
            cache_valid = (
                self._cached_at is not None
                and bool(self._cached_keys)
                and (now - self._cached_at) < self.cache_ttl_seconds
            )

            matched = self._cached_keys.get(kid) if cache_valid else None
            if matched is None:
                cooling_down = (
                    cache_valid
                    and self._last_refresh_attempt is not None
                    and (now - self._last_refresh_attempt) < self.refresh_cooldown_seconds
                )
                if not cache_valid or not cooling_down:
                    self._last_refresh_attempt = now
                    fresh_keys = self._fetch_jwks_map()
                    self._cached_keys = fresh_keys
                    self._cached_at = time.monotonic()
                    matched = self._cached_keys.get(kid)

        if matched is None:
            raise UnauthorizedError(
                "Unable to verify token signing key.",
                code="INVALID_TOKEN",
            )

        key_alg = getattr(matched, "algorithm_name", None)
        if isinstance(key_alg, str) and key_alg.strip() and key_alg.strip() != expected_alg:
            raise UnauthorizedError(
                "Token signing algorithm does not match signing key.",
                code="INVALID_TOKEN",
            )

        public_key = matched.key
        if not _validate_public_key_matches_algorithm(public_key, expected_alg):
            raise UnauthorizedError(
                "Signing key type does not match token algorithm.",
                code="INVALID_TOKEN",
            )

        return public_key

    def get_signing_key_from_jwt(self, token: str) -> PyJWK:
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")
        alg = str(header.get("alg", "")).strip()
        if not isinstance(kid, str) or not kid.strip():
            raise UnauthorizedError("Token header is missing key identifier (kid).", code="INVALID_TOKEN")
        clean_kid = kid.strip()
        self.get_signing_key_for_kid(clean_kid, expected_alg=alg)
        with self._lock:
            return self._cached_keys[clean_kid]


@lru_cache(maxsize=8)
def _get_jwks_provider(jwks_url: str) -> SupabaseJWKSProvider:
    return SupabaseJWKSProvider(jwks_url=jwks_url)


class SupabaseJWTVerifier:
    """Verifies Supabase Auth access tokens using JWKS (ES256/RS256/EdDSA) or explicit HS256."""

    def __init__(self, settings: Settings, jwk_client: Any | None = None) -> None:
        self._settings = settings
        self._jwk_client = jwk_client

    def _resolve_asymmetric_key(self, token: str, header: dict[str, Any], algorithm: str) -> Any:
        if self._jwk_client is not None:
            if isinstance(self._jwk_client, SupabaseJWKSProvider):
                kid = header.get("kid")
                if not isinstance(kid, str) or not kid.strip():
                    raise UnauthorizedError(
                        "Token header is missing key identifier (kid).",
                        code="INVALID_TOKEN",
                    )
                return self._jwk_client.get_signing_key_for_kid(
                    kid.strip(),
                    expected_alg=algorithm,
                )

            try:
                signing_key = self._jwk_client.get_signing_key_from_jwt(token).key
            except (PyJWKClientError, InvalidTokenError) as exc:
                raise UnauthorizedError(
                    "Unable to verify token signing key.",
                    code="INVALID_TOKEN",
                ) from exc
            if not _validate_public_key_matches_algorithm(signing_key, algorithm):
                raise UnauthorizedError(
                    "Signing key type does not match token algorithm.",
                    code="INVALID_TOKEN",
                )
            return signing_key

        jwks_url = self._settings.effective_jwks_url
        if not jwks_url:
            raise ServiceUnavailableError(
                "Supabase JWKS endpoint is not configured on the backend.",
                code="AUTH_NOT_CONFIGURED",
            )

        kid = header.get("kid")
        if not isinstance(kid, str) or not kid.strip():
            raise UnauthorizedError(
                "Token header is missing key identifier (kid).",
                code="INVALID_TOKEN",
            )

        provider = _get_jwks_provider(jwks_url)
        return provider.get_signing_key_for_kid(kid.strip(), expected_alg=algorithm)

    def verify_token(self, token: str) -> AuthenticatedClaims:
        if not token or not token.strip():
            raise UnauthorizedError("Missing bearer access token.", code="MISSING_TOKEN")

        issuer = self._settings.effective_supabase_issuer
        audience = self._settings._clean_setting_value(self._settings.supabase_jwt_audience) or "authenticated"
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
            signing_key = self._resolve_asymmetric_key(token, header, algorithm)
            allowed_algorithms = [algorithm]
        elif algorithm == "HS256":
            secret = self._settings._clean_setting_value(self._settings.supabase_jwt_secret)
            if not secret:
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
