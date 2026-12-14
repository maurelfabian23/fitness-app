---
name: design-identity
description: >-
  Enforces the Fitness App visual identity (Dark Bento + Acid Lime theme,
  Plus Jakarta Sans font lock, component geometry, and Spanish UI conventions).
  Use whenever creating or modifying screens, components, styles, charts,
  modals, or navigation UI.
---

# Design & Visual Identity (Dark Bento + Acid Lime)

Follow this system strictly on every UI change so the app maintains a cohesive, high-contrast dark fitness identity.

## 1. Dark-Only Color Tokens (`tailwind.config.js`)

The app is **dark-locked** (`ThemeProvider` forces `'dark'`). Do not add light-mode variants (`dark:` prefixes are unnecessary unless overriding defaults).

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `bg-obsidian` | `#0D0E10` | Screen backgrounds, text on lime buttons |
| Card surface | `bg-surface` | `#191A1F` | Default Bento cards |
| Elevated surface | `bg-surface-elevated` | `#22242A` | Inputs, progress tracks, secondary buttons, nested tiles |
| Border | `border-border-subtle` | `#2A2C34` | Hairline borders on cards, inputs, dividers |
| Primary accent | `bg-lime-accent` / `text-lime-accent` | `#D2FF57` | Primary CTAs, active tab, focus rings, key metrics |
| Accent pressed | `active:bg-lime-pressed` | `#BCEB3F` | Pressed state for primary CTAs |
| Text primary | `text-white` / `text-text-primary` | `#FFFFFF` | Headings, values, primary labels |
| Text secondary | `text-text-secondary` | `#8E929B` | Subtitles, form labels, inactive icons |
| Text muted | `text-text-muted` | `#636770` | Placeholders, helper captions |
| Error / Danger | `rose-400` / `rose-500` | Tailwind Rose | Validation errors, destructive actions |
| Tab bar | `#141519` bg / `#23252C` top border | Inline style | Custom bottom tab bar with central Acid Lime FAB |

## 2. Typography Lock (`Plus Jakarta Sans`)

- **Always use `AppText` and `AppTextInput`** from `@/src/components/AppText`. Never import raw `Text` or `TextInput` from `react-native` in screens or feature components.
- **Never set `fontWeight`** (neither `font-bold` class nor `style={{ fontWeight }}`). Android falls back to the system font when `fontWeight` is combined with static `.ttf` font files. Use `weight="regular" | "medium" | "semibold" | "bold" | "extrabold"` on `AppText`.
- **Always pass `tabular`** on `AppText` / `AppTextInput` for numbers, calories, macros, weights, percentages, dates, and timers (`fontVariant: ['tabular-nums']`).

## 3. Bento Layout & Component Geometry

Reuse existing primitives in `src/components/` before creating new ones:
- **`Screen`**: `bg-obsidian`, horizontal padding `px-5`, bottom padding `pb-28` on scrollable screens to clear the floating central FAB.
- **`Card`**: `rounded-3xl p-5` with `variant="default" | "elevated" | "accent"`. Group related info into clean Bento tiles (`gap-3` or `gap-4`).
- **`Button`**: Pill shape (`h-14 rounded-full px-6`). Primary CTA = `bg-lime-accent` with `text-obsidian` bold text.
- **`Input`**: `h-[52px] rounded-2xl bg-surface-elevated` with `border-lime-accent` on focus and `border-rose-500` on error.
- **Data visualization**: Reuse `ProgressBar`, `ActivityRings`, `DotCalendar`, and `WeeklyBars`. Keep icons crisp with `lucide-react-native`.

## 4. UX & Copy Rules

- All user-facing copy must be in **natural Spanish** (concise, motivating, action-oriented).
- Keep primary actions reachable with one thumb; minimize friction when logging meals or water.
- Every empty, loading, and error state must use the same Dark Bento styling (no raw unstyled text or jarring white flashes).

## 5. Verification Checklist

Before finishing any UI change:
1. Confirm no raw `Text` / `TextInput` or `fontWeight` styles were introduced.
2. Confirm all numeric displays use `tabular`.
3. Run `npx tsc --noEmit` and `npm run lint`.
