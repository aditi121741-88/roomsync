import base64
from collections.abc import Generator
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from cryptography.hazmat.primitives.asymmetric import ec, rsa
import httpx
import jwt
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import get_jwt_verifier
from app.core.config import Settings, get_settings
from app.core.security import SupabaseJWKSProvider, SupabaseJWTVerifier
from app.db.session import get_db_session
from app.main import create_app
from tests.conftest import make_jwt_token, seed_profile


def _b64url_uint(value: int, length: int = 32) -> str:
    return base64.urlsafe_b64encode(value.to_bytes(length, "big")).rstrip(b"=").decode("ascii")


def _ec_public_key_to_jwk(public_key: ec.EllipticCurvePublicKey, *, kid: str) -> dict[str, object]:
    numbers = public_key.public_numbers()
    return {
        "alg": "ES256",
        "crv": "P-256",
        "ext": True,
        "key_ops": ["verify"],
        "kid": kid,
        "kty": "EC",
        "use": "sig",
        "x": _b64url_uint(numbers.x, 32),
        "y": _b64url_uint(numbers.y, 32),
    }


def _make_es256_token(
    private_key: ec.EllipticCurvePrivateKey,
    *,
    sub: str,
    kid: str | None = "ebafc63d-df87-4c9f-948e-e511eb06001a",
    email: str = "es256@example.com",
    issuer: str = "https://test-project.supabase.co/auth/v1",
    audience: str = "authenticated",
    expires_delta: timedelta = timedelta(minutes=15),
) -> str:
    now = datetime.now(UTC)
    headers = {"kid": kid} if kid is not None else None
    return jwt.encode(
        {
            "sub": sub,
            "email": email,
            "role": "authenticated",
            "iss": issuer,
            "aud": audience,
            "iat": int(now.timestamp()),
            "exp": int((now + expires_delta).timestamp()),
        },
        private_key,
        algorithm="ES256",
        headers=headers,
    )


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


def test_users_me_end_to_end_with_supabase_es256_jwks_kid_selection(
    db_session: Session,
    test_settings: Settings,
) -> None:
    ec_key_1 = ec.generate_private_key(ec.SECP256R1())
    ec_key_2 = ec.generate_private_key(ec.SECP256R1())
    kid_1 = "ebafc63d-df87-4c9f-948e-e511eb06001a"
    kid_2 = "rotated-ec-kid-2"
    fetch_count = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal fetch_count
        fetch_count += 1
        assert str(request.url) == "https://test-project.supabase.co/auth/v1/.well-known/jwks.json"
        keys = [_ec_public_key_to_jwk(ec_key_1.public_key(), kid=kid_1)]
        if fetch_count >= 2:
            keys.append(_ec_public_key_to_jwk(ec_key_2.public_key(), kid=kid_2))
        return httpx.Response(200, json={"keys": keys})

    provider = SupabaseJWKSProvider(
        "https://test-project.supabase.co/auth/v1/.well-known/jwks.json",
        refresh_cooldown_seconds=0.0,
        transport=httpx.MockTransport(handler),
    )

    user = seed_profile(
        db_session,
        full_name="Diya Nair",
        city="Bengaluru",
        occupation="Backend Engineer",
    )

    app = create_app(test_settings)

    def _override_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_jwt_verifier] = lambda: SupabaseJWTVerifier(
        settings=test_settings,
        jwk_client=provider,
    )

    with TestClient(app) as es256_client:
        # 1. Valid ES256 token with matching kid succeeds
        valid_token = _make_es256_token(ec_key_1, sub=str(user.id), kid=kid_1)
        ok_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {valid_token}"},
        )
        assert ok_res.status_code == 200
        assert ok_res.json()["id"] == str(user.id)
        assert ok_res.json()["email"] == "es256@example.com"
        assert fetch_count == 1

        # 2. Second request uses cached JWKS without re-fetching
        cached_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {valid_token}"},
        )
        assert cached_res.status_code == 200
        assert fetch_count == 1

        # 3. Key rotation: new kid triggers JWKS refresh and succeeds
        rotated_token = _make_es256_token(ec_key_2, sub=str(user.id), kid=kid_2)
        rotated_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {rotated_token}"},
        )
        assert rotated_res.status_code == 200
        assert fetch_count == 2

        # 4. Expired ES256 token returns 401 TOKEN_EXPIRED
        expired_token = _make_es256_token(
            ec_key_1,
            sub=str(user.id),
            kid=kid_1,
            expires_delta=timedelta(minutes=-2),
        )
        exp_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert exp_res.status_code == 401
        assert exp_res.json()["error"]["code"] == "TOKEN_EXPIRED"

        # 5. Wrong EC private key with valid kid returns 401 INVALID_TOKEN
        rogue_ec_key = ec.generate_private_key(ec.SECP256R1())
        bad_sig_token = _make_es256_token(rogue_ec_key, sub=str(user.id), kid=kid_1)
        bad_sig_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {bad_sig_token}"},
        )
        assert bad_sig_res.status_code == 401
        assert bad_sig_res.json()["error"]["code"] == "INVALID_TOKEN"

        # 6. Unknown kid returns 401 INVALID_TOKEN
        unknown_kid_token = _make_es256_token(ec_key_1, sub=str(user.id), kid="unknown-kid")
        unknown_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {unknown_kid_token}"},
        )
        assert unknown_res.status_code == 401
        assert unknown_res.json()["error"]["code"] == "INVALID_TOKEN"

        # 7. Missing kid returns 401 INVALID_TOKEN
        no_kid_token = _make_es256_token(ec_key_1, sub=str(user.id), kid=None)
        no_kid_res = es256_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {no_kid_token}"},
        )
        assert no_kid_res.status_code == 401
        assert no_kid_res.json()["error"]["code"] == "INVALID_TOKEN"

        # 8. Wrong issuer / audience rejected
        wrong_iss = _make_es256_token(
            ec_key_1,
            sub=str(user.id),
            kid=kid_1,
            issuer="https://other-project.supabase.co/auth/v1",
        )
        assert (
            es256_client.get(
                "/api/v1/users/me",
                headers={"Authorization": f"Bearer {wrong_iss}"},
            ).status_code
            == 401
        )
        wrong_aud = _make_es256_token(
            ec_key_1,
            sub=str(user.id),
            kid=kid_1,
            audience="service_role",
        )
        assert (
            es256_client.get(
                "/api/v1/users/me",
                headers={"Authorization": f"Bearer {wrong_aud}"},
            ).status_code
            == 401
        )


def test_jwks_provider_returns_503_when_jwks_endpoint_unreachable(
    db_session: Session,
    test_settings: Settings,
) -> None:
    ec_key = ec.generate_private_key(ec.SECP256R1())
    user = seed_profile(db_session)

    def failing_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(502, json={"error": "upstream gateway error"})

    provider = SupabaseJWKSProvider(
        "https://test-project.supabase.co/auth/v1/.well-known/jwks.json",
        transport=httpx.MockTransport(failing_handler),
    )
    def _override_db() -> Generator[Session, None, None]:
        yield db_session

    app = create_app(test_settings)
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_db_session] = _override_db
    app.dependency_overrides[get_jwt_verifier] = lambda: SupabaseJWTVerifier(
        settings=test_settings,
        jwk_client=provider,
    )

    token = _make_es256_token(ec_key, sub=str(user.id), kid="some-kid")
    with TestClient(app) as test_client:
        res = test_client.get(
            "/api/v1/users/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "AUTH_JWKS_UNAVAILABLE"


def test_jwks_rejects_algorithm_mismatch_and_unconfigured_hs256(
    test_settings: Settings,
) -> None:
    ec_key = ec.generate_private_key(ec.SECP256R1())
    kid = "ec-kid-only"
    provider = SupabaseJWKSProvider(
        "https://test-project.supabase.co/auth/v1/.well-known/jwks.json",
        transport=httpx.MockTransport(
            lambda _req: httpx.Response(
                200,
                json={"keys": [_ec_public_key_to_jwk(ec_key.public_key(), kid=kid)]},
            )
        ),
    )
    verifier = SupabaseJWTVerifier(settings=test_settings, jwk_client=provider)

    # HS256 rejected when SUPABASE_JWT_SECRET is unset
    hs_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "iss": test_settings.effective_supabase_issuer,
            "aud": "authenticated",
            "exp": int((datetime.now(UTC) + timedelta(minutes=10)).timestamp()),
        },
        "legacy-secret",
        algorithm="HS256",
    )
    try:
        verifier.verify_token(hs_token)
        assert False, "Expected UnauthorizedError for unconfigured HS256"
    except Exception as exc:
        assert getattr(exc, "code", None) == "INVALID_TOKEN"

    # RS256 token attempting to reference an ES256 EC key is rejected
    rsa_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    confused_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "iss": test_settings.effective_supabase_issuer,
            "aud": "authenticated",
            "exp": int((datetime.now(UTC) + timedelta(minutes=10)).timestamp()),
        },
        rsa_key,
        algorithm="RS256",
        headers={"kid": kid},
    )
    try:
        verifier.verify_token(confused_token)
        assert False, "Expected UnauthorizedError for algorithm mismatch"
    except Exception as exc:
        assert getattr(exc, "code", None) == "INVALID_TOKEN"
