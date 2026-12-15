from collections.abc import Generator
from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import check_database_connectivity, get_session_factory
from app.schemas.common import HealthDatabaseStatus, HealthResponse

router = APIRouter(tags=["Health"])


def get_optional_db_session() -> Generator[Session | None, None, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        yield None
        return

    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Application and database health check",
    responses={
        status.HTTP_200_OK: {"model": HealthResponse},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"model": HealthResponse},
    },
)
def read_health(
    settings: Annotated[Settings, Depends(get_settings)],
    session: Annotated[Session | None, Depends(get_optional_db_session)],
) -> JSONResponse:
    connected, detail = check_database_connectivity(session)
    payload = HealthResponse(
        status="ok" if connected else "degraded",
        service=settings.app_name,
        environment=settings.app_env,
        database=HealthDatabaseStatus(connected=connected, detail=detail),
    )
    http_status = status.HTTP_200_OK if connected else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(status_code=http_status, content=payload.model_dump())
