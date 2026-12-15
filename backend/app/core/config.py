from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_ENV_FILE = BACKEND_ROOT / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(DEFAULT_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_env: str = Field(default="development")
    app_name: str = Field(default="RoomSync API")
    api_v1_prefix: str = Field(default="/api/v1")
    cors_origins: str = Field(
        default=(
            "http://localhost:3000,"
            "http://127.0.0.1:3000,"
            "https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app,"
            "https://ais-pre-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app"
        )
    )

    supabase_url: str = Field(default="")
    supabase_secret_key: str = Field(default="")
    supabase_jwt_issuer: str = Field(default="")
    supabase_jwt_audience: str = Field(default="authenticated")
    supabase_jwks_url: str = Field(default="")
    supabase_jwt_secret: str = Field(default="")

    database_url: str = Field(default="")
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_max_overflow: int = Field(default=10, ge=0, le=100)
    db_pool_timeout: int = Field(default=10, ge=1, le=60)
    db_pool_recycle: int = Field(default=1800, ge=60, le=7200)

    log_level: str = Field(default="INFO")

    @field_validator("api_v1_prefix")
    @classmethod
    def normalize_prefix(cls, value: str) -> str:
        cleaned = value.strip().rstrip("/")
        if not cleaned:
            return "/api/v1"
        return cleaned if cleaned.startswith("/") else f"/{cleaned}"

    @property
    def cors_origin_list(self) -> List[str]:
        seen: set[str] = set()
        origins: List[str] = []
        for raw_origin in self.cors_origins.split(","):
            origin = raw_origin.strip().rstrip("/")
            if not origin or "*" in origin:
                continue
            if not origin.startswith(("http://", "https://")):
                continue
            if origin not in seen:
                seen.add(origin)
                origins.append(origin)
        return origins or ["http://localhost:3000"]

    @property
    def effective_supabase_issuer(self) -> str:
        if self.supabase_jwt_issuer.strip():
            return self.supabase_jwt_issuer.strip().rstrip("/")
        base = self.supabase_url.strip().rstrip("/")
        return f"{base}/auth/v1" if base else ""

    @property
    def effective_jwks_url(self) -> str:
        if self.supabase_jwks_url.strip():
            return self.supabase_jwks_url.strip()
        base = self.supabase_url.strip().rstrip("/")
        return f"{base}/auth/v1/.well-known/jwks.json" if base else ""

    @property
    def is_database_configured(self) -> bool:
        raw = self.database_url.strip()
        return bool(raw and not raw.startswith("<"))

    @property
    def normalized_database_url(self) -> str:
        raw = self.database_url.strip()
        if raw.startswith("postgres://"):
            return "postgresql+psycopg://" + raw[len("postgres://") :]
        if raw.startswith("postgresql://") and "+psycopg" not in raw:
            return "postgresql+psycopg://" + raw[len("postgresql://") :]
        return raw


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
