---
name: app-cybersecurity
description: >-
  Enforces mobile, API, and Supabase Postgres security best practices for the
  Fitness App. Use when touching authentication, environment variables,
  Supabase queries, database migrations, RLS policies, triggers, or external
  API integrations (e.g., Open Food Facts).
---

# App & Supabase Cybersecurity Standards

Apply these controls on every backend, auth, data-access, or external-API change.

## 1. Secrets & Client Exposure

- **Client keys only**: The Expo app may only read `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`, with legacy anon fallback).
- **Never expose privileged keys**: Never place `service_role`, `sb_secret_...`, DB passwords, or third-party private API keys in `EXPO_PUBLIC_*`, source code, or git commits.
- **Keep `.env` untracked**: Verify `.env` remains in `.gitignore` and only commit `.env.example` with placeholders.

## 2. Supabase Database & RLS Rules

- **RLS mandatory on every table in `public`**: Never create a table in an exposed schema without `alter table ... enable row level security`.
- **Role + ownership predicate**: Every policy must target `to authenticated` (never deprecated `auth.role()`) and filter by `(select auth.uid())` wrapped in a `SELECT` for single-eval caching.
- **Both `USING` and `WITH CHECK` on `UPDATE`**: Always enforce ownership in both clauses so a user cannot reassign `user_id` to another account.
- **Child tables**: Verify parent ownership via `exists (select 1 from public.<parent> p where p.id = <fk> and p.user_id = (select auth.uid()))` with indexes on all foreign keys.
- **No `user_metadata` for authorization**: Never base RLS or privilege checks on `raw_user_meta_data` / `user_metadata` (it is user-editable).
- **`SECURITY DEFINER` hardening**: Avoid `SECURITY DEFINER` unless strictly required (e.g., `auth.users` trigger). Always add `set search_path = ''` and `revoke execute on function ... from public, anon, authenticated`.

## 3. Auth, Sessions & Data Validation

- **Clean logout**: `signOut()` must clear Supabase session AND reset `queryClient.clear()` so cached user data never leaks to another account on the same device.
- **Validate all inputs before persisting**: Enforce numeric bounds (kcal, macros, grams, weight, height, water) in both client forms and Postgres `CHECK` constraints.
- **Untrusted external APIs (Open Food Facts, etc.)**: Treat all external API responses as untrusted. Sanitize strings, clamp/validate numeric nutritional fields, handle timeouts/errors gracefully, and never interpolate raw API data into SQL or `dangerouslySetInnerHTML`.
- **Safe error messages**: Show clear Spanish messages to users without leaking raw stack traces, SQL errors, or internal IDs.

## 4. Verification Checklist

1. After any migration or RLS change, run Supabase security advisors (`get_advisors` type `security`) and resolve all findings.
2. Confirm no secrets or `.env` files are staged (`git status` / `git diff`).
3. Run `npx tsc --noEmit` and `npm run lint`.
