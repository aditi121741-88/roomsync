# Supabase migrations

The RoomSync database currently has three migrations applied remotely:

| Version | Migration |
|---|---|
| 20261202071310 | 001_roomsync_initial_schema_and_security |
| 20261202071546 | 002_roomsync_permission_hardening |
| 20261202071618 | 003_roomsync_linter_hardening |

These were applied through the connected Supabase project integration. Their full SQL source has not yet been committed to this repository. Before using Supabase CLI for future migration development, link the project and pull the current remote schema into a local baseline migration:

```bash
supabase login
supabase link --project-ref wgnurrgqrxydiwtgzusq
supabase db pull
```

Review the generated SQL carefully and commit it. Do not apply the pulled baseline again to the already-provisioned remote database. After baseline synchronization, create new changes with `supabase migration new <name>`, test locally, and apply/push migrations in a controlled sequence.

Never commit database passwords, Supabase secret keys, service-role keys, or Gemini API keys.
