from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import SupabaseJWTVerifier
from tests.conftest import FakeJWKClient, make_jwt_token, seed_profile


def test_users_me_requires_authorization_header(client: TestClient) -> None:
    response = client.get("/api/v1/users/me")
    assert response.status_code == 401
    body = response.json()
    assert body["error"]["code"] == "MISSING_TOKEN"


def test_users_me_rejects_malformed_token(client: TestClient) -> None:
    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_TOKEN"


def test_users_me_rejects_expired_token(
    client: TestClient,
    db_session: Session,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    user = seed_profile(db_session)
    token = make_jwt_token(
        private_key,
        sub=str(user.id),
        expires_delta=timedelta(minutes=-5),
    )

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "TOKEN_EXPIRED"


def test_users_me_rejects_invalid_signature(
    client: TestClient,
    db_session: Session,
) -> None:
    other_private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    user = seed_profile(db_session)
    token = make_jwt_token(other_private_key, sub=str(user.id))

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_TOKEN"


def test_users_me_rejects_wrong_issuer_and_audience(
    client: TestClient,
    db_session: Session,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    user = seed_profile(db_session)

    bad_iss_token = make_jwt_token(
        private_key,
        sub=str(user.id),
        issuer="https://evil.example.com/auth/v1",
    )
    res_iss = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {bad_iss_token}"},
    )
    assert res_iss.status_code == 401

    bad_aud_token = make_jwt_token(
        private_key,
        sub=str(user.id),
        audience="anon",
    )
    res_aud = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {bad_aud_token}"},
    )
    assert res_aud.status_code == 401


def test_users_me_rejects_inactive_account(
    client: TestClient,
    db_session: Session,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    user = seed_profile(db_session, account_status="suspended")
    token = make_jwt_token(private_key, sub=str(user.id))

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "ACCOUNT_INACTIVE"


def test_users_me_returns_authenticated_user_profile(
    client: TestClient,
    db_session: Session,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    user = seed_profile(
        db_session,
        full_name="Aarav Mehta",
        city="Bengaluru",
        occupation="Product Designer",
    )
    token = make_jwt_token(
        private_key,
        sub=str(user.id),
        email="aarav@example.com",
    )

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == str(user.id)
    assert body["full_name"] == "Aarav Mehta"
    assert body["email"] == "aarav@example.com"
    assert body["city"] == "Bengaluru"
    assert body["account_status"] == "active"
    assert body["role"] == "seeker"


def test_users_me_returns_401_if_profile_missing(
    client: TestClient,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    token = make_jwt_token(private_key, sub=str(uuid4()))

    response = client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_verifier_supports_es256_supabase_signing_key() -> None:
    ec_private_key = ec.generate_private_key(ec.SECP256R1())
    ec_public_key = ec_private_key.public_key()
    user_id = uuid4()
    now = datetime.now(UTC)

    token = jwt.encode(
        {
            "sub": str(user_id),
            "email": "es256@example.com",
            "role": "authenticated",
            "iss": "https://test-project.supabase.co/auth/v1",
            "aud": "authenticated",
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        ec_private_key,
        algorithm="ES256",
        headers={"kid": "ec-test-kid"},
    )

    verifier = SupabaseJWTVerifier(
        settings=Settings(
            supabase_url="https://test-project.supabase.co",
            supabase_jwt_issuer="https://test-project.supabase.co/auth/v1",
            supabase_jwt_audience="authenticated",
        ),
        jwk_client=FakeJWKClient(ec_public_key),  # type: ignore[arg-type]
    )
    claims = verifier.verify_token(token)
    assert claims.user_id == user_id
    assert claims.email == "es256@example.com"
