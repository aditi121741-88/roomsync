import math
from uuid import UUID

from sqlalchemy import exists, func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.config import Settings
from app.core.exceptions import NotFoundError
from app.db.base import Profile, Property, PropertyAmenity, PropertyImage
from app.schemas.common import PaginationMeta
from app.schemas.property import (
    PropertyDetailResponse,
    PropertyFilterParams,
    PropertyImageItem,
    PropertyListResponse,
    PropertySummaryItem,
)

PUBLIC_LISTING_STATUSES = ("active",)
PUBLIC_VERIFICATION_STATUSES = ("approved", "verified")
PUBLIC_OWNER_STATUSES = ("active",)


def _build_public_image_url(supabase_url: str, storage_path: str) -> str | None:
    cleaned = storage_path.strip()
    if not cleaned:
        return None
    if cleaned.startswith(("http://", "https://", "/")):
        return cleaned
    base = supabase_url.strip().rstrip("/")
    if not base:
        return None
    return f"{base}/storage/v1/object/public/property-images/{cleaned.lstrip('/')}"


def _serialize_images(images: list[PropertyImage], supabase_url: str) -> list[PropertyImageItem]:
    ordered = sorted(images, key=lambda img: (not img.is_primary, img.display_order))
    return [
        PropertyImageItem(
            id=image.id,
            storage_path=image.storage_path,
            public_url=_build_public_image_url(supabase_url, image.storage_path),
            is_primary=image.is_primary,
            display_order=image.display_order,
        )
        for image in ordered
    ]


def _serialize_summary(prop: Property, supabase_url: str) -> PropertySummaryItem:
    owner_name = (
        prop.owner.full_name.strip()
        if prop.owner
        and prop.owner.profile_visibility != "private"
        and prop.owner.full_name
        and prop.owner.full_name.strip()
        else "Verified Host"
    )
    return PropertySummaryItem(
        id=prop.id,
        title=prop.title,
        description=prop.description,
        property_type=prop.property_type,
        city=prop.city,
        locality=prop.locality,
        approximate_address=prop.approximate_address,
        per_person_rent=prop.per_person_rent,
        total_rent=prop.total_rent,
        deposit_amount=prop.deposit_amount,
        maintenance_amount=prop.maintenance_amount,
        furnishing=prop.furnishing,
        occupancy_capacity=prop.occupancy_capacity,
        available_beds=prop.available_beds,
        gender_preference=prop.gender_preference,
        food_availability=prop.food_availability,
        available_from=prop.available_from,
        listing_status=prop.listing_status,
        verification_status=prop.verification_status,
        owner_display_name=owner_name,
        amenities=[item.amenity for item in prop.amenities],
        images=_serialize_images(prop.images, supabase_url),
        created_at=prop.created_at,
        updated_at=prop.updated_at,
    )


def _public_visibility_conditions() -> list:
    return [
        Property.listing_status.in_(PUBLIC_LISTING_STATUSES),
        Property.verification_status.in_(PUBLIC_VERIFICATION_STATUSES),
        Profile.account_status.in_(PUBLIC_OWNER_STATUSES),
    ]


def list_public_properties(
    session: Session,
    settings: Settings,
    filters: PropertyFilterParams,
) -> PropertyListResponse:
    conditions = _public_visibility_conditions()
    effective_rent = func.coalesce(Property.per_person_rent, Property.total_rent)

    if filters.city:
        conditions.append(func.lower(Property.city) == filters.city.strip().lower())
    if filters.locality:
        conditions.append(func.lower(Property.locality) == filters.locality.strip().lower())
    if filters.property_type:
        conditions.append(func.lower(Property.property_type) == filters.property_type.strip().lower())
    if filters.furnishing:
        conditions.append(func.lower(Property.furnishing) == filters.furnishing.strip().lower())
    if filters.min_budget is not None:
        conditions.append(effective_rent >= filters.min_budget)
    if filters.max_budget is not None:
        conditions.append(effective_rent <= filters.max_budget)
    if filters.q:
        pattern = f"%{filters.q.strip()}%"
        amenity_match = exists().where(
            PropertyAmenity.property_id == Property.id,
            PropertyAmenity.amenity.ilike(pattern),
        )
        conditions.append(
            or_(
                Property.title.ilike(pattern),
                Property.city.ilike(pattern),
                Property.locality.ilike(pattern),
                Property.description.ilike(pattern),
                amenity_match,
            )
        )

    count_stmt = (
        select(func.count(Property.id))
        .select_from(Property)
        .join(Profile, Property.owner_id == Profile.id)
        .where(*conditions)
    )
    total = int(session.execute(count_stmt).scalar_one() or 0)
    total_pages = math.ceil(total / filters.page_size) if total > 0 else 0

    if filters.sort == "rent_asc":
        order_clauses = (effective_rent.asc().nulls_last(), Property.id.asc())
    elif filters.sort == "rent_desc":
        order_clauses = (effective_rent.desc().nulls_last(), Property.id.asc())
    elif filters.sort == "newest":
        order_clauses = (Property.created_at.desc(), Property.id.asc())
    else:
        order_clauses = (Property.created_at.desc(), Property.id.asc())

    offset = (filters.page - 1) * filters.page_size
    data_stmt = (
        select(Property)
        .join(Profile, Property.owner_id == Profile.id)
        .options(
            joinedload(Property.owner),
            selectinload(Property.images),
            selectinload(Property.amenities),
        )
        .where(*conditions)
        .order_by(*order_clauses)
        .offset(offset)
        .limit(filters.page_size)
    )

    rows = list(session.execute(data_stmt).unique().scalars().all())
    items = [_serialize_summary(row, settings.supabase_url) for row in rows]

    return PropertyListResponse(
        items=items,
        pagination=PaginationMeta(
            page=filters.page,
            page_size=filters.page_size,
            total=total,
            total_pages=total_pages,
        ),
    )


def get_public_property_by_id(
    session: Session,
    settings: Settings,
    property_id: UUID,
) -> PropertyDetailResponse:
    stmt = (
        select(Property)
        .join(Profile, Property.owner_id == Profile.id)
        .options(
            joinedload(Property.owner),
            selectinload(Property.images),
            selectinload(Property.amenities),
        )
        .where(
            Property.id == property_id,
            *_public_visibility_conditions(),
        )
    )
    prop = session.execute(stmt).unique().scalar_one_or_none()
    if prop is None:
        raise NotFoundError(
            "Property listing not found or is not publicly available.",
            code="PROPERTY_NOT_FOUND",
        )

    summary = _serialize_summary(prop, settings.supabase_url)
    return PropertyDetailResponse(
        **summary.model_dump(),
        latitude=prop.latitude,
        longitude=prop.longitude,
    )
