# Fitness App — Agent Context

Mobile fitness app (Spanish UI) starting with a **hybrid diet & goals module** (flexible macro logging + reusable diet plans, hydration, weight tracking, reminders), structured to plug in a **workouts module** in Phase 2.

## Current Status
- **Completed (v1 Diet & Goals MVP — Sprints 1–4 + AI Photo Scanner + Settings & Dynamic Bento):** Auth + Onboarding (Mifflin-St Jeor), Dual Bento theme (Dark/Light/System + customizable accent with auto-contrast), customizable Bento Grid (`Hoy` and `Progreso`), `/settings` screen with hybrid `AsyncStorage` + Supabase (`profiles.ui_preferences`) persistence, Supabase schema + RLS + seed (`iakjyuwzxeuywyedruuo`), live Hoy dashboard + food catalog/Open Food Facts/copy yesterday, custom meals + diet plans + apply plan to Hoy, weight trend charts + adherence calendar/weekly bars, local reminders (`expo-notifications`), and AI meal photo scanner (`scan-food-photo` Edge Function -> Gemini 3.5 Flash-Lite).
- **Next:** v1.1 (Development Build, barcode scanner, Google Sign-In) or Phase 2 (Workouts module in `src/features/workouts/`).

## Stack & Commands
- **Runtime:** Expo SDK 58 (`expo ~58.1.3`), React Native `0.88.2`, React `19.3`, TypeScript `~6.0`, Expo Router `~58.1`.
- **UI:** NativeWind v4 (`tailwindcss ^3.4`), `lucide-react-native`, `react-native-svg`.
- **Data & AI:** Supabase (`@supabase/supabase-js`, Postgres 17 + Auth + RLS + Edge Functions) + TanStack Query v5 persisted via `AsyncStorage` + `expo-image-picker` / `expo-image-manipulator` -> Gemini 3.5 Flash-Lite (`scan-food-photo`).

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
  - `food/`: `add` (catalog, custom meals, Open Food Facts search, custom food creation), `scan` (AI photo scanner -> daily log / custom meal / diet plan)
  - `plans/[id]`, `meals/[id]` (diet plan & custom meal editors)
  - `reminders` (local reminders CRUD + `expo-notifications` scheduling)
  - `settings` (theme mode, accent color presets/HEX, customizable Bento grid for Hoy/Progreso)
- `src/features/` — Domain modules (`auth`, `diet`, `goals`, `reminders`, `settings`, `workouts` placeholder). Business logic, Supabase queries, and hooks live here.
- `src/components/` — Reusable Bento UI kit (`AppText`, `Screen`, `Card`, `BentoGrid`, `BentoModal`, `Button`, `Input`, `ProgressBar`, `ActivityRings`, `DotCalendar`, `WeeklyBars`, `WeightChart`, `SectionHeader`, `SetupBanner`).
- `src/lib/` — Singletons & API clients (`supabase.ts`, `queryClient.ts`, `openFoodFacts.ts`, `notifications.ts`).
- `src/types/database.ts` — TypeScript types mirroring Postgres tables.
- `supabase/` — `migrations/`, idempotent `seed.sql` (10 RLS-protected tables: `profiles`, `foods`, `custom_meals`, `custom_meal_items`, `diet_plans`, `diet_plan_items`, `daily_logs`, `daily_log_items`, `weight_logs`, `reminders`), and `functions/scan-food-photo` (JWT-verified Edge Function calling Gemini 3.5 Flash-Lite with `GEMINI_API_KEY` server secret).

## Non-Negotiable Guardrails
- **Design tokens:** Dual Bento theme (`dark` / `light` / `system`) with dynamic accent CSS vars (`bg-obsidian`, `bg-surface`, `bg-surface-elevated`, `border-border-subtle`, `bg-lime-accent`, `text-text-primary`, `text-accent-fg`, `text-on-accent`). Always use `useAppTheme()` for SVG/icon/nav hex colors (never hardcode `#D2FF57`, `#FFFFFF`, or `#0D0E10` in UI). Apply `style={themeVars}` inside any React Native `<Modal>`. Always use `AppText` / `AppTextInput` (`Plus Jakarta Sans`) with `weight="..."` — **never** raw `Text`/`TextInput` or `fontWeight`. Use `tabular` for all numeric values.
- **Security:** Client uses only `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in untracked `.env`. Every `public` table requires RLS with `to authenticated` and `(select auth.uid())`.
- **Expo Go & CNG:** Keep v1 compatible with Expo Go; never create/edit `ios/` or `android/` manually. Verify Expo SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) instead of relying on memory.

## Workspace Skills (Load Before Relevant Work)
- `.agents/skills/design-identity/SKILL.md` — Dark Bento + Acid Lime UI rules and typography lock.
- `.agents/skills/app-cybersecurity/SKILL.md` — Mobile, API, and Supabase RLS security standards.
- `.agents/skills/app-architecture/SKILL.md` — Modular feature boundaries, TanStack Query, and Expo hygiene.
- `.agents/skills/maintain-agents-md/SKILL.md` — Keep this file concise and synced after milestones or structural changes.
