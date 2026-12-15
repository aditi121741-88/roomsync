import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()

    logging.basicConfig(
        level=getattr(logging, resolved_settings.log_level.upper(), logging.INFO),
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
    )

    application = FastAPI(
        title=resolved_settings.app_name,
        version="0.2.0",
        description="RoomSync Python FastAPI Backend",
        openapi_url=f"{resolved_settings.api_v1_prefix}/openapi.json",
        docs_url=f"{resolved_settings.api_v1_prefix}/docs",
        redoc_url=f"{resolved_settings.api_v1_prefix}/redoc",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept"],
    )

    register_exception_handlers(application)
    application.include_router(api_router, prefix=resolved_settings.api_v1_prefix)

    logger.info(
        "Initialized %s (env=%s, db_configured=%s, auth_configured=%s, cors_origins=%s)",
        resolved_settings.app_name,
        resolved_settings.app_env,
        resolved_settings.is_database_configured,
        resolved_settings.is_auth_configured,
        resolved_settings.cors_origin_list,
    )
    for warning in resolved_settings.validate_production_readiness():
        logger.warning("Readiness check: %s", warning)

    return application


app = create_app()


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=port,
        proxy_headers=True,
    )
