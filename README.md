# RoomSync — Frontend Foundation (Phase 1)

**Tagline:** *Find your space. Match your lifestyle.*

RoomSync is an AI-powered accommodation discovery and flatmate compatibility platform built as an academic minor project. This repository contains the **Phase 1 Frontend Foundation**, structured for Phase 2 integration with a separately developed **Python FastAPI** backend, **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Storage**, **Scikit-learn**, and **Google Gemini** (accessed strictly server-side through FastAPI).

---

## Frozen Technology Architecture

| Layer | Technologies | Current Status |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui, Lucide React, React Router, TanStack Query, React Hook Form, Zod | Implemented (Phase 1 + Live Property API Integration) |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic | Foundation Implemented (Phase 2B in `backend/`) |
| **Database & Storage** | Supabase PostgreSQL 17, Supabase Storage | Schema & Buckets Provisioned; Connect via `backend/.env` |
| **Authentication** | Supabase Auth (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) | Backend JWT Verification Ready; Frontend Auth Shell Pending |
| **AI & ML** | Google Gemini API & Scikit-learn (accessed via FastAPI only) | Deferred to Later Phases |

---

## Local Setup

### 1. Frontend

```bash
npm install
cp .env.example .env.local
# For live FastAPI integration, set in .env.local:
# VITE_API_BASE_URL="http://localhost:8000/api/v1"
# VITE_DEVELOPMENT_MOCK_MODE="false"
npm run dev
```

Open `http://localhost:3000`.

Typecheck & production build:

```bash
npm run lint
npm run build
```

### 2. Python FastAPI Backend (`backend/`)

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY privately in backend/.env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Run backend tests:

```bash
cd backend
pytest -v
```

**Security Rule:** Never place Supabase secret/service-role keys, database passwords, or Gemini API keys in frontend `.env` files or source code.

---

## Phase 2B Status Summary

- **Backend Foundation (`backend/`)**: Implemented modular FastAPI app (`app/main.py`, `core/`, `db/`, `schemas/`, `services/`, `api/routes/`), Alembic setup, SQLAlchemy 2.x models mapped to the provisioned Supabase tables, Supabase JWT verification, and endpoints `GET /api/v1/health`, `GET /api/v1/users/me`, `GET /api/v1/properties`, and `GET /api/v1/properties/{property_id}`.
- **Pending Configuration**: Live PostgreSQL connectivity requires setting `DATABASE_URL` and `SUPABASE_SECRET_KEY` in `backend/.env`.
- **Deferred Features**: Frontend Supabase Auth session flow, flatmate matching, Scikit-learn scoring, Gemini assistant, owner property mutations, verification uploads, and admin moderation endpoints.

---

## Phase 2 Infrastructure Provisioned

- Supabase project: `RoomSync` (`wgnurrgqrxydiwtgzusq`), Mumbai region, PostgreSQL 17.
- 18 application tables, RLS policies, profile signup trigger, and three Storage buckets have been created.
- See `backend/README.md` for backend setup and endpoint details.
- See `docs/SUPABASE_SETUP.md` for environment configuration and security boundaries.
- See `docs/PHASE_2_IMPLEMENTATION.md` for the Phase 2B backend implementation summary.
- See `supabase/migrations/README.md` for remote migration history and the required local baseline synchronization step.

## Additional Documentation

- `docs/PROJECT_STRUCTURE.md` — Directory layout and architectural boundaries
- `docs/PHASE_1_IMPLEMENTATION.md` — Detailed breakdown of Phase 1 scope
- `docs/PHASE_2_IMPLEMENTATION.md` — Phase 2B FastAPI backend foundation summary
- `docs/KNOWN_LIMITATIONS.md` — Current limitations and prerequisites
