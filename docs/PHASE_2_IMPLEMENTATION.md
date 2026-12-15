# RoomSync — Phase 2B–2D Implementation Summary

This document summarizes the **Phase 2B/2C FastAPI Backend Foundation** (`backend/`) and **Phase 2D Frontend Remediation & Supabase Authentication**.

---

## 1. Implemented Architecture

- **Runtime & Framework**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 frontend; Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic backend.
- **Database Mapping (`backend/app/db/base.py`)**: Maps cleanly to existing Supabase PostgreSQL tables (`profiles`, `properties`, `property_images`, `property_amenities`) without recreating or modifying the 18 existing Supabase tables.
- **Connection Pooling (`backend/app/db/session.py`)**: Configured with `pool_pre_ping=True`, `pool_size`, `max_overflow`, `pool_timeout`, `pool_recycle`, and `connect_timeout=5`. Starts gracefully even when `DATABASE_URL` is unconfigured, returning structured `503` responses without exposing credentials.
- **Security (`backend/app/core/security.py`, `backend/app/api/dependencies.py`)**:
  - Verifies Supabase Auth JWT signature, `exp`, `iss`, `aud`, and UUID `sub` using Supabase JWKS (`{SUPABASE_URL}/auth/v1/.well-known/jwks.json`) or explicitly configured `HS256` secret.
  - Enforces `profiles.account_status == "active"` and resolves roles from `private.user_roles` on PostgreSQL.
  - Derives user identity strictly from verified JWT claims.
- **Implemented `/api/v1` Endpoints**:
  - `GET /api/v1/health`
  - `GET /api/v1/users/me`
  - `GET /api/v1/properties` (paginated, max `page_size=100`, public visibility restricted to `listing_status='active'`, `verification_status IN ('approved', 'verified')`, active owner account)
  - `GET /api/v1/properties/{property_id}` (404 when unavailable or non-public)

---

## 2. Phase 2D Frontend Remediation & Supabase Authentication

- **Property Mapping & UI (`src/services/api/properties.service.ts`, `PropertyCard.tsx`, `PropertyDetailDialog.tsx`, `PropertyFilterBar.tsx`)**:
  - Explicitly supports `entire_flat`, `private_room`, `shared_room`, `pg`, `coliving` (plus `studio`, `shared_apartment`, `co_living`).
  - Unknown property types remain `null` (preserving `rawPropertyType`) instead of silently converting to `shared_apartment`.
  - Never treats `occupancy_capacity` as bedrooms or fabricates bathrooms, floor area, rent, deposit, or verification state. Hides unavailable (`null`) attributes in UI and defaults sort to `newest` (`Newest First`).
  - Public `GET /api/v1/properties` requests pass `skipAuth: true` so bearer tokens are not unnecessarily sent.
- **Supabase Auth Integration (`src/services/auth/supabaseClient.ts`, `supabaseAuth.ts`, `AuthContext.tsx`, `ProtectedRoute.tsx`, `users.service.ts`)**:
  - Connects `@supabase/supabase-js` exclusively for Auth/session management (`signUp`, `signInWithPassword`, `signOut`, session restoration, Supabase-managed token refresh, and `onAuthStateChange` subscription cleanup).
  - Signup sends only `full_name` metadata and never assigns admin/moderator roles or writes to `private.user_roles` / `profiles` from the browser.
  - Connects `apiClient.setTokenProvider(supabaseAuthService)` and fetches `GET /api/v1/users/me` when authenticated, handling `401`/`403` errors cleanly.
  - Protects workspace routes with `ProtectedRoute` and restricts `/admin` to `admin` role.

---

## 3. Scope Deferred to Phase 3

- Profile editing mutations, preference saving, owner listing creation/edits, flatmate matching, Scikit-learn scoring, Gemini AI assistant, verification document uploads, and admin moderation mutations
- Live Supabase PostgreSQL connection verification and property status `CHECK` constraint reconciliation (requires configuring private `DATABASE_URL` and `SUPABASE_SECRET_KEY` in `backend/.env`)
