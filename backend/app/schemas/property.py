from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.common import PaginationMeta

PropertySortOption = Literal["recommended", "newest", "rent_asc", "rent_desc"]


class PropertyFilterParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    locality: str | None = Field(default=None, min_length=1, max_length=120)
    property_type: str | None = Field(default=None, min_length=1, max_length=60)
    min_budget: int | None = Field(default=None, ge=0)
    max_budget: int | None = Field(default=None, ge=0)
    furnishing: str | None = Field(default=None, min_length=1, max_length=60)
    q: str | None = Field(default=None, min_length=1, max_length=120)
    sort: PropertySortOption = Field(default="recommended")

    @model_validator(mode="after")
    def validate_budget_range(self) -> "PropertyFilterParams":
        if (
            self.min_budget is not None
            and self.max_budget is not None
            and self.min_budget > self.max_budget
        ):
            raise ValueError("min_budget cannot be greater than max_budget.")
        return self


class PropertyImageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    storage_path: str
    public_url: str | None = None
    is_primary: bool
    display_order: int


class PropertySummaryItem(BaseModel):
    id: UUID
    title: str
    description: str | None = None
    property_type: str
    city: str
    locality: str
    approximate_address: str | None = None
    per_person_rent: int | None = None
    total_rent: int | None = None
    deposit_amount: int | None = None
    maintenance_amount: int | None = None
    furnishing: str | None = None
    occupancy_capacity: int
    available_beds: int
    gender_preference: str | None = None
    food_availability: str | None = None
    available_from: date | None = None
    listing_status: str
    verification_status: str
    owner_display_name: str
    amenities: list[str]
    images: list[PropertyImageItem]
    created_at: datetime
    updated_at: datetime


class PropertyDetailResponse(PropertySummaryItem):
    latitude: float | None = None
    longitude: float | None = None


class PropertyListResponse(BaseModel):
    items: list[PropertySummaryItem]
    pagination: PaginationMeta
