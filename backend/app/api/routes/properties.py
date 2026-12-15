from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import AppException
from app.db.session import get_db_session
from app.schemas.common import ErrorEnvelope
from app.schemas.property import (
    PropertyDetailResponse,
    PropertyFilterParams,
    PropertyListResponse,
    PropertySortOption,
)
from app.services.property_service import get_public_property_by_id, list_public_properties

router = APIRouter(prefix="/properties", tags=["Properties"])


def parse_property_filters(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
    city: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    locality: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
    property_type: Annotated[str | None, Query(min_length=1, max_length=60)] = None,
    category: Annotated[str | None, Query(min_length=1, max_length=60, include_in_schema=False)] = None,
    min_budget: Annotated[int | None, Query(ge=0)] = None,
    max_budget: Annotated[int | None, Query(ge=0)] = None,
    furnishing: Annotated[str | None, Query(min_length=1, max_length=60)] = None,
    q: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
    sort: PropertySortOption = "recommended",
) -> PropertyFilterParams:
    effective_type = property_type if property_type is not None else category
    try:
        return PropertyFilterParams(
            page=page,
            page_size=page_size,
            city=city,
            locality=locality,
            property_type=effective_type,
            min_budget=min_budget,
            max_budget=max_budget,
            furnishing=furnishing,
            q=q,
            sort=sort,
        )
    except ValidationError as exc:
        raise AppException(
            status_code=422,
            code="VALIDATION_ERROR",
            message="Invalid property filter parameters.",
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
    response_model=PropertyListResponse,
    summary="List publicly discoverable, approved, active properties",
    responses={
        422: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def list_properties(
    filters: Annotated[PropertyFilterParams, Depends(parse_property_filters)],
    session: Annotated[Session, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> PropertyListResponse:
    return list_public_properties(session=session, settings=settings, filters=filters)


@router.get(
    "/{property_id}",
    response_model=PropertyDetailResponse,
    summary="Get a single publicly discoverable property with images and amenities",
    responses={
        404: {"model": ErrorEnvelope},
        422: {"model": ErrorEnvelope},
        503: {"model": ErrorEnvelope},
    },
)
def read_property_detail(
    property_id: UUID,
    session: Annotated[Session, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> PropertyDetailResponse:
    return get_public_property_by_id(
        session=session,
        settings=settings,
        property_id=property_id,
    )
