# RoomSync — Frontend Foundation (Phase 1)

**Tagline:** *Find your space. Match your lifestyle.*

RoomSync is an AI-powered accommodation discovery and flatmate compatibility platform built as an academic minor project. This repository contains the **Phase 1 Frontend Foundation**, structured for Phase 2 integration with a separately developed **Python FastAPI** backend, **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, **Scikit-learn**, and **Google Gemini** (accessed strictly server-side through FastAPI).

---

## Frozen Technology Architecture

| Layer | Technologies | Phase 1 Status |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui, Lucide React, React Router, TanStack Query, React Hook Form, Zod | Implemented (Phase 1) |
| **Backend** | Python, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic | Deferred to Phase 2 |
| **Database & Storage** | Supabase PostgreSQL, Supabase Storage | Deferred to Phase 2 |
| **Authentication** | Supabase Auth (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) | UI Validation Shell Only (Deferred to Phase 2) |
| **AI & ML** | Google Gemini API & Scikit-learn (accessed via FastAPI only) | UI Shells Only (Deferred to Phase 2) |

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

   Variables:
   - `VITE_API_BASE_URL` — Base URL of the Python FastAPI backend (defaults to `/api/v1` if unset).
   - `VITE_DEVELOPMENT_MOCK_MODE` — Defaults to `false` for production safety. Set explicitly to `"true"` (already configured in `.env.example` for local development) to render isolated Phase 1 sample fixtures; when unset or `"false"`, sample fixtures are never rendered and API calls hit `VITE_API_BASE_URL` directly.
   - `VITE_SUPABASE_URL` — Public Supabase project URL (Phase 2).
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — Public Supabase publishable/anon key (Phase 2).

   **Security Rule:** Never place Supabase service-role keys, database passwords, or Gemini API keys in frontend `.env` files or source code.

3. **Run development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Typecheck & Production Build**
   ```bash
   npm run lint
   npm run build
   ```

---

## Phase 1 Status Summary

1. **Implemented and Verified (via executed checks)**:
   - Strict TypeScript compilation (`npm run lint` / `tsc --noEmit`) and Vite production bundle (`npm run build`).
   - All 16 agreed routes plus `*` 404 fallback verified via `react-dom/server` `renderToString` and `curl` HTTP 200 checks against the Vite dev server.
   - Zod validation schemas (`loginSchema`, `registerSchema`, `lifestylePreferencesSchema`), `RoomSyncApiClient` nested FastAPI error parsing (`{ error: { code, message, details } }`), and production-safe `VITE_DEVELOPMENT_MOCK_MODE` default (`false`).
2. **Implemented but Not Independently Browser-Tested**:
   - Interactive browser behavior, client-side hydration, modal/drawer interactions, and desktop/tablet/mobile responsive rendering have not been executed in a headless browser (`playwright`/`chromium` unavailable in sandbox).
3. **Deferred to Phase 2**:
   - Live FastAPI endpoints, Supabase Auth user creation/sessions, Supabase PostgreSQL persistence, Supabase Storage uploads, Scikit-learn flatmate compatibility scoring, server-side Gemini assistant responses, and Admin RBAC mutations.

---

## Phase 2 Infrastructure Provisioned

- Supabase project: `RoomSync` (`wgnurrgqrxydiwtgzusq`), Mumbai region, PostgreSQL 17.
- 18 application tables, RLS policies, profile signup trigger, and three Storage buckets have been created.
- See `docs/SUPABASE_SETUP.md` for environment configuration and security boundaries.
- See `docs/PHASE_2_GOOGLE_AI_STUDIO_PROMPT.md` for the controlled frontend integration prompt.
- See `supabase/migrations/README.md` for remote migration history and the required local baseline synchronization step.

## Additional Documentation

- `docs/PROJECT_STRUCTURE.md` — Directory layout and architectural boundaries
- `docs/PHASE_1_IMPLEMENTATION.md` — Detailed breakdown of verified vs. browser-untested vs. Phase 2 scope
- `docs/KNOWN_LIMITATIONS.md` — Explicit Phase 1 limitations and Phase 2 prerequisites
