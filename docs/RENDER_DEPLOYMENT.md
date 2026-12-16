# RoomSync — Render Deployment Guide (FastAPI Backend)

This guide covers deploying the RoomSync Python FastAPI backend (`backend/`) from `https://github.com/aditi121741-88/roomsync` to Render while strictly preserving the frozen RoomSync architecture (React 19 + Vite frontend, Python FastAPI backend, Supabase PostgreSQL 17, Supabase Auth, SQLAlchemy 2.x, Alembic, and server-side Gemini).

---

## 1. Render Service Configuration

Connect the GitHub repository `aditi121741-88/roomsync` (branch `main`) in Render using **New > Web Service** (or import `/render.yaml` via Render Blueprint):

| Setting | Value |
|---|---|
| **Plan** | Free (or Starter+) |
| **Environment / Runtime** | Python 3 (`PYTHON_VERSION=3.11.11` or newer 3.11+) |
| **Root Directory** | `backend` |
| **Build Command** | `pip install --upgrade pip && pip install -r requirements.txt` |
| **Start Command (Free Plan)** | `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers` |
| **Health Check Path** | `/api/v1/health` |
| **FastAPI Entry Point** | `app.main:app` (`backend/app/main.py`) |

Notes:
- Render's **Free Plan does not provide an interactive Dashboard Shell**. Running `alembic upgrade head && ...` in the Start Command ensures pending schema migrations are applied transactionally on deploy before Uvicorn serves requests (once applied, subsequent restarts are a fast no-op via `alembic_version`).
- Render automatically sets `$PORT` at runtime; binding `--host 0.0.0.0 --port $PORT` exposes the ASGI server on Render's router. (`python -m app.main` also reads `$PORT` and binds `0.0.0.0`.)
- `--proxy-headers` ensures FastAPI handles Render's TLS reverse-proxy headers cleanly.

---

## 1A. Applying Alembic Migrations Safely

Initial migration: `backend/alembic/versions/20261216_0001_initial_schema.py` creates `public.profiles`, `public.properties`, `public.property_images`, `public.property_amenities`, `private.user_roles`, constraints, discovery indexes, `updated_at` triggers, Supabase Auth user-bootstrap trigger (`on_auth_user_created`), and RLS policies.

### Option 1 — Apply from a Trusted Local Terminal (Recommended Before/During Deploy)
1. Set `DATABASE_URL` privately in `backend/.env` (prefer Supabase **Session Pooler `:5432`** or Direct Connection for DDL; Transaction Pooler `:6543` is also supported via `build_postgres_connect_args`).
2. Preview the exact SQL offline without modifying the database:
   ```bash
   cd backend
   alembic upgrade head --sql
   ```
3. Check current revision and apply cleanly:
   ```bash
   alembic current
   alembic upgrade head
   alembic current
   ```

### Option 2 — Automatic Migration on Render Free Plan
1. In Render Dashboard -> your `roomsync-api` service -> **Settings** -> **Build & Deploy**:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers`
   - **Health Check Path**: `/api/v1/health`
2. Ensure `DATABASE_URL` is set in Render **Environment** variables, then click **Manual Deploy > Deploy latest commit**.
3. Watch Render **Logs** for `Running upgrade  -> 20261216_0001` followed by `Uvicorn running on http://0.0.0.0:...`.

*(If you ever applied tables manually outside Alembic and need to adopt the baseline without re-running DDL, verify tables match and run `alembic stamp 20261216_0001` — do NOT stamp an empty database.)*

---

## 2. Environment Variables (Verified Against `backend/app/core/config.py`)

Configure these in the Render Dashboard (**Environment** tab). Never commit private credentials to GitHub or prefix backend secrets with `VITE_`.

### Required Application & Supabase Auth Variables

| Variable | Example / Production Value | Secret? | Notes |
|---|---|---|---|
| `APP_ENV` | `production` | No | Enables production readiness logging |
| `APP_NAME` | `RoomSync API` | No | Service display name |
| `API_V1_PREFIX` | `/api/v1` | No | Must match frontend `VITE_API_BASE_URL` suffix |
| `LOG_LEVEL` | `INFO` | No | Python logging level |
| `CORS_ORIGINS` | `https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app,https://ais-pre-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app` | No | Exact comma-separated allowlist (or JSON array); add your production frontend origin if custom-hosted. Wildcards (`*`) are stripped automatically because `allow_credentials=True`. |
| `SUPABASE_URL` | `https://wgnurrgqrxydiwtgzusq.supabase.co` | No | Supabase project URL |
| `SUPABASE_JWT_ISSUER` | `https://wgnurrgqrxydiwtgzusq.supabase.co/auth/v1` | No | Required JWT `iss` claim |
| `SUPABASE_JWT_AUDIENCE` | `authenticated` | No | Required JWT `aud` claim |
| `SUPABASE_JWKS_URL` | *(leave empty to auto-derive `{SUPABASE_URL}/auth/v1/.well-known/jwks.json`)* | No | Optional override for JWKS signing keys |

### Required Private Backend Secrets (Store Encrypted in Render Only)

| Variable | Source | Notes |
|---|---|---|
| `DATABASE_URL` | Supabase Dashboard > Connect | Use Supabase **Session Pooler (`:5432`)** or **Transaction Pooler (`:6543`)**. `backend/app/db/session.py` automatically enforces `sslmode=require` on `.supabase.co`/`.supabase.com` hosts and sets `prepare_threshold=None` when port `6543` is used. |
| `SUPABASE_SECRET_KEY` | Supabase Project Settings > API Keys | Server-side only; never sent to browsers or responses |
| `GEMINI_API_KEY` | Google AI Studio | Server-side only for Phase 3 AI endpoints |

### Optional Tuning & Legacy Variables

| Variable | Default | Notes |
|---|---|---|
| `SUPABASE_JWT_SECRET` | `""` | Leave empty when using Supabase JWKS (`ES256`/`RS256`); only set if verifying legacy `HS256` tokens |
| `DB_POOL_SIZE` | `5` | SQLAlchemy pool size |
| `DB_MAX_OVERFLOW` | `10` | SQLAlchemy overflow connections |
| `DB_POOL_TIMEOUT` | `10` | Pool wait timeout (seconds) |
| `DB_POOL_RECYCLE` | `1800` | Connection recycle interval (seconds) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Server-side Gemini model identifier |

---

## 3. Security, JWT Verification & Secrets Hygiene

- **JWT Verification (`backend/app/core/security.py`)**:
  - Verifies signature via Supabase JWKS (`ES256`, `ES384`, `ES512`, `RS256`, `RS384`, `RS512`, `EdDSA`) or explicitly configured `HS256` secret; rejects `alg=none`.
  - Requires and validates `sub` (valid UUID), `exp`, `iss` (`SUPABASE_JWT_ISSUER`), and `aud` (`SUPABASE_JWT_AUDIENCE=authenticated`).
  - Derives caller identity strictly from verified JWT `sub` (`get_current_claims` -> `get_authenticated_user_profile`), checks `profiles.account_status == "active"`, and reads roles from `private.user_roles`.
- **Secrets Isolation**:
  - `Settings` marks `supabase_secret_key`, `supabase_jwt_secret`, `database_url`, and `gemini_api_key` with `repr=False`.
  - `health.py`, `session.py`, and `exceptions.py` catch `SQLAlchemyError` and return sanitized error messages (`"Database connection failed."` / `"Database service is temporarily unavailable."`) without exposing connection strings, credentials, or stack traces in API responses.
  - When `DATABASE_URL` or `SUPABASE_URL` is absent, the FastAPI app starts cleanly and returns structured `503` responses on `/api/v1/health` and DB-backed routes rather than crashing or falling back to mock data.

---

## 4. PostgreSQL Connection Role & RLS Audit

- **Current Inspection Status**: Live database inspection could **not** be performed during deployment preparation because private `DATABASE_URL` credentials are not stored in the container or repository. Database permissions have **not** been modified.
- **Role & RLS Behavior**:
  - Standard Supabase PostgreSQL connection strings from Supabase Connect connect as the `postgres` role (or a role with `rolbypassrls = true`), which **bypasses Row-Level Security (RLS)** on the 18 `public.*` tables.
  - Because a `BYPASSRLS` connection bypasses PostgreSQL RLS policies, FastAPI service methods **must** enforce visibility, role, and ownership filters on every query (already implemented in `property_service.py` for `listing_status='active'`, `verification_status IN ('approved', 'verified')`, `profiles.account_status='active'`, and in `user_service.py` / `dependencies.py` for JWT user scoping).
- **Recommended Verification After Setting `DATABASE_URL`** (run read-only from a trusted local terminal or Supabase SQL Editor):
  ```sql
  SELECT current_user, session_user, rolsuper, rolbypassrls
  FROM pg_roles
  WHERE rolname = current_user;
  ```
- **Optional Least-Privilege Restricted-Role Remediation (DBA Controlled)**:
  If you want SQLAlchemy connections to obey least privilege (`NOBYPASSRLS`) rather than connecting as `postgres`:
  1. Create a dedicated non-superuser, `NOBYPASSRLS` backend role in Supabase SQL Editor (do not run automatically from app code):
     ```sql
     CREATE ROLE roomsync_api NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
     -- Create a login role inheriting roomsync_api or grant roomsync_api directly with LOGIN + strong password
     GRANT USAGE ON SCHEMA public TO roomsync_api;
     GRANT SELECT ON public.profiles, public.properties, public.property_images, public.property_amenities TO roomsync_api;
     -- Add explicit INSERT/UPDATE/DELETE grants only as Phase 3 write routes are introduced
     ```
  2. For `private.user_roles` lookups in `user_service.py`, either grant narrow `SELECT` on `private.user_roles` (`GRANT USAGE ON SCHEMA private TO roomsync_api; GRANT SELECT ON private.user_roles TO roomsync_api;`) or route role lookups through a `SECURITY DEFINER` PostgreSQL function owned by `postgres`.
  3. If enforcing per-request RLS under `NOBYPASSRLS`, ensure policies or session-scoped `SET LOCAL request.jwt.claim.sub = '<uuid>'` match FastAPI's transaction lifecycle before switching `DATABASE_URL` to the restricted role.

---

## 5. Post-Deployment Verification Checklist

After Render marks the deployment **Live**:

1. Verify health endpoint:
   ```bash
   curl -i https://<your-render-service>.onrender.com/api/v1/health
   ```
   Expected: `HTTP/2 200` with `"status": "ok"` and `"database": {"connected": true, "detail": "ok"}`.
2. Verify public property endpoint:
   ```bash
   curl -i "https://<your-render-service>.onrender.com/api/v1/properties?sort=newest&page=1&page_size=3"
   ```
   Expected: `HTTP/2 200` with JSON `{"items": [...], "pagination": {...}}`.
3. Verify CORS preflight for your exact frontend origin:
   ```bash
   curl -i -X OPTIONS "https://<your-render-service>.onrender.com/api/v1/properties" \
     -H "Origin: https://ais-dev-xgxpv73n24zgw4x2x6mqll-1031690843950.asia-southeast1.run.app" \
     -H "Access-Control-Request-Method: GET"
   ```
   Expected: `Access-Control-Allow-Origin` echoes the exact origin and `Access-Control-Allow-Credentials: true`.
4. Connect the frontend by setting `VITE_API_BASE_URL="https://<your-render-service>.onrender.com/api/v1"` (keeping `VITE_DEVELOPMENT_MOCK_MODE="false"`) in your frontend hosting / AI Studio environment.
