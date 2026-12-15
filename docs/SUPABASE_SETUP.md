# RoomSync Supabase Setup

## Provisioned project
- Project: RoomSync
- Project ref: `wgnurrgqrxydiwtgzusq`
- Region: Mumbai (`ap-south-1`)
- Database: PostgreSQL 17
- Project URL: `https://wgnurrgqrxydiwtgzusq.supabase.co`
- Status at provisioning: ACTIVE_HEALTHY

## Database foundation
Migration applied: `001_roomsync_initial_schema_and_security`.

The public schema contains these 18 application tables:
`profiles`, `user_preferences`, `properties`, `property_images`, `property_amenities`, `user_verifications`, `property_verifications`, `flatmate_matches`, `match_feedback`, `saved_properties`, `saved_flatmates`, `enquiries`, `search_history`, `conversations`, `messages`, `notifications`, `reports`, `admin_actions`.

RLS is enabled on all 18 public tables. The private schema contains `user_roles` and a protected `private.is_admin()` helper. Auth signup creates a profile row. Storage buckets created:
- `avatars` (public image reads; owner-scoped writes)
- `property-images` (public image reads; property-owner writes)
- `verification-documents` (private; owner/admin scoped reads)

## Frontend environment
Copy `.env.example` to `.env.local`. The public URL and publishable key are safe for browser use when RLS is enabled. Never put a Supabase secret/service-role key, database password, or Gemini API key in a `VITE_*` variable.

## Backend-only environment
Configure these on the Python FastAPI host (not in Google AI Studio browser code):
- `SUPABASE_URL` = project URL above
- `SUPABASE_SECRET_KEY` = create/copy a Supabase secret key from Project Settings > API Keys (server-side only)
- `GEMINI_API_KEY` = create in Google AI Studio (server-side only)
- `DATABASE_URL` = only if SQLAlchemy needs direct Postgres connectivity; obtain from Supabase Connect > Connection string. Prefer the pooler/appropriate connection mode for the deployment host. Do not commit this value.

Do not expose or paste secrets into GitHub, frontend code, chat, or Google AI Studio prompts. Store backend secrets in the deployment provider's encrypted environment-variable settings.

## Important security/implementation notes
- Supabase browser client is for Auth/session only in this architecture. Call FastAPI for business operations.
- FastAPI must verify Supabase JWTs and derive the user ID from the verified token; never trust a user ID supplied in a request body.
- FastAPI uses the server-side Supabase secret key only where privileged database access is required. Apply ownership checks in the API even when service-role access bypasses RLS.
- Do not allow users to edit admin roles. Add admin/moderator rows to `private.user_roles` only through a trusted operator/admin workflow.
- Review Auth email confirmation, redirect URLs, SMTP, and password policy in Supabase Auth settings before public launch.
- Review the storage path conventions with the backend before implementing upload flows: avatars use `{auth-user-id}/...`; property images use `{property-uuid}/...`; verification docs use `{auth-user-id}/...`.
- Applied remote migrations (verified in Supabase): `20261202071310` — `001_roomsync_initial_schema_and_security`; `20261202071546` — `002_roomsync_permission_hardening`; `20261202071618` — `003_roomsync_linter_hardening`.
- These migrations were applied through the connected Supabase integration. Their full SQL source files are not yet committed. Before using Supabase CLI workflows, run `supabase link --project-ref wgnurrgqrxydiwtgzusq` and `supabase db pull` from a trusted local terminal, review the generated baseline SQL, and commit it. Do not re-apply the pulled baseline to the already-provisioned database.
- Keep all future schema changes as versioned migrations in GitHub and apply them in order.
