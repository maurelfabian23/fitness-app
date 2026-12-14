# Fitness App — Agent Context

Mobile fitness app (Spanish UI) starting with a **hybrid diet & goals module** (flexible macro logging + reusable diet plans, hydration, weight tracking, reminders), structured to plug in a **workouts module** in Phase 2.

## Current Status
- **Completed:** Sprint 1 (Auth, Onboarding + Mifflin-St Jeor calculator, Dark Bento redesign, Supabase schema + RLS + 15 seed foods connected to project `iakjyuwzxeuywyedruuo`).
- **Next:** Sprint 2 (Daily food logging, hydration controls, custom foods, Open Food Facts search, copy yesterday).

## Stack & Commands
- **Runtime:** Expo SDK 58 (`expo ~58.1.3`), React Native `0.88.2`, React `19.3`, TypeScript `~6.0`, Expo Router `~58.1`.
- **UI:** NativeWind v4 (`tailwindcss ^3.4`), `lucide-react-native`, `react-native-svg`.
- **Data:** Supabase (`@supabase/supabase-js`, Postgres 17 + Auth + RLS) + TanStack Query v5 persisted via `AsyncStorage`.

```bash
npx expo install <pkg>   # Always use for Expo/native modules
npx expo start --clear   # Start dev server (Expo Go)
npx tsc --noEmit         # Typecheck (required before finishing)
npm run lint             # ESLint via expo lint (required before finishing)
npx expo-doctor          # Validate SDK & config after dep changes
```

## Project Structure
- `app/` — Expo Router routes **only** (thin screens):
  - `(auth)/`: `login`, `register`, `onboarding`
  - `(tabs)/`: `index` (Hoy), `plans` (Planes), `progress` (Progreso), `profile` (Perfil) + central Acid Lime Quick-Add FAB
- `src/features/` — Domain modules (`auth`, `diet`, `goals`, `reminders`, `workouts` placeholder). Business logic, Supabase queries, and hooks live here.
- `src/components/` — Reusable Dark Bento UI kit (`AppText`, `Screen`, `Card`, `Button`, `Input`, `ProgressBar`, `ActivityRings`, `DotCalendar`, `WeeklyBars`, `SectionHeader`, `SetupBanner`).
- `src/lib/` — Singletons (`supabase.ts`, `queryClient.ts`).
- `src/types/database.ts` — TypeScript types mirroring Postgres tables.
- `supabase/` — `migrations/` and idempotent `seed.sql` (10 RLS-protected tables: `profiles`, `foods`, `custom_meals`, `custom_meal_items`, `diet_plans`, `diet_plan_items`, `daily_logs`, `daily_log_items`, `weight_logs`, `reminders`).

## Non-Negotiable Guardrails
- **Design lock:** Dark-only (`obsidian #0D0E10`, `surface #191A1F`, `lime-accent #D2FF57`). Always use `AppText` / `AppTextInput` (`Plus Jakarta Sans`) with `weight="..."` — **never** raw `Text`/`TextInput` or `fontWeight`. Use `tabular` for all numeric values.
- **Security:** Client uses only `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in untracked `.env`. Every `public` table requires RLS with `to authenticated` and `(select auth.uid())`.
- **Expo Go & CNG:** Keep v1 compatible with Expo Go; never create/edit `ios/` or `android/` manually. Verify Expo SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) instead of relying on memory.

## Workspace Skills (Load Before Relevant Work)
- `.agents/skills/design-identity/SKILL.md` — Dark Bento + Acid Lime UI rules and typography lock.
- `.agents/skills/app-cybersecurity/SKILL.md` — Mobile, API, and Supabase RLS security standards.
- `.agents/skills/app-architecture/SKILL.md` — Modular feature boundaries, TanStack Query, and Expo hygiene.
- `.agents/skills/maintain-agents-md/SKILL.md` — Keep this file concise and synced after milestones or structural changes.
