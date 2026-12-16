from datetime import date, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    Text,
    UniqueConstraint,
    Uuid,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


StringArrayType = ARRAY(Text).with_variant(JSON(), "sqlite")
JsonDictType = JSONB().with_variant(JSON(), "sqlite")


class Base(DeclarativeBase):
    """Declarative base mapped to the RoomSync PostgreSQL schema."""


class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (
        CheckConstraint(
            "account_status IN ('active', 'suspended', 'deactivated')",
            name="ck_profiles_account_status",
        ),
        CheckConstraint(
            "profile_visibility IN ('public', 'private', 'matches_only')",
            name="ck_profiles_profile_visibility",
        ),
        Index("ix_profiles_account_status", "account_status"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    account_status: Mapped[str] = mapped_column(
        Text, nullable=False, default="active", server_default=text("'active'")
    )
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    city: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    full_name: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    institution: Mapped[str | None] = mapped_column(Text, nullable=True)
    occupation: Mapped[str] = mapped_column(
        Text, nullable=False, default="", server_default=text("''")
    )
    preferred_localities: Mapped[list[str]] = mapped_column(
        StringArrayType, nullable=False, default=list
    )
    profile_visibility: Mapped[str] = mapped_column(
        Text, nullable=False, default="public", server_default=text("'public'")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    properties: Mapped[list["Property"]] = relationship(
        "Property", back_populates="owner", cascade="all, delete-orphan"
    )
    preferences: Mapped["UserPreference | None"] = relationship(
        "UserPreference",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )


class UserPreference(Base):
    __tablename__ = "user_preferences"
    __table_args__ = (
        CheckConstraint("min_budget IS NULL OR min_budget >= 0", name="ck_user_preferences_min_budget"),
        CheckConstraint("max_budget IS NULL OR max_budget >= 0", name="ck_user_preferences_max_budget"),
        CheckConstraint(
            "min_budget IS NULL OR max_budget IS NULL OR min_budget <= max_budget",
            name="ck_user_preferences_budget_order",
        ),
        CheckConstraint(
            "cleanliness_level IS NULL OR (cleanliness_level >= 1 AND cleanliness_level <= 5)",
            name="ck_user_preferences_cleanliness_level",
        ),
        CheckConstraint(
            "sleep_schedule IS NULL OR sleep_schedule IN ('early_bird', 'flexible', 'night_owl')",
            name="ck_user_preferences_sleep_schedule",
        ),
        CheckConstraint(
            "work_schedule IS NULL OR work_schedule IN ('remote', 'hybrid', 'on_site', 'student')",
            name="ck_user_preferences_work_schedule",
        ),
        CheckConstraint(
            "smoking_preference IS NULL OR smoking_preference IN ('no_smoking', 'outside_only', 'smoking_ok')",
            name="ck_user_preferences_smoking_preference",
        ),
        CheckConstraint(
            "drinking_preference IS NULL OR drinking_preference IN ('no_drinking', 'occasionally', 'socially')",
            name="ck_user_preferences_drinking_preference",
        ),
        CheckConstraint(
            "pet_preference IS NULL OR pet_preference IN ('no_pets', 'pet_friendly', 'has_pets')",
            name="ck_user_preferences_pet_preference",
        ),
        CheckConstraint(
            "guest_preference IS NULL OR guest_preference IN ('rarely', 'occasionally', 'weekends')",
            name="ck_user_preferences_guest_preference",
        ),
        CheckConstraint(
            "age_range IS NULL OR age_range IN ('18-21', '22-25', '26-30', '31-35', '36+')",
            name="ck_user_preferences_age_range",
        ),
        CheckConstraint(
            "NOT is_flatmate_discoverable OR is_adult",
            name="ck_user_preferences_discoverable_requires_adult",
        ),
        Index(
            "ix_user_preferences_discovery",
            "is_flatmate_discoverable",
            "is_adult",
            "work_schedule",
            "sleep_schedule",
            "max_budget",
        ),
        Index("ix_user_preferences_updated_at", "updated_at"),
    )

    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", name="user_preferences_user_id_fkey", ondelete="CASCADE"),
        primary_key=True,
    )
    min_budget: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_budget: Mapped[int | None] = mapped_column(Integer, nullable=True)
    accommodation_type: Mapped[str | None] = mapped_column(Text, nullable=True)
    furnishing_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    move_in_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    cleanliness_level: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sleep_schedule: Mapped[str | None] = mapped_column(Text, nullable=True)
    work_schedule: Mapped[str | None] = mapped_column(Text, nullable=True)
    smoking_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    drinking_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    pet_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    guest_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    food_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    social_habits: Mapped[str | None] = mapped_column(Text, nullable=True)
    non_negotiables: Mapped[Any] = mapped_column(
        JsonDictType, nullable=False, default=list
    )
    additional_preferences: Mapped[dict[str, Any]] = mapped_column(
        JsonDictType, nullable=False, default=dict
    )
    is_flatmate_discoverable: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    is_adult: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    age_range: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user: Mapped[Profile] = relationship("Profile", back_populates="preferences")


class Property(Base):
    __tablename__ = "properties"
    __table_args__ = (
        CheckConstraint(
            "property_type IN ('entire_flat', 'private_room', 'shared_room', 'pg', 'coliving', 'shared_apartment', 'studio', 'co_living')",
            name="ck_properties_property_type",
        ),
        CheckConstraint(
            "furnishing IS NULL OR furnishing IN ('fully_furnished', 'semi_furnished', 'unfurnished')",
            name="ck_properties_furnishing",
        ),
        CheckConstraint(
            "listing_status IN ('draft', 'active', 'paused', 'rented', 'archived', 'inactive')",
            name="ck_properties_listing_status",
        ),
        CheckConstraint(
            "verification_status IN ('not_started', 'pending_review', 'approved', 'verified', 'rejected')",
            name="ck_properties_verification_status",
        ),
        CheckConstraint("occupancy_capacity >= 1", name="ck_properties_occupancy_capacity"),
        CheckConstraint(
            "available_beds >= 0 AND available_beds <= occupancy_capacity",
            name="ck_properties_available_beds",
        ),
        CheckConstraint("total_rent IS NULL OR total_rent >= 0", name="ck_properties_total_rent"),
        CheckConstraint(
            "per_person_rent IS NULL OR per_person_rent >= 0",
            name="ck_properties_per_person_rent",
        ),
        CheckConstraint(
            "deposit_amount IS NULL OR deposit_amount >= 0",
            name="ck_properties_deposit_amount",
        ),
        CheckConstraint(
            "maintenance_amount IS NULL OR maintenance_amount >= 0",
            name="ck_properties_maintenance_amount",
        ),
        Index("ix_properties_owner_id", "owner_id"),
        Index("ix_properties_public_discovery", "listing_status", "verification_status", "created_at"),
        Index("ix_properties_city_locality", "city", "locality"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    owner_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("profiles.id", name="properties_owner_id_fkey", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    property_type: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(Text, nullable=False)
    locality: Mapped[str] = mapped_column(Text, nullable=False)
    approximate_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_rent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    per_person_rent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    deposit_amount: Mapped[int | None] = mapped_column(Integer, nullable=True)
    maintenance_amount: Mapped[int | None] = mapped_column(Integer, nullable=True)
    furnishing: Mapped[str | None] = mapped_column(Text, nullable=True)
    occupancy_capacity: Mapped[int] = mapped_column(
        Integer, nullable=False, default=1, server_default=text("1")
    )
    available_beds: Mapped[int] = mapped_column(
        Integer, nullable=False, default=1, server_default=text("1")
    )
    gender_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    food_availability: Mapped[str | None] = mapped_column(Text, nullable=True)
    available_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    listing_status: Mapped[str] = mapped_column(
        Text, nullable=False, default="draft", server_default=text("'draft'")
    )
    verification_status: Mapped[str] = mapped_column(
        Text, nullable=False, default="not_started", server_default=text("'not_started'")
    )
    metadata_: Mapped[dict[str, Any]] = mapped_column(
        "metadata", JsonDictType, nullable=False, default=dict
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    owner: Mapped[Profile] = relationship("Profile", back_populates="properties")
    images: Mapped[list["PropertyImage"]] = relationship(
        "PropertyImage",
        back_populates="property",
        cascade="all, delete-orphan",
        order_by="desc(PropertyImage.is_primary), asc(PropertyImage.display_order)",
    )
    amenities: Mapped[list["PropertyAmenity"]] = relationship(
        "PropertyAmenity",
        back_populates="property",
        cascade="all, delete-orphan",
        order_by="asc(PropertyAmenity.amenity)",
    )


class PropertyImage(Base):
    __tablename__ = "property_images"
    __table_args__ = (
        CheckConstraint("display_order >= 0", name="ck_property_images_display_order"),
        Index("ix_property_images_property_order", "property_id", "is_primary", "display_order"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    property_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("properties.id", name="property_images_property_id_fkey", ondelete="CASCADE"),
        nullable=False,
    )
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    is_primary: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    property: Mapped[Property] = relationship("Property", back_populates="images")


class PropertyAmenity(Base):
    __tablename__ = "property_amenities"
    __table_args__ = (
        UniqueConstraint("property_id", "amenity", name="uq_property_amenities_property_amenity"),
        Index("ix_property_amenities_amenity", "amenity"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    property_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("properties.id", name="property_amenities_property_id_fkey", ondelete="CASCADE"),
        nullable=False,
    )
    amenity: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    property: Mapped[Property] = relationship("Property", back_populates="amenities")
