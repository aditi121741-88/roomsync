from collections.abc import Generator
from functools import lru_cache
from typing import Any

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.exceptions import ServiceUnavailableError


def build_postgres_connect_args(url: str) -> dict[str, Any]:
    connect_args: dict[str, Any] = {"connect_timeout": 5}
    parsed = make_url(url)
    host = (parsed.host or "").lower()
    if host.endswith((".supabase.co", ".supabase.com")) and "sslmode" not in parsed.query:
        connect_args["sslmode"] = "require"
    if parsed.port == 6543:
        # Supabase Transaction Pooler (PgBouncer) does not preserve server-side prepared statements.
        connect_args["prepare_threshold"] = None
    return connect_args


def create_db_engine(settings: Settings) -> Engine | None:
    if not settings.is_database_configured:
        return None

    url = settings.normalized_database_url
    if url.startswith("sqlite"):
        return create_engine(url, connect_args={"check_same_thread": False})

    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_timeout=settings.db_pool_timeout,
        pool_recycle=settings.db_pool_recycle,
        connect_args=build_postgres_connect_args(url),
    )


@lru_cache(maxsize=1)
def get_engine() -> Engine | None:
    return create_db_engine(get_settings())


@lru_cache(maxsize=1)
def get_session_factory() -> sessionmaker[Session] | None:
    engine = get_engine()
    if engine is None:
        return None
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db_session() -> Generator[Session, None, None]:
    session_factory = get_session_factory()
    if session_factory is None:
        raise ServiceUnavailableError(
            "Database connection is not configured on the backend.",
            code="DATABASE_NOT_CONFIGURED",
        )

    session = session_factory()
    try:
        yield session
    finally:
        session.close()


def check_database_connectivity(session: Session | None) -> tuple[bool, str]:
    if session is None:
        return False, "Database is not configured."
    try:
        session.execute(text("SELECT 1"))
        return True, "ok"
    except SQLAlchemyError:
        return False, "Database connection failed."
