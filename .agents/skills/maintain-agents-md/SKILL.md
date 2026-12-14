---
name: maintain-agents-md
description: >-
  Keeps the root AGENTS.md file accurate, concise, and up to date as the
  Fitness App evolves. Use after completing any milestone, adding a feature
  module, changing routes, updating dependencies/scripts, modifying design
  tokens, or applying database schema changes.
---

# Maintain `AGENTS.md` (Concise Project Context)

`AGENTS.md` is the fast-load context map for every agent session. It must stay **short, accurate, and high-signal** (target **60–100 lines max**).

## When to Update `AGENTS.md`

Update `AGENTS.md` at the end of a task whenever any of the following changed:
1. **Stack or scripts**: Expo SDK version, major libraries, or `package.json` scripts.
2. **Routes or modules**: New route groups/screens in `app/` or new feature domains in `src/features/`.
3. **Design tokens or UI rules**: Changes to theme lock, font lock, or core tokens in `tailwind.config.js`.
4. **Database / Supabase**: New tables, project ref changes, or required `.env` variables.
5. **Project status / current sprint**: Completed sprint milestones or active phase.

## Authoring Rules

- **Keep it scannable**: Use compact bullet lists and tables, not long prose paragraphs.
- **Do not duplicate skills**: Reference `.agents/skills/` by name for deep rules (design, security, architecture) instead of copying their contents into `AGENTS.md`.
- **Facts only**: Every file path, command, table name, and token listed in `AGENTS.md` must match the actual repository state. Remove obsolete notes immediately.
- **Required sections**:
  1. Project summary & active status (current sprint/phase)
  2. Stack & Commands (`expo install`, `start`, `lint`, `tsc`, `expo-doctor`)
  3. Architecture & Route Map (`app/`, `src/features/`, `src/components/`, `supabase/`)
  4. Core Guardrails (Design lock, Security/RLS, Expo Go rules)
  5. Workspace Skills index (pointers to `.agents/skills/*`)

## Verification

After updating `AGENTS.md`:
- Verify line count stays concise (~60–100 lines).
- Spot-check that all referenced paths and scripts exist in the repo.
