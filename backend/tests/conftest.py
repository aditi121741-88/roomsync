from collections.abc import Generator
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID, uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.dependencies import get_jwt_verifier
from app.api.routes.health import get_optional_db_session
from app.core.config import Settings, get_settings
from app.core.security import SupabaseJWTVerifier
from app.db.base import Base, Profile, Property, PropertyAmenity, PropertyImage, UserPreference
from app.db.session import get_db_session
from app.main import create_app


@dataclass
class FakeJWK:
    key: Any


class FakeJWKClient:
    def __init__(self, public_key: Any) -> None:
        self._public_key = public_key

    def get_signing_key_from_jwt(self, _token: str) -> FakeJWK:
        return FakeJWK(key=self._public_key)


@pytest.fixture(scope="session")
def rsa_keypair():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    return private_key, private_key.public_key()


@pytest.fixture()
def test_settings() -> Settings:
    return Settings(
        app_env="test",
        app_name="RoomSync API Test",
        api_v1_prefix="/api/v1",
        cors_origins="http://localhost:3000",
        supabase_url="https://test-project.supabase.co",
        supabase_jwt_issuer="https://test-project.supabase.co/auth/v1",
        supabase_jwt_audience="authenticated",
        database_url="",
    )


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def client(
    db_session: Session,
    test_settings: Settings,
    rsa_keypair,
) -> Generator[TestClient, None, None]:
    _, public_key = rsa_keypair
    app = create_app(test_settings)

    def _override_settings() -> Settings:
        return test_settings

    def _override_db() -> Generator[Session, None, None]:
        yield db_session

    def _override_optional_db() -> Generator[Session | None, None, None]:
        yield db_session

    def _override_verifier() -> SupabaseJWTVerifier:
        return SupabaseJWTVerifier(
            settings=test_settings,
            jwk_client=FakeJWKClient(public_key),  # type: ignore[arg-type]
        )

    app.dependency_overrides[get_settings] = _override_settings
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_optional_db_session] = _override_optional_db
    app.dependency_overrides[get_jwt_verifier] = _override_verifier

    with TestClient(app) as test_client:
        yield test_client


def make_jwt_token(
    private_key: Any,
    *,
    sub: str,
    email: str = "user@example.com",
    issuer: str = "https://test-project.supabase.co/auth/v1",
    audience: str = "authenticated",
    expires_delta: timedelta = timedelta(minutes=15),
    role: str = "authenticated",
) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": sub,
        "email": email,
        "role": role,
        "iss": issuer,
        "aud": audience,
        "iat": int(now.timestamp()),
        "exp": int((now + expires_delta).timestamp()),
    }
    return jwt.encode(payload, private_key, algorithm="RS256", headers={"kid": "test-kid"})


def seed_profile(
    session: Session,
    *,
    profile_id: UUID | None = None,
    full_name: str = "Test User",
    account_status: str = "active",
    city: str = "Bengaluru",
    occupation: str = "Software Engineer",
) -> Profile:
    now = datetime.now(UTC)
    profile = Profile(
        id=profile_id or uuid4(),
        full_name=full_name,
        account_status=account_status,
        city=city,
        preferred_localities=["Indiranagar"],
        occupation=occupation,
        profile_visibility="public",
        created_at=now,
        updated_at=now,
    )
    session.add(profile)
    session.commit()
    return profile


def seed_property(
    session: Session,
    *,
    owner_id: UUID,
    title: str = "Sunlit Loft Studio",
    property_type: str = "studio",
    city: str = "Bengaluru",
    locality: str = "Indiranagar",
    per_person_rent: int | None = 25000,
    total_rent: int | None = 25000,
    furnishing: str | None = "fully_furnished",
    listing_status: str = "active",
    verification_status: str = "approved",
    amenities: list[str] | None = None,
    image_paths: list[str] | None = None,
    created_offset_seconds: int = 0,
) -> Property:
    now = datetime.now(UTC) + timedelta(seconds=created_offset_seconds)
    prop_id = uuid4()
    prop = Property(
        id=prop_id,
        owner_id=owner_id,
        title=title,
        description="Modern sunlit flat close to metro.",
        property_type=property_type,
        city=city,
        locality=locality,
        per_person_rent=per_person_rent,
        total_rent=total_rent,
        deposit_amount=50000,
        maintenance_amount=1500,
        furnishing=furnishing,
        occupancy_capacity=2,
        available_beds=1,
        listing_status=listing_status,
        verification_status=verification_status,
        metadata_={},
        created_at=now,
        updated_at=now,
    )
    session.add(prop)
    session.flush()

    for idx, path in enumerate(image_paths or ["demo/room.jpg"]):
        session.add(
            PropertyImage(
                id=uuid4(),
                property_id=prop_id,
                storage_path=path,
                is_primary=(idx == 0),
                display_order=idx,
                created_at=now,
            )
        )

    for amenity in amenities or ["High-speed WiFi", "Work desk"]:
        session.add(
            PropertyAmenity(
                id=uuid4(),
                property_id=prop_id,
                amenity=amenity,
                created_at=now,
            )
        )

    session.commit()
    return prop


def seed_user_preference(
    session: Session,
    *,
    user_id: UUID,
    min_budget: int | None = 12000,
    max_budget: int | None = 24000,
    cleanliness_level: int | None = 4,
    sleep_schedule: str | None = "early_bird",
    work_schedule: str | None = "hybrid",
    smoking_preference: str | None = "no_smoking",
    drinking_preference: str | None = "occasionally",
    pet_preference: str | None = "pet_friendly",
    guest_preference: str | None = "occasionally",
    is_flatmate_discoverable: bool = True,
    is_adult: bool = True,
    age_range: str | None = "22-25",
    updated_offset_seconds: int = 0,
) -> UserPreference:
    now = datetime.now(UTC) + timedelta(seconds=updated_offset_seconds)
    pref = UserPreference(
        user_id=user_id,
        min_budget=min_budget,
        max_budget=max_budget,
        cleanliness_level=cleanliness_level,
        sleep_schedule=sleep_schedule,
        work_schedule=work_schedule,
        smoking_preference=smoking_preference,
        drinking_preference=drinking_preference,
        pet_preference=pet_preference,
        guest_preference=guest_preference,
        non_negotiables=["quiet_after_11pm"],
        additional_preferences={"private_notes": "never expose publicly"},
        is_flatmate_discoverable=is_flatmate_discoverable,
        is_adult=is_adult,
        age_range=age_range,
        created_at=now,
        updated_at=now,
    )
    session.add(pref)
    session.commit()
    return pref
