-- Initial schema for Fitness App (Diet, Goals, Weight, Reminders)
-- Follows Supabase Postgres best practices:
-- - Explicit indexes on all foreign keys and RLS filter columns
-- - RLS policies wrap auth.uid() in (select auth.uid()) for single-eval caching
-- - Security definer trigger functions isolate search_path

-- =============================================================================
-- 1. Tables
-- =============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  sex text check (sex in ('male', 'female')),
  birth_date date,
  height_cm numeric(5,2) check (height_cm is null or height_cm > 0),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal_type text check (goal_type in ('lose', 'maintain', 'gain')),
  kcal_target integer check (kcal_target is null or kcal_target > 0),
  protein_target_g integer check (protein_target_g is null or protein_target_g >= 0),
  carbs_target_g integer check (carbs_target_g is null or carbs_target_g >= 0),
  fat_target_g integer check (fat_target_g is null or fat_target_g >= 0),
  water_target_ml integer not null default 2500 check (water_target_ml > 0),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  source text not null default 'user' check (source in ('user', 'seed', 'open_food_facts')),
  external_id text,
  name text not null,
  brand text,
  serving_size_g numeric(8,2) not null default 100 check (serving_size_g > 0),
  serving_label text not null default '100g',
  kcal numeric(8,2) not null check (kcal >= 0),
  protein_g numeric(8,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(8,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(8,2) not null default 0 check (fat_g >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_meal_items (
  id uuid primary key default gen_random_uuid(),
  custom_meal_id uuid not null references public.custom_meals(id) on delete cascade,
  food_id uuid not null references public.foods(id) on delete cascade,
  quantity_g numeric(8,2) not null check (quantity_g > 0)
);

create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.diet_plan_items (
  id uuid primary key default gen_random_uuid(),
  diet_plan_id uuid not null references public.diet_plans(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_id uuid references public.foods(id) on delete cascade,
  custom_meal_id uuid references public.custom_meals(id) on delete cascade,
  quantity_g numeric(8,2) not null check (quantity_g > 0),
  constraint diet_plan_items_single_source_chk check (
    (food_id is not null)::int + (custom_meal_id is not null)::int = 1
  )
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  water_ml integer not null default 0 check (water_ml >= 0),
  applied_plan_id uuid references public.diet_plans(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_logs_user_date_uniq unique (user_id, log_date)
);

create table if not exists public.daily_log_items (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_id uuid references public.foods(id) on delete set null,
  name_snapshot text not null,
  quantity_g numeric(8,2) not null check (quantity_g > 0),
  kcal numeric(8,2) not null check (kcal >= 0),
  protein_g numeric(8,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(8,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(8,2) not null default 0 check (fat_g >= 0),
  is_completed boolean not null default true,
  logged_at timestamptz not null default now()
);

create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  weight_kg numeric(5,2) not null check (weight_kg > 0),
  notes text,
  created_at timestamptz not null default now(),
  constraint weight_logs_user_date_uniq unique (user_id, log_date)
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('meal', 'water', 'weight', 'workout')),
  title text not null,
  time_local text not null check (time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  days_of_week smallint[] not null default '{1,2,3,4,5,6,7}',
  is_enabled boolean not null default true,
  local_notification_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 2. Indexes (all foreign keys & RLS / query paths)
-- =============================================================================

create index if not exists foods_user_id_idx on public.foods (user_id);
create index if not exists foods_external_id_idx on public.foods (external_id) where external_id is not null;
create unique index if not exists foods_seed_external_id_uniq on public.foods (external_id) where user_id is null and external_id is not null;

create index if not exists custom_meals_user_id_idx on public.custom_meals (user_id);
create index if not exists custom_meal_items_custom_meal_id_idx on public.custom_meal_items (custom_meal_id);
create index if not exists custom_meal_items_food_id_idx on public.custom_meal_items (food_id);

create index if not exists diet_plans_user_id_idx on public.diet_plans (user_id);
create index if not exists diet_plan_items_diet_plan_id_idx on public.diet_plan_items (diet_plan_id);
create index if not exists diet_plan_items_food_id_idx on public.diet_plan_items (food_id) where food_id is not null;
create index if not exists diet_plan_items_custom_meal_id_idx on public.diet_plan_items (custom_meal_id) where custom_meal_id is not null;

create index if not exists daily_logs_applied_plan_id_idx on public.daily_logs (applied_plan_id) where applied_plan_id is not null;
create index if not exists daily_log_items_daily_log_id_idx on public.daily_log_items (daily_log_id);
create index if not exists daily_log_items_food_id_idx on public.daily_log_items (food_id) where food_id is not null;

create index if not exists reminders_user_id_idx on public.reminders (user_id);

-- =============================================================================
-- 3. Triggers (updated_at & auto-profile creation)
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_foods_updated_at on public.foods;
create trigger set_foods_updated_at
  before update on public.foods
  for each row execute function public.set_updated_at();

drop trigger if exists set_custom_meals_updated_at on public.custom_meals;
create trigger set_custom_meals_updated_at
  before update on public.custom_meals
  for each row execute function public.set_updated_at();

drop trigger if exists set_diet_plans_updated_at on public.diet_plans;
create trigger set_diet_plans_updated_at
  before update on public.diet_plans
  for each row execute function public.set_updated_at();

drop trigger if exists set_daily_logs_updated_at on public.daily_logs;
create trigger set_daily_logs_updated_at
  before update on public.daily_logs
  for each row execute function public.set_updated_at();

drop trigger if exists set_reminders_updated_at on public.reminders;
create trigger set_reminders_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 4. Row Level Security (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.foods enable row level security;
alter table public.custom_meals enable row level security;
alter table public.custom_meal_items enable row level security;
alter table public.diet_plans enable row level security;
alter table public.diet_plan_items enable row level security;
alter table public.daily_logs enable row level security;
alter table public.daily_log_items enable row level security;
alter table public.weight_logs enable row level security;
alter table public.reminders enable row level security;

-- profiles
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy profiles_delete_own on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- foods (global seed foods have user_id is null; user foods belong to owner)
create policy foods_select_accessible on public.foods
  for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));

create policy foods_insert_own on public.foods
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy foods_update_own on public.foods
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy foods_delete_own on public.foods
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- custom_meals
create policy custom_meals_select_own on public.custom_meals
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy custom_meals_insert_own on public.custom_meals
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy custom_meals_update_own on public.custom_meals
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy custom_meals_delete_own on public.custom_meals
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- custom_meal_items
create policy custom_meal_items_select_own on public.custom_meal_items
  for select to authenticated
  using (
    exists (
      select 1 from public.custom_meals m
      where m.id = custom_meal_id and m.user_id = (select auth.uid())
    )
  );

create policy custom_meal_items_insert_own on public.custom_meal_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.custom_meals m
      where m.id = custom_meal_id and m.user_id = (select auth.uid())
    )
  );

create policy custom_meal_items_update_own on public.custom_meal_items
  for update to authenticated
  using (
    exists (
      select 1 from public.custom_meals m
      where m.id = custom_meal_id and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.custom_meals m
      where m.id = custom_meal_id and m.user_id = (select auth.uid())
    )
  );

create policy custom_meal_items_delete_own on public.custom_meal_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.custom_meals m
      where m.id = custom_meal_id and m.user_id = (select auth.uid())
    )
  );

-- diet_plans
create policy diet_plans_select_own on public.diet_plans
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy diet_plans_insert_own on public.diet_plans
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy diet_plans_update_own on public.diet_plans
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy diet_plans_delete_own on public.diet_plans
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- diet_plan_items
create policy diet_plan_items_select_own on public.diet_plan_items
  for select to authenticated
  using (
    exists (
      select 1 from public.diet_plans p
      where p.id = diet_plan_id and p.user_id = (select auth.uid())
    )
  );

create policy diet_plan_items_insert_own on public.diet_plan_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.diet_plans p
      where p.id = diet_plan_id and p.user_id = (select auth.uid())
    )
  );

create policy diet_plan_items_update_own on public.diet_plan_items
  for update to authenticated
  using (
    exists (
      select 1 from public.diet_plans p
      where p.id = diet_plan_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.diet_plans p
      where p.id = diet_plan_id and p.user_id = (select auth.uid())
    )
  );

create policy diet_plan_items_delete_own on public.diet_plan_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.diet_plans p
      where p.id = diet_plan_id and p.user_id = (select auth.uid())
    )
  );

-- daily_logs
create policy daily_logs_select_own on public.daily_logs
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy daily_logs_insert_own on public.daily_logs
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy daily_logs_update_own on public.daily_logs
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy daily_logs_delete_own on public.daily_logs
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- daily_log_items
create policy daily_log_items_select_own on public.daily_log_items
  for select to authenticated
  using (
    exists (
      select 1 from public.daily_logs d
      where d.id = daily_log_id and d.user_id = (select auth.uid())
    )
  );

create policy daily_log_items_insert_own on public.daily_log_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.daily_logs d
      where d.id = daily_log_id and d.user_id = (select auth.uid())
    )
  );

create policy daily_log_items_update_own on public.daily_log_items
  for update to authenticated
  using (
    exists (
      select 1 from public.daily_logs d
      where d.id = daily_log_id and d.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.daily_logs d
      where d.id = daily_log_id and d.user_id = (select auth.uid())
    )
  );

create policy daily_log_items_delete_own on public.daily_log_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.daily_logs d
      where d.id = daily_log_id and d.user_id = (select auth.uid())
    )
  );

-- weight_logs
create policy weight_logs_select_own on public.weight_logs
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy weight_logs_insert_own on public.weight_logs
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy weight_logs_update_own on public.weight_logs
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy weight_logs_delete_own on public.weight_logs
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- reminders
create policy reminders_select_own on public.reminders
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy reminders_insert_own on public.reminders
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy reminders_update_own on public.reminders
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy reminders_delete_own on public.reminders
  for delete to authenticated
  using (user_id = (select auth.uid()));
