from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_active_user
from app.core.config import Settings, get_settings
from app.core.exceptions import AppException
from app.db.session import get_db_session
from app.schemas.common import ErrorEnvelope
from app.schemas.flatmate import (
    CleanlinessCategory,
    FlatmateDetailResponse,
    FlatmateFilterParams,
    FlatmateListResponse,
    FlatmateSortOption,
    MyFlatmatePreferencesResponse,
    MyFlatmatePreferencesUpdate,
    SleepScheduleOption,
    WorkScheduleOption,
)
from app.schemas.user import UserMeResponse
from app.services.flatmate_service import (
    get_discoverable_flatmate_by_id,
    get_my_flatmate_preferences,
    list_discoverable_flatmates,
    upsert_my_flatmate_preferences,
)

router = APIRouter(prefix="/flatmates", tags=["Flatmates"])


def parse_flatmate_filters(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    q: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
    city: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    locality: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
    work_mode: WorkScheduleOption | None = None,
    sleep_schedule: SleepScheduleOption | None = None,
    cleanliness: CleanlinessCategory | None = None,
    min_budget: Annotated[int | None, Query(ge=0)] = None,
    max_budget: Annotated[int | None, Query(ge=0)] = None,
    smoking_allowed: bool | None = None,
    pets_friendly: bool | None = None,
    sort: FlatmateSortOption = "newest",
) -> FlatmateFilterParams:
    try:
        return FlatmateFilterParams(
            page=page,
            page_size=page_size,
            q=q,
            city=city,
            locality=locality,
            work_mode=work_mode,
            sleep_schedule=sleep_schedule,
            cleanliness=cleanliness,
            min_budget=min_budget,
            max_budget=max_budget,
            smoking_allowed=smoking_allowed,
            pets_friendly=pets_friendly,
            sort=sort,
        )
    except ValidationError as exc:
        raise AppException(
            status_code=422,
            code="VALIDATION_ERROR",
            message="Invalid flatmate filter parameters.",
            details=[
                {
                    "loc": ["query", *err.get("loc", ())],
                    "msg": str(err.get("msg", "Invalid value")),
                    "type": str(err.get("type", "value_error")),
                }
                for err in exc.errors()
            ],
        ) from exc


@router.get(
    "",
    response_model=FlatmateListResponse,
    summary="List explicitly opted-in adult flatmate discovery profiles",
    responses={
        422: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def list_flatmates(
    filters: Annotated[FlatmateFilterParams, Depends(parse_flatmate_filters)],
    session: Annotated[Session, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> FlatmateListResponse:
    return list_discoverable_flatmates(session=session, settings=settings, filters=filters)


@router.get(
    "/me/preferences",
    response_model=MyFlatmatePreferencesResponse,
    summary="Get authenticated user's flatmate preferences and discovery opt-in status",
    responses={
        401: {"model": ErrorEnvelope},
        403: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def read_my_preferences(
    current_user: Annotated[UserMeResponse, Depends(get_current_active_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> MyFlatmatePreferencesResponse:
    return get_my_flatmate_preferences(session=session, user_id=current_user.id)


@router.put(
    "/me/preferences",
    response_model=MyFlatmatePreferencesResponse,
    summary="Create or update authenticated user's flatmate preferences and opt-in status",
    responses={
        401: {"model": ErrorEnvelope},
        403: {"model": ErrorEnvelope},
        422: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def update_my_preferences(
    payload: MyFlatmatePreferencesUpdate,
    current_user: Annotated[UserMeResponse, Depends(get_current_active_user)],
    session: Annotated[Session, Depends(get_db_session)],
) -> MyFlatmatePreferencesResponse:
    return upsert_my_flatmate_preferences(
        session=session,
        user_id=current_user.id,
        payload=payload,
    )


@router.get(
    "/{flatmate_id}",
    response_model=FlatmateDetailResponse,
    summary="Get a single opted-in adult flatmate discovery profile",
    responses={
        404: {"model": ErrorEnvelope},
        422: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def read_flatmate_detail(
    flatmate_id: UUID,
    session: Annotated[Session, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> FlatmateDetailResponse:
    return get_discoverable_flatmate_by_id(
        session=session,
        settings=settings,
        flatmate_id=flatmate_id,
    )
