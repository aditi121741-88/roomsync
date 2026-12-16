import json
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
    supabase_secret_key: str = Field(default="", repr=False)
    supabase_jwt_issuer: str = Field(default="")
    supabase_jwt_audience: str = Field(default="authenticated")
    supabase_jwks_url: str = Field(default="")
    supabase_jwt_secret: str = Field(default="", repr=False)

    database_url: str = Field(default="", repr=False)
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_max_overflow: int = Field(default=10, ge=0, le=100)
    db_pool_timeout: int = Field(default=10, ge=1, le=60)
    db_pool_recycle: int = Field(default=1800, ge=60, le=7200)

    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = Field(default="gemini-2.5-flash")

    log_level: str = Field(default="INFO")

    @field_validator("api_v1_prefix")
    @classmethod
    def normalize_prefix(cls, value: str) -> str:
        cleaned = value.strip().rstrip("/")
        if not cleaned:
            return "/api/v1"
        return cleaned if cleaned.startswith("/") else f"/{cleaned}"

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() in {"prod", "production"}

    @property
    def cors_origin_list(self) -> List[str]:
        raw = self.cors_origins.strip()
        raw_items: list[str]
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                raw_items = [str(item) for item in parsed] if isinstance(parsed, list) else []
            except ValueError:
                raw_items = raw.split(",")
        else:
            raw_items = raw.split(",")

        seen: set[str] = set()
        origins: List[str] = []
        for raw_origin in raw_items:
            origin = raw_origin.strip().rstrip("/")
            if not origin or "*" in origin:
                continue
            if not origin.startswith(("http://", "https://")):
                continue
            if origin not in seen:
                seen.add(origin)
                origins.append(origin)
        return origins or ["http://localhost:3000"]

    @staticmethod
    def _clean_setting_value(raw: str) -> str:
        cleaned = raw.strip().strip('"').strip("'").strip()
        if not cleaned or cleaned.startswith("<"):
            return ""
        return cleaned

    @property
    def effective_supabase_issuer(self) -> str:
        issuer = self._clean_setting_value(self.supabase_jwt_issuer).rstrip("/")
        if issuer:
            return issuer
        base = self._clean_setting_value(self.supabase_url).rstrip("/")
        return f"{base}/auth/v1" if base else ""

    @property
    def effective_jwks_url(self) -> str:
        explicit = self._clean_setting_value(self.supabase_jwks_url)
        if explicit:
            return explicit
        base = self._clean_setting_value(self.supabase_url).rstrip("/")
        if base:
            return f"{base}/auth/v1/.well-known/jwks.json"
        issuer = self.effective_supabase_issuer
        return f"{issuer}/.well-known/jwks.json" if issuer else ""

    @property
    def is_auth_configured(self) -> bool:
        return bool(self.effective_supabase_issuer and self.effective_jwks_url)

    @property
    def is_supabase_secret_configured(self) -> bool:
        return bool(self._clean_setting_value(self.supabase_secret_key))

    @property
    def is_database_configured(self) -> bool:
        return bool(self._clean_setting_value(self.database_url))

    @property
    def normalized_database_url(self) -> str:
        raw = self.database_url.strip()
        if raw.startswith("postgres://"):
            return "postgresql+psycopg://" + raw[len("postgres://") :]
        if raw.startswith("postgresql://") and "+psycopg" not in raw:
            return "postgresql+psycopg://" + raw[len("postgresql://") :]
        return raw

    def validate_production_readiness(self) -> list[str]:
        warnings: list[str] = []
        if not self.is_database_configured:
            warnings.append("DATABASE_URL is not configured; /api/v1/health will report 503 degraded.")
        if not self.is_auth_configured:
            warnings.append("SUPABASE_URL / SUPABASE_JWT_ISSUER is not configured; protected routes will return 503.")
        elif not self.effective_jwks_url.startswith(("http://", "https://")):
            warnings.append("SUPABASE_JWKS_URL / SUPABASE_URL must resolve to a valid HTTP(S) URL.")
        if self.is_production:
            if "*" in self.cors_origins:
                warnings.append("CORS_ORIGINS contains wildcard '*' which is rejected when allow_credentials=True.")
            if not any(origin.startswith("https://") for origin in self.cors_origin_list):
                warnings.append("CORS_ORIGINS has no https:// origin configured for production.")
        return warnings


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
