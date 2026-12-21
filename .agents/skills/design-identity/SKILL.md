---
name: design-identity
description: >-
  Enforces the Fitness App visual identity (Dual Bento Dark/Light/System theme,
  dynamic accent color tokens with auto-contrast, Plus Jakarta Sans font lock,
  component geometry, and Spanish UI conventions).
  Use whenever creating or modifying screens, components, styles, charts,
  modals, or navigation UI.
---

# Design & Visual Identity (Dual Bento + Dynamic Accent)

Follow this system strictly on every UI change so the app maintains a cohesive, high-contrast fitness identity across Dark Mode, Light Mode, System Mode, and any user-selected accent color.

## 1. Dynamic Color Tokens (`tailwind.config.js` + `ThemeProvider`)

Colors are backed by NativeWind v4 CSS variables (`--color-*`) injected at the root via `vars()` in `src/theme/ThemeProvider.tsx` (and defaulted in `global.css`).

| Role | Token | Dark Default | Light Default | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | `bg-obsidian` | `#0D0E10` | `#F5F6F8` | Screen backgrounds |
| Card surface | `bg-surface` | `#191A1F` | `#FFFFFF` | Default Bento cards |
| Elevated surface | `bg-surface-elevated` | `#22242A` | `#EEF0F4` | Inputs, progress tracks, secondary buttons, nested tiles |
| Border | `border-border-subtle` | `#2A2C34` | `#E2E5EC` | Hairline borders on cards, inputs, dividers |
| Primary accent | `bg-lime-accent` / `border-lime-accent` | `#D2FF57` (user customizable) | `#D2FF57` (user customizable) | Primary CTAs, FAB, highlights, charts, badges |
| Accent pressed | `active:bg-lime-pressed` | Computed (`0.88×`) | Computed (`0.88×`) | Pressed state for primary CTAs |
| Accent foreground | `text-accent-fg` | Same as accent | Auto-darkened (≥4.5:1 vs white) | Accent text/links on card or canvas surfaces |
| Text on accent | `text-on-accent` | Auto (`#0D0E10` or `#FFFFFF`) | Auto (`#0D0E10` or `#FFFFFF`) | Text/icons rendered on top of `bg-lime-accent` buttons/FAB |
| Text primary | `text-text-primary` | `#FFFFFF` | `#111318` | Headings, values, primary labels |
| Text secondary | `text-text-secondary` | `#8E929B` | `#5C616E` | Subtitles, form labels, inactive icons |
| Text muted | `text-text-muted` | `#636770` | `#8A909E` | Placeholders, helper captions |
| Error / Danger | `rose-500` / `dark:text-rose-400` | Tailwind Rose | Tailwind Rose | Validation errors, destructive actions |

### Critical Rules
- **Never** hardcode `#D2FF57`, `#FFFFFF`, `#0D0E10`, or `#8E929B` for icons, `ActivityIndicator`, or SVG strokes — read `colors` from `useAppTheme()`.
- **Never** use raw `text-white` on Bento cards (use `text-text-primary`) or `text-obsidian` on accent buttons (use `text-on-accent`).
- Use `text-accent-fg` (not `text-lime-accent`) for accent text on surfaces so neon colors stay readable in Light Mode.
- **Modals:** React Native `<Modal>` renders outside the root provider `<View>`. Always pass `style={themeVars}` from `useAppTheme()` to the modal's top-level container (already handled inside `BentoModal`).
- Keep semantic colors (water blue, protein sky, carbs amber, danger rose) distinct from the user's accent color.

## 2. Typography Lock (`Plus Jakarta Sans`)

- **Always use `AppText` and `AppTextInput`** from `@/src/components/AppText`. Never import raw `Text` or `TextInput` from `react-native` in screens or feature components.
- **Never set `fontWeight`** (neither `font-bold` class nor `style={{ fontWeight }}`). Use `weight="regular" | "medium" | "semibold" | "bold" | "extrabold"` on `AppText`.
- **Always pass `tabular`** on `AppText` / `AppTextInput` for numbers, calories, macros, weights, percentages, dates, and timers (`fontVariant: ['tabular-nums']`).

## 3. Bento Layout & Customizable Grid

Reuse existing primitives in `src/components/`:
- **`Screen`**: `bg-obsidian`, horizontal padding `px-5`, bottom padding `pb-28` on scrollable screens to clear the floating central FAB.
- **`Card`**: `rounded-3xl p-5` with `variant="default" | "elevated" | "accent"`.
- **`BentoGrid`**: Renders customizable 1/2-column Bento rows using `packBentoRows()` from `src/features/settings/bentoLayout.ts` (auto-expands orphan `half` cards to `full`).
- **`Button`**: Pill shape (`h-14 rounded-full px-6`). Primary CTA = `bg-lime-accent` with `text-on-accent` bold text.
- **`Input`**: `h-[52px] rounded-2xl bg-surface-elevated` with `border-lime-accent` on focus and `border-rose-500` on error.
- **Data visualization**: Reuse `ProgressBar`, `ActivityRings`, `WeightChart`, `DotCalendar`, and `WeeklyBars`.

## 4. UX & Copy Rules

- All user-facing copy must be in **natural Spanish** (concise, motivating, action-oriented).
- Keep primary actions reachable with one thumb; minimize friction when logging meals or water.
- Every empty, loading, and error state must respect the active theme (no jarring flashes).

## 5. Verification Checklist

Before finishing any UI change:
1. Confirm no raw `Text` / `TextInput` or `fontWeight` styles were introduced.
2. Confirm no hardcoded `#D2FF57`, `#FFFFFF`, `#0D0E10`, `text-white`, or `text-obsidian` were introduced on themed surfaces.
3. Confirm all numeric displays use `tabular`.
4. Run `npx tsc --noEmit` and `npm run lint`.
