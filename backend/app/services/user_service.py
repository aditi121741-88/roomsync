from uuid import UUID

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import AuthenticatedClaims
from app.db.base import Profile
from app.schemas.user import UserMeResponse


def get_profile_by_id(session: Session, user_id: UUID) -> Profile | None:
    stmt = select(Profile).where(Profile.id == user_id)
    return session.execute(stmt).scalar_one_or_none()


def get_user_roles(session: Session, user_id: UUID) -> list[str]:
    bind = session.get_bind()
    if bind is None or bind.dialect.name != "postgresql":
        return ["seeker"]

    rows = session.execute(
        text("SELECT role FROM private.user_roles WHERE user_id = :user_id"),
        {"user_id": user_id},
    ).scalars().all()
    cleaned = [str(role) for role in rows if isinstance(role, str) and role.strip()]
    return cleaned or ["seeker"]


def resolve_primary_role(roles: list[str]) -> str:
    if "admin" in roles:
        return "admin"
    if "owner" in roles:
        return "owner"
    return roles[0] if roles else "seeker"


def get_authenticated_user_profile(
    session: Session,
    claims: AuthenticatedClaims,
) -> UserMeResponse:
    profile = get_profile_by_id(session, claims.user_id)
    if profile is None:
        raise UnauthorizedError(
            "User profile was not found for the verified account.",
            code="PROFILE_NOT_FOUND",
        )

    if profile.account_status != "active":
        raise ForbiddenError(
            "User account is not active.",
            code="ACCOUNT_INACTIVE",
        )

    roles = get_user_roles(session, profile.id)
    return UserMeResponse(
        id=profile.id,
        full_name=profile.full_name,
        email=claims.email,
        avatar_url=profile.avatar_url,
        bio=profile.bio,
        city=profile.city,
        preferred_localities=list(profile.preferred_localities or []),
        occupation=profile.occupation,
        institution=profile.institution,
        profile_visibility=profile.profile_visibility,
        account_status=profile.account_status,
        role=resolve_primary_role(roles),
        roles=roles,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )
