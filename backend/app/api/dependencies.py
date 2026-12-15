from collections.abc import Callable
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import AuthenticatedClaims, SupabaseJWTVerifier
from app.db.session import get_db_session
from app.schemas.user import UserMeResponse
from app.services.user_service import get_authenticated_user_profile

bearer_scheme = HTTPBearer(auto_error=False)


def get_jwt_verifier(
    settings: Annotated[Settings, Depends(get_settings)],
) -> SupabaseJWTVerifier:
    return SupabaseJWTVerifier(settings=settings)


def get_current_claims(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    verifier: Annotated[SupabaseJWTVerifier, Depends(get_jwt_verifier)],
) -> AuthenticatedClaims:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError(
            "Missing or malformed Authorization Bearer header.",
            code="MISSING_TOKEN",
        )
    return verifier.verify_token(credentials.credentials)


def get_current_active_user(
    claims: Annotated[AuthenticatedClaims, Depends(get_current_claims)],
    session: Annotated[Session, Depends(get_db_session)],
) -> UserMeResponse:
    return get_authenticated_user_profile(session=session, claims=claims)


def require_roles(*allowed_roles: str) -> Callable[[UserMeResponse], UserMeResponse]:
    def _enforce_role(
        current_user: Annotated[UserMeResponse, Depends(get_current_active_user)],
    ) -> UserMeResponse:
        if not any(role in current_user.roles for role in allowed_roles):
            raise ForbiddenError(
                "You do not have the required role to perform this action.",
                code="INSUFFICIENT_ROLE",
            )
        return current_user

    return _enforce_role
