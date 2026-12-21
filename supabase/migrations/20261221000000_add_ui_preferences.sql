-- Add ui_preferences JSONB column to public.profiles for cross-device theme,
-- accent color, and customizable Bento dashboard layouts.
-- Existing RLS policies on public.profiles already allow authenticated users
-- to read and update their own row via (select auth.uid()) = id.

alter table public.profiles
  add column if not exists ui_preferences jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_ui_preferences_is_object'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_ui_preferences_is_object
      check (jsonb_typeof(ui_preferences) = 'object');
  end if;
end $$;
