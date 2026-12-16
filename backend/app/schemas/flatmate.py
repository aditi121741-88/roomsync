from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import PaginationMeta

FlatmateSortOption = Literal["newest", "budget_asc", "budget_desc"]
SleepScheduleOption = Literal["early_bird", "flexible", "night_owl"]
WorkScheduleOption = Literal["remote", "hybrid", "on_site", "student"]
CleanlinessCategory = Literal["structured", "balanced", "relaxed"]
SmokingPreferenceOption = Literal["no_smoking", "outside_only", "smoking_ok"]
DrinkingPreferenceOption = Literal["no_drinking", "occasionally", "socially"]
PetPreferenceOption = Literal["no_pets", "pet_friendly", "has_pets"]
GuestPreferenceOption = Literal["rarely", "occasionally", "weekends"]
AgeRangeOption = Literal["18-21", "22-25", "26-30", "31-35", "36+"]


class FlatmateFilterParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
    q: str | None = Field(default=None, min_length=1, max_length=120)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    locality: str | None = Field(default=None, min_length=1, max_length=120)
    work_mode: WorkScheduleOption | None = None
    sleep_schedule: SleepScheduleOption | None = None
    cleanliness: CleanlinessCategory | None = None
    min_budget: int | None = Field(default=None, ge=0)
    max_budget: int | None = Field(default=None, ge=0)
    smoking_allowed: bool | None = None
    pets_friendly: bool | None = None
    sort: FlatmateSortOption = "newest"

    @field_validator("q", "city", "locality", mode="before")
    @classmethod
    def strip_blank_strings(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = str(value).strip()
        return cleaned or None

    @model_validator(mode="after")
    def validate_budget_range(self) -> "FlatmateFilterParams":
        if (
            self.min_budget is not None
            and self.max_budget is not None
            and self.min_budget > self.max_budget
        ):
            raise ValueError("min_budget cannot be greater than max_budget.")
        return self


class FlatmateLifestyleSummary(BaseModel):
    sleep_schedule: SleepScheduleOption | None = None
    cleanliness: CleanlinessCategory | None = None
    work_mode: WorkScheduleOption | None = None
    smoking_allowed: bool | None = None
    pets_friendly: bool | None = None
    guests_frequency: GuestPreferenceOption | None = None


class FlatmateSummaryItem(BaseModel):
    id: UUID
    display_name: str
    initials: str
    avatar_url: str | None = None
    age_range: AgeRangeOption | None = None
    occupation: str | None = None
    preferred_city: str | None = None
    preferred_locality: str | None = None
    preferred_localities: list[str]
    min_budget: int | None = None
    max_budget: int | None = None
    move_in_date: date | None = None
    move_in_window: str | None = None
    bio: str | None = None
    lifestyle: FlatmateLifestyleSummary
    updated_at: datetime


class FlatmateDetailResponse(FlatmateSummaryItem):
    accommodation_type: str | None = None
    furnishing_preference: str | None = None
    food_preference: str | None = None
    drinking_preference: DrinkingPreferenceOption | None = None


class FlatmateListResponse(BaseModel):
    items: list[FlatmateSummaryItem]
    pagination: PaginationMeta


class MyFlatmatePreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    min_budget: int | None = None
    max_budget: int | None = None
    accommodation_type: str | None = None
    furnishing_preference: str | None = None
    move_in_date: date | None = None
    cleanliness_level: int | None = None
    sleep_schedule: SleepScheduleOption | None = None
    work_schedule: WorkScheduleOption | None = None
    smoking_preference: SmokingPreferenceOption | None = None
    drinking_preference: DrinkingPreferenceOption | None = None
    pet_preference: PetPreferenceOption | None = None
    guest_preference: GuestPreferenceOption | None = None
    food_preference: str | None = None
    social_habits: str | None = None
    is_flatmate_discoverable: bool
    is_adult: bool
    age_range: AgeRangeOption | None = None
    updated_at: datetime


class MyFlatmatePreferencesUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    min_budget: int | None = Field(default=None, ge=0)
    max_budget: int | None = Field(default=None, ge=0)
    accommodation_type: str | None = Field(default=None, max_length=60)
    furnishing_preference: str | None = Field(default=None, max_length=60)
    move_in_date: date | None = None
    cleanliness_level: int | None = Field(default=None, ge=1, le=5)
    sleep_schedule: SleepScheduleOption | None = None
    work_schedule: WorkScheduleOption | None = None
    smoking_preference: SmokingPreferenceOption | None = None
    drinking_preference: DrinkingPreferenceOption | None = None
    pet_preference: PetPreferenceOption | None = None
    guest_preference: GuestPreferenceOption | None = None
    food_preference: str | None = Field(default=None, max_length=60)
    social_habits: str | None = Field(default=None, max_length=120)
    is_flatmate_discoverable: bool = False
    is_adult: bool = False
    age_range: AgeRangeOption | None = None

    @model_validator(mode="after")
    def validate_constraints(self) -> "MyFlatmatePreferencesUpdate":
        if (
            self.min_budget is not None
            and self.max_budget is not None
            and self.min_budget > self.max_budget
        ):
            raise ValueError("min_budget cannot be greater than max_budget.")
        if self.is_flatmate_discoverable and not self.is_adult:
            raise ValueError(
                "Only confirmed adult profiles (is_adult=true) can opt into flatmate discovery."
            )
        return self
