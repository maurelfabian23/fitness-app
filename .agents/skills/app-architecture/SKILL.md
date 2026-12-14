---
name: app-architecture
description: >-
  Guides the modular feature-first architecture, Expo Router conventions,
  TanStack Query caching, and Supabase data patterns for the Fitness App.
  Use when adding features, screens, hooks, services, database types, or
  installing new packages.
---

# Application Architecture & Development Structure

Maintain clean separation of concerns so new modules (especially Sprint 2–4 diet features and Phase 2 workouts) plug in without refactoring.

## 1. Directory Boundaries

- **`app/` (Expo Router routes ONLY)**: Thin screen files and `_layout.tsx` navigators. Do not put Supabase queries, complex calculations, or business logic directly inside `app/`.
- **`src/features/<domain>/`**: Self-contained feature modules (`auth`, `diet`, `goals`, `reminders`, `workouts`). Each feature owns its own:
  - `api.ts` / `services/` (Supabase & external API calls)
  - `hooks/` (`useQuery` / `useMutation` wrappers)
  - `components/` (feature-specific UI)
  - `types.ts` and pure domain logic (e.g., `calculator.ts`)
- **`src/components/`**: Pure, domain-agnostic UI primitives (`AppText`, `Screen`, `Card`, `Button`, `Input`, `ProgressBar`, charts).
- **`src/lib/`**: Shared singletons (`supabase.ts`, `queryClient.ts`, `openFoodFacts.ts`, `notifications.ts`).
- **`src/types/database.ts`**: Canonical TypeScript interfaces matching the Postgres schema.
- **`supabase/migrations/` & `supabase/seed.sql`**: Versioned SQL migrations and idempotent seed data kept in sync with the remote Supabase project.

## 2. Data Fetching & State Rules

- **Server state**: Always use **TanStack Query** (`queryClient` with `AsyncStorage` persistence) for Supabase and Open Food Facts data. Define consistent query keys per feature (e.g., `['daily-log', userId, date]`, `['foods', query]`).
- **Mutations**: Invalidate affected query keys (or apply optimistic updates with rollback on error) immediately after writes.
- **Snapshots for history**: When logging consumed food in `daily_log_items`, always store `name_snapshot` and calculated macros at log time so historical logs never mutate if a food is edited later.
- **Pure logic testable in Node**: Keep calculators, nutrition scaling, and date helpers as pure TypeScript functions free of React Native imports so they can be verified directly with Node.

## 3. Expo & Dependency Hygiene

- Always install Expo/native modules via `npx expo install <pkg>` to keep SDK 58 compatibility.
- Keep v1 **Expo Go compatible** unless explicitly transitioning to a Development Build (do not add native-only libraries silently).
- Never create or hand-edit `ios/` or `android/` folders (Continuous Native Generation via `app.json`).
- Use the `@/` path alias for imports across `src/`.

## 4. Verification Before Finishing Any Feature

1. `npx tsc --noEmit` — zero TypeScript errors.
2. `npm run lint` (`npx expo lint`) — zero lint errors.
3. Run pure unit checks via Node for any new calculation/transform logic.
4. `npx expo-doctor` whenever dependencies or `app.json` change.
