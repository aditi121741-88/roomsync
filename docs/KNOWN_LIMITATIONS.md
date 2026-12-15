# RoomSync — Known Limitations & Phase 2 Prerequisites

Phase 1 is strictly a frontend foundation. This document explicitly catalogs current limitations and unimplemented behaviors.

---

## 1. Mock Mode & Live API Behavior
- **Default Production Behavior (`VITE_DEVELOPMENT_MOCK_MODE=false`)**: By default, sample fixtures are disabled so production deployments never silently display fake listings or profiles. Without a running FastAPI server at `VITE_API_BASE_URL`, `/explore` and `/flatmates` display real API/network error states, and `/`, `/dashboard`, `/saved`, and `/admin` render non-mock empty states.
- **Local Fixture Mode**: Set `VITE_DEVELOPMENT_MOCK_MODE="true"` (configured in `.env.example`) to preview isolated sample data during local frontend development.

## 2. Authentication & Session Limitations
- **No Real Accounts or Authentication**: `LoginPage`, `RegisterPage`, and `supabaseAuthService` perform client-side Zod validation only. Submitting either form does **not** create a user account, send a verification email, issue an access token, or establish an authenticated session.
- **Unauthenticated Workspace Shells**: Routes such as `/dashboard`, `/profile`, `/preferences`, `/my-listings`, `/saved`, `/matches`, `/recommendations`, `/assistant`, `/verification`, and `/admin` are publicly reachable Phase 1 UI shells and do **not** indicate that a user is logged in. Route guards and RBAC belong to Phase 2.

## 3. Backend, Database, AI & ML Limitations
- **No Database Persistence**: Bookmark actions (`useSavedItems`) persist only in local browser `localStorage` when mock mode is active; preferences validated on `/preferences` are not saved to a database.
- **Static Placeholder Compatibility Scores**: Compatibility percentages shown in mock mode are static fixture numbers, not Scikit-learn model outputs.
- **AI Assistant Shell**: `/assistant` returns a deterministic Phase 1 placeholder notice rather than calling Google Gemini.
- **Verification & Admin Actions**: `/verification` does not upload documents or issue verified badges, and `/admin` is a read-only shell with no moderation mutations.

## 4. Testing Coverage Gap
- Automated headless browser E2E and component-DOM tests (e.g., Playwright, Vitest + Testing Library) are not configured in Phase 1. Only TypeScript compilation, Vite bundling, SSR route rendering, schema checks, and HTTP 200 dev-server checks have been executed.
