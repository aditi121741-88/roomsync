# RoomSync — Known Limitations & Next Prerequisites

This document explicitly catalogs current limitations across the RoomSync frontend (Phase 2D) and FastAPI backend foundation (Phase 2B/2C).

---

## 1. Mock Mode & Live API Behavior
- **Default Production Behavior (`VITE_DEVELOPMENT_MOCK_MODE=false`)**: By default, sample fixtures are disabled so deployments never silently display fake listings or profiles. When the FastAPI backend is not running or `VITE_API_BASE_URL` is not configured, `/` and `/explore` display the actual HTTP/network connection error with the requested endpoint and status.
- **FastAPI Database Configuration**: `backend/` implements the Phase 2B FastAPI foundation (`/api/v1/health`, `/api/v1/users/me`, `/api/v1/properties`, `/api/v1/properties/{property_id}`), but connecting to the live Supabase PostgreSQL 17 database requires configuring `DATABASE_URL` and `SUPABASE_SECRET_KEY` privately in `backend/.env`.
- **Listing Status Schema Reconciliation Blocked**: Live PostgreSQL `CHECK` constraints on `properties.listing_status` and `properties.verification_status` could not be inspected without `DATABASE_URL` or pulled SQL migrations (`supabase/migrations/001_*.sql`), so backend visibility filters (`listing_status='active'`, `verification_status IN ('approved', 'verified')`) remain awaiting live database inspection.
- **Local Fixture Mode**: Set `VITE_DEVELOPMENT_MOCK_MODE="true"` in `.env.local` to preview isolated sample data during local frontend development.

## 2. Authentication & Session Status
- **Live Frontend Supabase Auth Connected**: `LoginPage`, `RegisterPage`, `AuthProvider`, `ProtectedRoute`, and `supabaseAuthService` connect to Supabase Auth (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`), restore sessions, handle email confirmation pending state, attach bearer tokens to protected FastAPI requests (`/api/v1/users/me`), and omit tokens on public property reads.
- **Missing Env Graceful Fallback**: When `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` are missing, auth pages display a clear configuration warning and disable submission rather than fabricating sessions.

## 3. Deferred Domain Endpoints & ML/AI Features (Phase 3+)
- **Read-Only Property & User Profile API Only**: Profile editing (`PATCH /api/v1/users/me`), listing creation (`POST /api/v1/properties`), saved bookmarks persistence, flatmate matching (`/api/v1/flatmates`), Scikit-learn compatibility scoring, server-side Gemini assistant (`/api/v1/assistant`), verification uploads, and admin moderation mutations are deferred to Phase 3.
- **Static Placeholder Compatibility Scores**: Compatibility percentages shown in mock mode are static fixture numbers, not Scikit-learn model outputs.
