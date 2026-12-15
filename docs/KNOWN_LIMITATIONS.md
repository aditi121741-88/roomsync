# RoomSync — Known Limitations & Phase 2 Prerequisites

This document explicitly catalogs current limitations across the frontend (Phase 1) and FastAPI backend foundation (Phase 2B).

---

## 1. Mock Mode & Live API Behavior
- **Default Production Behavior (`VITE_DEVELOPMENT_MOCK_MODE=false`)**: By default, sample fixtures are disabled so deployments never silently display fake listings or profiles. When the FastAPI backend is not running or `VITE_API_BASE_URL` is not configured, `/` and `/explore` display the actual HTTP/network connection error with the requested endpoint and status.
- **FastAPI Database Configuration**: `backend/` implements the Phase 2B FastAPI foundation (`/api/v1/health`, `/api/v1/users/me`, `/api/v1/properties`, `/api/v1/properties/{property_id}`), but connecting to the live Supabase PostgreSQL 17 database requires configuring `DATABASE_URL` and `SUPABASE_SECRET_KEY` privately in `backend/.env`.
- **Local Fixture Mode**: Set `VITE_DEVELOPMENT_MOCK_MODE="true"` in `.env.local` to preview isolated sample data during local frontend development.

## 2. Authentication & Session Limitations
- **Frontend Auth Still a Validation Shell**: `LoginPage`, `RegisterPage`, and `supabaseAuthService` perform client-side Zod validation only until frontend Supabase Auth integration is enabled.
- **Backend JWT Verification Ready**: `GET /api/v1/users/me` enforces Supabase JWT signature, expiry, issuer, audience, and active `profiles.account_status` on the server, awaiting live frontend bearer tokens.

## 3. Deferred Domain Endpoints & ML/AI Features
- **Read-Only Property API Only**: Listing creation (`POST /api/v1/properties`), saved bookmarks persistence, flatmate matching (`/api/v1/flatmates`), Scikit-learn compatibility scoring, server-side Gemini assistant (`/api/v1/assistant`), verification uploads, and admin moderation mutations are deferred to later Phase 2/3 tasks.
- **Static Placeholder Compatibility Scores**: Compatibility percentages shown in mock mode are static fixture numbers, not Scikit-learn model outputs.
