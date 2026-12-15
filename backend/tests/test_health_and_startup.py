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

