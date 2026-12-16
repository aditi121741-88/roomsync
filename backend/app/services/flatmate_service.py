from datetime import UTC, datetime
import math
from uuid import UUID

from sqlalchemy import Text, cast, func, or_, select, text
from sqlalchemy.orm import Session, joinedload

from app.core.config import Settings
from app.core.exceptions import NotFoundError
from app.db.base import Profile, UserPreference
from app.schemas.common import PaginationMeta
from app.schemas.flatmate import (
    AgeRangeOption,
    CleanlinessCategory,
    DrinkingPreferenceOption,
    FlatmateDetailResponse,
    FlatmateFilterParams,
    FlatmateLifestyleSummary,
    FlatmateListResponse,
    FlatmateSummaryItem,
    GuestPreferenceOption,
    MyFlatmatePreferencesResponse,
    MyFlatmatePreferencesUpdate,
    SleepScheduleOption,
    WorkScheduleOption,
)

VALID_SLEEP_SCHEDULES = {"early_bird", "flexible", "night_owl"}
VALID_WORK_MODES = {"remote", "hybrid", "on_site", "student"}
VALID_GUEST_PREFERENCES = {"rarely", "occasionally", "weekends"}
VALID_AGE_RANGES = {"18-21", "22-25", "26-30", "31-35", "36+"}
VALID_DRINKING_PREFERENCES = {"no_drinking", "occasionally", "socially"}


def _sanitize_display_name(raw_name: str | None) -> str:
    cleaned = (raw_name or "").strip()
    if not cleaned or "@" in cleaned:
        return "RoomSync Member"
    return cleaned


def _derive_initials(display_name: str) -> str:
    parts = [part for part in display_name.split() if part]
    if not parts:
        return "RM"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return f"{parts[0][0]}{parts[-1][0]}".upper()


def _sanitize_avatar_url(supabase_url: str, raw_url: str | None) -> str | None:
    if not raw_url:
        return None
    cleaned = raw_url.strip()
    if not cleaned:
        return None
    lowered = cleaned.lower()
    if lowered.startswith(("javascript:", "data:", "vbscript:")):
        return None
    if lowered.startswith(("https://", "http://")):
        return cleaned
    if cleaned.startswith("/") or ".." in cleaned:
        return None
    base = supabase_url.strip().rstrip("/")
    if not base:
        return None
    return f"{base}/storage/v1/object/public/avatars/{cleaned.lstrip('/')}"


def _map_cleanliness(level: int | None) -> CleanlinessCategory | None:
    if level is None:
        return None
    if level <= 2:
        return "relaxed"
    if level == 3:
        return "balanced"
    return "structured"


def _map_smoking_allowed(smoking_pref: str | None) -> bool | None:
    if smoking_pref == "no_smoking":
        return False
    if smoking_pref in {"outside_only", "smoking_ok"}:
        return True
    return None


def _map_pets_friendly(pet_pref: str | None) -> bool | None:
    if pet_pref == "no_pets":
        return False
    if pet_pref in {"pet_friendly", "has_pets"}:
        return True
    return None


def _public_discovery_conditions() -> list:
    return [
        Profile.account_status == "active",
        Profile.profile_visibility == "public",
        UserPreference.is_flatmate_discoverable.is_(True),
        UserPreference.is_adult.is_(True),
    ]


def _serialize_flatmate_summary(
    profile: Profile,
    pref: UserPreference,
    supabase_url: str,
) -> FlatmateSummaryItem:
    display_name = _sanitize_display_name(profile.full_name)
    localities = [
        loc.strip()
        for loc in (profile.preferred_localities or [])
        if isinstance(loc, str) and loc.strip()
    ]
    sleep_schedule: SleepScheduleOption | None = (
        pref.sleep_schedule  # type: ignore[assignment]
        if pref.sleep_schedule in VALID_SLEEP_SCHEDULES
        else None
    )
    work_mode: WorkScheduleOption | None = (
        pref.work_schedule  # type: ignore[assignment]
        if pref.work_schedule in VALID_WORK_MODES
        else None
    )
    guests_frequency: GuestPreferenceOption | None = (
        pref.guest_preference  # type: ignore[assignment]
        if pref.guest_preference in VALID_GUEST_PREFERENCES
        else None
    )
    age_range: AgeRangeOption | None = (
        pref.age_range  # type: ignore[assignment]
        if pref.age_range in VALID_AGE_RANGES
        else None
    )

    return FlatmateSummaryItem(
        id=profile.id,
        display_name=display_name,
        initials=_derive_initials(display_name),
        avatar_url=_sanitize_avatar_url(supabase_url, profile.avatar_url),
        age_range=age_range,
        occupation=profile.occupation.strip() if profile.occupation and profile.occupation.strip() else None,
        preferred_city=profile.city.strip() if profile.city and profile.city.strip() else None,
        preferred_locality=localities[0] if localities else None,
        preferred_localities=localities,
        min_budget=pref.min_budget,
        max_budget=pref.max_budget,
        move_in_date=pref.move_in_date,
        move_in_window=pref.move_in_date.strftime("%B %Y") if pref.move_in_date else None,
        bio=profile.bio.strip() if profile.bio and profile.bio.strip() else None,
        lifestyle=FlatmateLifestyleSummary(
            sleep_schedule=sleep_schedule,
            cleanliness=_map_cleanliness(pref.cleanliness_level),
            work_mode=work_mode,
            smoking_allowed=_map_smoking_allowed(pref.smoking_preference),
            pets_friendly=_map_pets_friendly(pref.pet_preference),
            guests_frequency=guests_frequency,
        ),
        updated_at=pref.updated_at,
    )


def list_discoverable_flatmates(
    session: Session,
    settings: Settings,
    filters: FlatmateFilterParams,
) -> FlatmateListResponse:
    get_bind = getattr(session, "get_bind", None)
    bind = get_bind() if callable(get_bind) else None
    is_postgres = bind is not None and bind.dialect.name == "postgresql"
    conditions = _public_discovery_conditions()

    if filters.city:
        conditions.append(func.lower(Profile.city) == filters.city.strip().lower())

    if filters.locality:
        loc_lower = filters.locality.strip().lower()
        if is_postgres:
            conditions.append(
                text(
                    "EXISTS (SELECT 1 FROM unnest(public.profiles.preferred_localities) AS loc "
                    "WHERE lower(loc) = :locality_match)"
                ).bindparams(locality_match=loc_lower)
            )
        else:
            conditions.append(
                text(
                    "EXISTS (SELECT 1 FROM json_each(profiles.preferred_localities) AS loc "
                    "WHERE lower(loc.value) = :locality_match)"
                ).bindparams(locality_match=loc_lower)
            )

    if filters.work_mode:
        conditions.append(UserPreference.work_schedule == filters.work_mode)

    if filters.sleep_schedule:
        conditions.append(UserPreference.sleep_schedule == filters.sleep_schedule)

    if filters.cleanliness == "relaxed":
        conditions.append(UserPreference.cleanliness_level.in_([1, 2]))
    elif filters.cleanliness == "balanced":
        conditions.append(UserPreference.cleanliness_level == 3)
    elif filters.cleanliness == "structured":
        conditions.append(UserPreference.cleanliness_level.in_([4, 5]))

    if filters.min_budget is not None:
        conditions.append(UserPreference.max_budget.is_not(None))
        conditions.append(UserPreference.max_budget >= filters.min_budget)

    if filters.max_budget is not None:
        conditions.append(UserPreference.max_budget.is_not(None))
        conditions.append(UserPreference.max_budget <= filters.max_budget)

    if filters.smoking_allowed is True:
        conditions.append(UserPreference.smoking_preference.in_(["outside_only", "smoking_ok"]))
    elif filters.smoking_allowed is False:
        conditions.append(UserPreference.smoking_preference == "no_smoking")

    if filters.pets_friendly is True:
        conditions.append(UserPreference.pet_preference.in_(["pet_friendly", "has_pets"]))
    elif filters.pets_friendly is False:
        conditions.append(UserPreference.pet_preference == "no_pets")

    if filters.q:
        pattern = f"%{filters.q.strip()}%"
        localities_expr = (
            func.array_to_string(Profile.preferred_localities, " ")
            if is_postgres
            else cast(Profile.preferred_localities, Text)
        )
        conditions.append(
            or_(
                Profile.full_name.ilike(pattern),
                Profile.occupation.ilike(pattern),
                Profile.bio.ilike(pattern),
                Profile.city.ilike(pattern),
                localities_expr.ilike(pattern),
            )
        )

    count_stmt = (
        select(func.count(Profile.id))
        .select_from(Profile)
        .join(UserPreference, UserPreference.user_id == Profile.id)
        .where(*conditions)
    )
    total = int(session.execute(count_stmt).scalar_one() or 0)
    total_pages = math.ceil(total / filters.page_size) if total > 0 else 0

    if filters.sort == "budget_asc":
        order_clauses = (UserPreference.max_budget.asc().nulls_last(), Profile.id.asc())
    elif filters.sort == "budget_desc":
        order_clauses = (UserPreference.max_budget.desc().nulls_last(), Profile.id.asc())
    else:
        order_clauses = (UserPreference.updated_at.desc(), Profile.id.asc())

    offset = (filters.page - 1) * filters.page_size
    data_stmt = (
        select(Profile, UserPreference)
        .join(UserPreference, UserPreference.user_id == Profile.id)
        .where(*conditions)
        .order_by(*order_clauses)
        .offset(offset)
        .limit(filters.page_size)
    )

    rows = list(session.execute(data_stmt).all())
    items = [
        _serialize_flatmate_summary(profile, pref, settings.supabase_url)
        for profile, pref in rows
    ]

    return FlatmateListResponse(
        items=items,
        pagination=PaginationMeta(
            page=filters.page,
            page_size=filters.page_size,
            total=total,
            total_pages=total_pages,
        ),
    )


def get_discoverable_flatmate_by_id(
    session: Session,
    settings: Settings,
    flatmate_id: UUID,
) -> FlatmateDetailResponse:
    stmt = (
        select(Profile, UserPreference)
        .join(UserPreference, UserPreference.user_id == Profile.id)
        .where(
            Profile.id == flatmate_id,
            *_public_discovery_conditions(),
        )
    )
    row = session.execute(stmt).one_or_none()
    if row is None:
        raise NotFoundError(
            "Flatmate profile not found or is not opted into public adult discovery.",
            code="FLATMATE_NOT_FOUND",
        )

    profile, pref = row
    summary = _serialize_flatmate_summary(profile, pref, settings.supabase_url)
    drinking_pref: DrinkingPreferenceOption | None = (
        pref.drinking_preference  # type: ignore[assignment]
        if pref.drinking_preference in VALID_DRINKING_PREFERENCES
        else None
    )

    return FlatmateDetailResponse(
        **summary.model_dump(),
        accommodation_type=pref.accommodation_type,
        furnishing_preference=pref.furnishing_preference,
        food_preference=pref.food_preference,
        drinking_preference=drinking_pref,
    )


def get_my_flatmate_preferences(
    session: Session,
    user_id: UUID,
) -> MyFlatmatePreferencesResponse:
    pref = session.execute(
        select(UserPreference).where(UserPreference.user_id == user_id)
    ).scalar_one_or_none()
    if pref is None:
        profile = session.execute(
            select(Profile).options(joinedload(Profile.preferences)).where(Profile.id == user_id)
        ).scalar_one_or_none()
        updated_at = profile.updated_at if profile else datetime.now(UTC)
        return MyFlatmatePreferencesResponse(
            user_id=user_id,
            is_flatmate_discoverable=False,
            is_adult=False,
            updated_at=updated_at,
        )
    return MyFlatmatePreferencesResponse.model_validate(pref)


def upsert_my_flatmate_preferences(
    session: Session,
    user_id: UUID,
    payload: MyFlatmatePreferencesUpdate,
) -> MyFlatmatePreferencesResponse:
    now = datetime.now(UTC)
    pref = session.execute(
        select(UserPreference).where(UserPreference.user_id == user_id)
    ).scalar_one_or_none()

    if pref is None:
        pref = UserPreference(
            user_id=user_id,
            created_at=now,
            updated_at=now,
        )
        session.add(pref)

    pref.min_budget = payload.min_budget
    pref.max_budget = payload.max_budget
    pref.accommodation_type = payload.accommodation_type
    pref.furnishing_preference = payload.furnishing_preference
    pref.move_in_date = payload.move_in_date
    pref.cleanliness_level = payload.cleanliness_level
    pref.sleep_schedule = payload.sleep_schedule
    pref.work_schedule = payload.work_schedule
    pref.smoking_preference = payload.smoking_preference
    pref.drinking_preference = payload.drinking_preference
    pref.pet_preference = payload.pet_preference
    pref.guest_preference = payload.guest_preference
    pref.food_preference = payload.food_preference
    pref.social_habits = payload.social_habits
    pref.is_adult = payload.is_adult
    pref.is_flatmate_discoverable = payload.is_flatmate_discoverable
    pref.age_range = payload.age_range
    pref.updated_at = now

    session.commit()
    session.refresh(pref)
    return MyFlatmatePreferencesResponse.model_validate(pref)
