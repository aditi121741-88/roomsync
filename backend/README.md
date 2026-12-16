# RoomSync — Python FastAPI Backend (Phase 2B Foundation)

This directory contains the Python 3.11+ FastAPI backend service for RoomSync, structured around the existing Supabase PostgreSQL schema and Supabase Auth JWT verification.

## Structure

- `app/main.py` — FastAPI application factory, CORS middleware, OpenAPI configuration, and global exception handlers
- `app/core/config.py` — Pydantic v2 environment settings (`backend/.env`)
- `app/core/security.py` — Supabase JWT signature, expiry, issuer, and audience verification (`PyJWT` + JWKS / optional legacy `HS256`)
- `app/core/exceptions.py` — Structured JSON error envelope (`{ "error": { "code", "message", "details" } }`)
- `app/db/base.py` — SQLAlchemy 2.x ORM models mapped to existing Supabase tables (`profiles`, `properties`, `property_images`, `property_amenities`)
- `app/db/session.py` — Pooled SQLAlchemy 2.x engine and session dependency
- `app/api/routes/` — `health.py`, `users.py`, `properties.py`
- `app/services/` — Business logic for user profile/role checks and public property discovery
- `alembic/` — Alembic migration configuration for future controlled revisions
- `tests/` — Pytest suite covering startup, health, DB failures, JWT verification, and property filtering/pagination/visibility

## Local Setup

```bash
cd backend
cp .env.example .env
# Fill DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY in backend/.env

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Implemented Endpoints (`/api/v1`)

- `GET /api/v1/health` — Application health and database connectivity status
- `GET /api/v1/users/me` — Authenticated active user profile (requires `Authorization: Bearer <supabase-jwt>`)
- `GET /api/v1/properties` — Paginated public property search (`page`, `page_size`, `city`, `locality`, `property_type`, `min_budget`, `max_budget`, `furnishing`, `sort`, `q`)
- `GET /api/v1/properties/{property_id}` — Public property detail with images and amenities

## Database Migrations (Alembic)

```bash
cd backend
# Inspect SQL offline without executing
alembic upgrade head --sql

# Apply migrations to DATABASE_URL
alembic upgrade head
```

## Running Tests

```bash
cd backend
pytest -v
```

## Production Deployment (Render Free Plan)

See `../docs/RENDER_DEPLOYMENT.md` and `../render.yaml` for the full Render service setup.

- **Root Directory**: `backend`
- **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
- **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers`
- **Health Check Path**: `/api/v1/health`

