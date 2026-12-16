from collections.abc import Generator

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.api.routes.health import get_optional_db_session
from app.core.config import Settings, get_settings
from app.db.session import get_db_session
from app.main import create_app


def test_app_startup_and_openapi_schema() -> None:
    app = create_app(Settings(app_env="test", database_url=""))
    with TestClient(app) as client:
        response = client.get("/api/v1/openapi.json")
        assert response.status_code == 200
        schema = response.json()
        assert "/api/v1/health" in schema["paths"]
        assert "/api/v1/users/me" in schema["paths"]
        assert "/api/v1/properties" in schema["paths"]
        assert "/api/v1/properties/{property_id}" in schema["paths"]
        assert "/api/v1/flatmates" in schema["paths"]
        assert "/api/v1/flatmates/{flatmate_id}" in schema["paths"]
        assert "/api/v1/flatmates/me/preferences" in schema["paths"]

        docs_res = client.get("/api/v1/docs")
        assert docs_res.status_code == 200
        assert "SwaggerUIBundle" in docs_res.text


def test_health_endpoint_with_connected_database(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"]["connected"] is True
    assert body["database"]["detail"] == "ok"


def test_health_endpoint_when_database_not_configured() -> None:
    settings = Settings(app_env="test", database_url="")
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings

    with TestClient(app) as test_client:
        response = test_client.get("/api/v1/health")
        assert response.status_code == 503
        body = response.json()
        assert body["status"] == "degraded"
        assert body["database"]["connected"] is False
        assert "postgres" not in body["database"]["detail"].lower()


def test_health_endpoint_handles_database_failure(test_settings: Settings) -> None:
    class FailingSession:
        def execute(self, *_args, **_kwargs):
            raise OperationalError("SELECT 1", {}, Exception("secret-db-host:5432 connection refused"))

    app = create_app(test_settings)
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_optional_db_session] = lambda: FailingSession()

    with TestClient(app) as test_client:
        response = test_client.get("/api/v1/health")
        assert response.status_code == 503
        body = response.json()
        assert body["status"] == "degraded"
        assert body["database"]["connected"] is False
        assert "secret-db-host" not in str(body)


def test_properties_endpoint_handles_database_failure_without_leaking_details(
    test_settings: Settings,
) -> None:
    class FailingSession:
        def execute(self, *_args, **_kwargs):
            raise OperationalError("SELECT properties", {}, Exception("postgres://user:secret@host/db"))

    def _failing_db() -> Generator[Session, None, None]:
        yield FailingSession()  # type: ignore[misc]

    app = create_app(test_settings)
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_db_session] = _failing_db

    with TestClient(app) as test_client:
        response = test_client.get("/api/v1/properties")
        assert response.status_code == 503
        body = response.json()
        assert body["error"]["code"] == "DATABASE_ERROR"
        assert "postgres://" not in body["error"]["message"]
        assert "secret" not in str(body)

        flatmates_res = test_client.get("/api/v1/flatmates")
        assert flatmates_res.status_code == 503
        flatmates_body = flatmates_res.json()
        assert flatmates_body["error"]["code"] == "DATABASE_ERROR"
        assert "postgres://" not in flatmates_body["error"]["message"]
        assert "secret" not in str(flatmates_body)


def test_cors_allows_exact_origins_and_blocks_wildcards() -> None:
    settings = Settings(
        app_env="test",
        database_url="",
        cors_origins=(
            "*, http://localhost:3000/, "
            "https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app"
        ),
    )
    assert settings.cors_origin_list == [
        "http://localhost:3000",
        "https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app",
    ]
    assert "*" not in settings.cors_origin_list

    app = create_app(settings)
    with TestClient(app) as test_client:
        allowed_origin = (
            "https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app"
        )
        preflight = test_client.options(
            "/api/v1/properties",
            headers={
                "Origin": allowed_origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "Accept",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == allowed_origin
        assert preflight.headers.get("access-control-allow-credentials") == "true"

        health_res = test_client.get(
            "/api/v1/health",
            headers={"Origin": "http://localhost:3000"},
        )
        assert health_res.headers.get("access-control-allow-origin") == "http://localhost:3000"

        blocked_res = test_client.options(
            "/api/v1/properties",
            headers={
                "Origin": "https://untrusted.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )
        assert blocked_res.headers.get("access-control-allow-origin") is None


def test_settings_repr_hides_secrets_and_validates_production_readiness() -> None:
    settings = Settings(
        app_env="production",
        database_url="postgresql://postgres:super-secret-password@db.wgnurrgqrxydiwtgzusq.supabase.co:5432/postgres",
        supabase_url="https://wgnurrgqrxydiwtgzusq.supabase.co",
        supabase_secret_key="sb_secret_private_value",
        supabase_jwt_secret="hs256_private_secret",
        gemini_api_key="AIzaSyFakePrivateGeminiKeyValue",
        cors_origins='["https://roomsync-web.example.com/", "https://*.wildcard.invalid"]',
    )

    rendered = repr(settings)
    assert "super-secret-password" not in rendered
    assert "sb_secret_private_value" not in rendered
    assert "hs256_private_secret" not in rendered
    assert "AIzaSyFakePrivateGeminiKeyValue" not in rendered

    assert settings.cors_origin_list == ["https://roomsync-web.example.com"]
    assert settings.validate_production_readiness() == [
        "CORS_ORIGINS contains wildcard '*' which is rejected when allow_credentials=True."
    ]

    unconfigured_prod = Settings(app_env="production", database_url="", supabase_url="", cors_origins="http://localhost:3000")
    warnings = unconfigured_prod.validate_production_readiness()
    assert len(warnings) == 3


def test_supabase_pooler_and_ssl_connect_args() -> None:
    from app.db.session import build_postgres_connect_args

    pooler_args = build_postgres_connect_args(
        "postgresql+psycopg://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
    )
    assert pooler_args["connect_timeout"] == 5
    assert pooler_args["sslmode"] == "require"
    assert pooler_args["prepare_threshold"] is None

    direct_args = build_postgres_connect_args(
        "postgresql+psycopg://postgres:pw@db.wgnurrgqrxydiwtgzusq.supabase.co:5432/postgres?sslmode=verify-full"
    )
    assert direct_args == {"connect_timeout": 5}


def test_supabase_jwks_url_derivation_and_placeholder_cleanup() -> None:
    s1 = Settings(
        supabase_url='"https://wgnurrgqrxydiwtgzusq.supabase.co/"',
        supabase_jwks_url="<optional>",
        supabase_jwt_secret="<legacy>",
    )
    assert s1.effective_supabase_issuer == "https://wgnurrgqrxydiwtgzusq.supabase.co/auth/v1"
    assert s1.effective_jwks_url == "https://wgnurrgqrxydiwtgzusq.supabase.co/auth/v1/.well-known/jwks.json"
    assert s1.is_auth_configured is True

    s2 = Settings(
        supabase_url="",
        supabase_jwt_issuer="https://wgnurrgqrxydiwtgzusq.supabase.co/auth/v1/",
        supabase_jwks_url="",
    )
    assert s2.effective_jwks_url == "https://wgnurrgqrxydiwtgzusq.supabase.co/auth/v1/.well-known/jwks.json"
    assert s2.is_auth_configured is True


