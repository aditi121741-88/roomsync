ROOMSYNC — PHASE 2 FRONTEND INTEGRATION PROMPT

Continue the existing RoomSync repository. Do not recreate the project or redesign Phase 1.

FROZEN ARCHITECTURE (DO NOT CHANGE)
- Frontend: existing React 19 + TypeScript + Vite + Tailwind + shadcn/ui.
- Routing: existing React Router.
- Data fetching/state: existing TanStack Query.
- Forms: existing React Hook Form + Zod.
- Authentication: Supabase Auth, browser client uses ONLY the Supabase project URL and publishable key.
- Backend: separate Python FastAPI service, base path /api/v1. FastAPI is the only business-logic API.
- Database: Supabase PostgreSQL, accessed for business operations through FastAPI.
- AI: Gemini called from FastAPI only.
- ML: scikit-learn service/module in FastAPI backend.
- Source control: existing GitHub repository.
- Google AI Studio is the frontend coding environment only. Its default Node runtime is NOT a replacement for the Python FastAPI backend.
Do not add Express, Node API routes, Firebase, another database, or a different backend.

SUPABASE PROJECT
- Project name: RoomSync
- Project ref: wgnurrgqrxydiwtgzusq
- Region: ap-south-1 (Mumbai)
- URL: https://wgnurrgqrxydiwtgzusq.supabase.co
- The database baseline is already provisioned. 18 public tables exist with RLS enabled. Auth signup profile trigger and three Storage buckets are configured.
- Read docs/SUPABASE_SETUP.md before coding.
- Read docs/PROJECT_STRUCTURE.md, docs/PHASE_1_IMPLEMENTATION.md, and docs/KNOWN_LIMITATIONS.md before changing code.

PHASE 2 FRONTEND TASK
1. Audit current repository and preserve the current routes, visual design, component patterns, API client, and error envelope.
2. Add @supabase/supabase-js if missing. Create one typed Supabase browser client in the existing services layer.
3. Read VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Fail clearly if missing when live auth is enabled. Never hardcode keys.
4. Configure VITE_DEVELOPMENT_MOCK_MODE=false for live integration. Mock mode must remain explicitly opt-in and must never silently fall back.
5. Implement Supabase Auth sign-up, sign-in, sign-out, session restoration, auth state subscription, and password reset if the current UI supports it. Handle email confirmation state.
6. Add an AuthProvider/useAuth abstraction and route guards. Derive identity from the Supabase session; never accept a user ID from client input as identity.
7. After auth, call FastAPI GET /users/me to load the profile. Profile creation is handled by the existing Supabase auth trigger. Do not duplicate profile creation from the browser.
8. Send the Supabase access token as Authorization: Bearer <token> through the existing API client. Preserve API base URL VITE_API_BASE_URL and the standard error envelope:
   { "error": { "code": "VALIDATION_ERROR", "message": "The submitted data is invalid.", "details": [] } }
9. Use FastAPI for profile, preferences, property, flatmate, matching, recommendation, verification, admin, and chatbot business operations. Do not use supabase.from(...) from the browser for these business tables.
10. Keep the existing page designs. Replace only the relevant mock data with typed API loading states, empty states, error states, and success states. Do not invent real listings or matches. Any fixtures must remain clearly labeled development-only.
11. Keep admin routes protected by backend authorization. A hidden route or frontend role flag is not security.
12. Do not implement fake compatibility scores, fake Gemini replies, fake verification approvals, or fake production data.
13. Add tests for auth state handling, route guards, token attachment, API error parsing, and mock/live mode separation.
14. Update README and docs with exact setup steps and a list of backend endpoints still pending.

ENVIRONMENT
Frontend .env.local (never commit):
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_DEVELOPMENT_MOCK_MODE=false
VITE_SUPABASE_URL=https://wgnurrgqrxydiwtgzusq.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<copy from the root .env.example or Supabase dashboard>

Backend environment variables belong only in the Python FastAPI host:
SUPABASE_URL=<project URL>
SUPABASE_SECRET_KEY=<create/copy a secret key in Supabase Project Settings > API Keys; server-side only>
GEMINI_API_KEY=<Google AI Studio API key; server-side only>
DATABASE_URL=<optional Postgres connection string if direct SQLAlchemy connectivity is used; server-side only>

SECURITY
- Never put SUPABASE_SECRET_KEY, service_role, DATABASE_URL, or GEMINI_API_KEY in VITE_* variables, browser bundles, GitHub, or client-side code.
- Never ask the user to paste secrets into this prompt.
- No direct DB access from the browser for application data.
- Never trust client-supplied user IDs, roles, verification status, match scores, or admin permissions.
- Preserve RLS and validate ownership/authorization in FastAPI.

DELIVERABLES
- Implement only frontend Phase 2 auth + API integration in this task.
- List files changed and dependencies added.
- Report exact commands run and their results (lint/build/tests).
- Separate verified behavior from untested behavior.
- List all backend tasks still pending.
- Do not begin Phase 3 or add features outside this scope.
- Do not claim a feature is working unless you executed a relevant test.
