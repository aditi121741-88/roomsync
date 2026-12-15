from datetime import date, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    Text,
    Uuid,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


StringArrayType = ARRAY(Text).with_variant(JSON(), "sqlite")
JsonDictType = JSONB().with_variant(JSON(), "sqlite")


class Base(DeclarativeBase):
    """Declarative base mapped to the existing Supabase PostgreSQL schema."""


class Profile(Base):
    __tablename__ = "profiles"

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    account_status: Mapped[str] = mapped_column(Text, nullable=False, default="active")
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    city: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    full_name: Mapped[str] = mapped_column(Text, nullable=False, default="")
    institution: Mapped[str | None] = mapped_column(Text, nullable=True)
    occupation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    preferred_localities: Mapped[list[str]] = mapped_column(StringArrayType, nullable=False, default=list)
    profile_visibility: Mapped[str] = mapped_column(Text, nullable=False, default="public")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    properties: Mapped[list["Property"]] = relationship("Property", back_populates="owner")


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    owner_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False)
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
    occupancy_capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    available_beds: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    gender_preference: Mapped[str | None] = mapped_column(Text, nullable=True)
    food_availability: Mapped[str | None] = mapped_column(Text, nullable=True)
    available_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    listing_status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    verification_status: Mapped[str] = mapped_column(Text, nullable=False, default="not_started")
    metadata_: Mapped[dict[str, Any]] = mapped_column("metadata", JsonDictType, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    owner: Mapped[Profile] = relationship("Profile", back_populates="properties")
    images: Mapped[list["PropertyImage"]] = relationship(
        "PropertyImage",
        back_populates="property",
        order_by="desc(PropertyImage.is_primary), asc(PropertyImage.display_order)",
    )
    amenities: Mapped[list["PropertyAmenity"]] = relationship(
        "PropertyAmenity",
        back_populates="property",
        order_by="asc(PropertyAmenity.amenity)",
    )


class PropertyImage(Base):
    __tablename__ = "property_images"

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    property_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("properties.id"), nullable=False)
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    property: Mapped[Property] = relationship("Property", back_populates="images")


class PropertyAmenity(Base):
    __tablename__ = "property_amenities"

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    property_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("properties.id"), nullable=False)
    amenity: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    property: Mapped[Property] = relationship("Property", back_populates="amenities")
