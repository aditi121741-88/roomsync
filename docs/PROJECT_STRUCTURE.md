# RoomSync — Project Structure (Phase 1)

This document defines the directory layout and module responsibilities of the RoomSync frontend foundation.

## Top-Level Files

- `index.html` — Vite HTML entry point with synchronized RoomSync metadata and Google Fonts (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`).
- `package.json` — Strictly scoped frontend dependencies (React, TypeScript, Vite, Tailwind CSS v4, Radix/shadcn primitives, React Router, TanStack Query, React Hook Form, Zod, Lucide React).
- `tsconfig.json` — Strict TypeScript compiler configuration (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) with `@/* -> ./src/*` path alias.
- `vite.config.ts` — Vite bundler config with `@tailwindcss/vite` and production asset copying for `src/assets/`.
- `components.json` — shadcn/ui registry configuration (`new-york`, Tailwind CSS v4 variables).
- `.env.example` — Template for `VITE_API_BASE_URL`, `VITE_DEVELOPMENT_MOCK_MODE`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## `src/` Directory Breakdown

```text
src/
  app/            # Root RoomSyncApp provider shell (QueryClient, ErrorBoundary, BrowserRouter) & route map
  assets/images/  # Local architectural & co-living photographic assets generated for Phase 1
  components/
    ai/           # Reusable AI assistant shell components (AssistantMessageList, AssistantPromptInput)
    common/       # Cross-cutting primitives (ErrorBoundary, EmptyState, LoadingSkeletons, ConfirmDialog, SafeImage, DevelopmentModeBanner)
    flatmate/     # FlatmateCard and FlatmateDetailDialog
    layout/       # PublicLayout and DashboardLayout
    navigation/   # Navbar (Top Bar Contract + mobile drawer), Footer, DashboardSidebar
    property/     # PropertyCard and PropertyDetailDialog
    ui/           # shadcn/ui components (Button, Card, Dialog, Input, Label, Select, Tabs, Textarea, primitives)
  constants/      # Typed runtime environment parser (env.ts) and route definitions (routes.ts)
  features/       # Feature-domain modules (admin, auth, chatbot, flatmates, matching, profile, properties, recommendations, verification)
  hooks/          # TanStack Query hooks (usePropertiesQuery, useFlatmatesQuery) and local Phase 1 bookmark state (useSavedItems)
  lib/            # Shared class-name merge utility (cn)
  pages/
    admin/        # AdminDashboardPage
    assistant/    # AssistantPage
    auth/         # LoginPage, RegisterPage
    dashboard/    # DashboardPage, PreferencesPage, ProfilePage, RecommendationsPage, VerificationPage
    flatmates/    # MatchesPage
    properties/   # MyListingsPage, SavedPage
    public/       # LandingPage, ExplorePage, FlatmatesPage, AboutPage, NotFoundPage
  schemas/        # Zod schemas for auth and lifestyle preference validation
  services/
    api/          # RoomSyncApiClient (/api/v1), isolated Phase 1 fixtures, properties & flatmates service adapters
    auth/         # SupabaseAuthBoundary token provider & configuration checker
  styles/         # CSS custom properties for the RoomSync navy/blue/teal design system
  types/          # Strict TypeScript contracts for API responses and domain models
  utils/          # Currency (INR) and enum label formatters
```

## Architectural Boundaries

1. **No Frontend Business Backend**: Express, Node API routes, and Firestore are intentionally excluded. All business logic targets the separate Python FastAPI service at `VITE_API_BASE_URL` (`/api/v1`).
2. **No Frontend AI Keys**: Gemini API calls are deferred to FastAPI in Phase 2 (`src/components/ai/` and `src/features/chatbot/` render a Phase 1 UI shell only).
3. **Isolated Mock Fixtures**: `src/services/api/fixtures.ts` is only queried when `VITE_DEVELOPMENT_MOCK_MODE=true`. When disabled, API errors surface directly without fallback.
