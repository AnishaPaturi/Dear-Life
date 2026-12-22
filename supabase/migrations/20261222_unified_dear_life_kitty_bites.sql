-- =============================================================================
-- Dear, Life + Kitty Bites — Unified Production Schema Migration
-- Date: 2026-12-22
-- Non-destructive additive migration extending public.profiles and adding
-- canonical nutrition, kitchen, hydration, sleep, fasting, fitness, and
-- notification tables with strict Row-Level Security (RLS).
-- =============================================================================

-- 1. Extend public.profiles with unified nutrition, wellness, privacy & widget prefs
alter table public.profiles
  add column if not exists calorie_goal integer not null default 2000 check (calorie_goal between 800 and 10000),
  add column if not exists protein_goal_g integer not null default 100 check (protein_goal_g between 10 and 500),
  add column if not exists carbs_goal_g integer not null default 225 check (carbs_goal_g between 0 and 1000),
  add column if not exists fat_goal_g integer not null default 65 check (fat_goal_g between 10 and 400),
  add column if not exists fiber_goal_g integer not null default 28 check (fiber_goal_g between 0 and 150),
  add column if not exists dietary_preferences jsonb not null default '{"vegetarian":false,"vegan":false,"glutenFree":false,"dairyFree":false,"allergies":[]}'::jsonb,
  add column if not exists fasting_protocol text not null default '16:8',
  add column if not exists weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lbs')),
  add column if not exists height_cm numeric(5,2) null,
  add column if not exists privacy_settings jsonb not null default '{"aiDataSharing":true,"hideNutritionOnWidgets":false,"hideFinanceOnWidgets":false,"hideWellnessOnWidgets":false}'::jsonb,
  add column if not exists widget_preferences jsonb not null default '{"visibleWidgets":["planner","tasks","habits","water","sleep","focus","nutrition","fasting","finance","reading"],"order":[]}'::jsonb;

-- 2. Public Food Catalogue (read-only for authenticated users)
create table if not exists public.food_catalogue (
  id text primary key,
  name text not null,
  category text not null default 'General',
  aliases text[] not null default '{}',
  serving_size_g numeric(8,2) not null default 100,
  serving_label text not null default '100g',
  calories numeric(8,2) not null default 0,
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  fiber_g numeric(8,2) null,
  sugar_g numeric(8,2) null,
  sodium_mg numeric(8,2) null,
  micros jsonb not null default '{}'::jsonb,
  barcode text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_food_catalogue_name on public.food_catalogue using gin (to_tsvector('english', name));
create index if not exists idx_food_catalogue_barcode on public.food_catalogue (barcode) where barcode is not null;

alter table public.food_catalogue enable row level security;
revoke all on public.food_catalogue from anon;
grant select on public.food_catalogue to authenticated;

drop policy if exists food_catalogue_read on public.food_catalogue;
create policy food_catalogue_read on public.food_catalogue
  for select to authenticated using (true);

-- 3. Custom Foods (User-owned)
create table if not exists public.custom_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Custom',
  serving_size_g numeric(8,2) not null default 100,
  serving_label text not null default '1 serving',
  calories numeric(8,2) not null default 0,
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  fiber_g numeric(8,2) null,
  sugar_g numeric(8,2) null,
  sodium_mg numeric(8,2) null,
  micros jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_custom_foods_user on public.custom_foods (user_id, updated_at desc);
alter table public.custom_foods enable row level security;
revoke all on public.custom_foods from anon;
grant select, insert, update, delete on public.custom_foods to authenticated;
drop policy if exists custom_foods_owner on public.custom_foods;
create policy custom_foods_owner on public.custom_foods
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Food Logs (User-owned, canonical diary)
create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_date date not null,
  meal_slot text not null check (meal_slot in ('breakfast', 'lunch', 'dinner', 'snacks', 'custom')),
  food_id text null,
  food_name text not null,
  quantity numeric(8,3) not null default 1,
  unit text not null default 'serving',
  calories numeric(8,2) not null default 0,
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  fiber_g numeric(8,2) null,
  sugar_g numeric(8,2) null,
  sodium_mg numeric(8,2) null,
  micros jsonb not null default '{}'::jsonb,
  source_type text not null default 'database' check (source_type in ('measured', 'database', 'ai_estimated')),
  logged_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_food_logs_user_date on public.food_logs (user_id, logged_date desc);
alter table public.food_logs enable row level security;
revoke all on public.food_logs from anon;
grant select, insert, update, delete on public.food_logs to authenticated;
drop policy if exists food_logs_owner on public.food_logs;
create policy food_logs_owner on public.food_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Recipes, Saved Meals, Meal Plans, Pantry, Grocery
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  servings integer not null default 1 check (servings >= 1),
  ingredients jsonb not null default '[]'::jsonb,
  instructions text not null default '',
  nutrition_per_serving jsonb not null default '{}'::jsonb,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

alter table public.recipes enable row level security;
revoke all on public.recipes from anon;
grant select, insert, update, delete on public.recipes to authenticated;
drop policy if exists recipes_owner on public.recipes;
create policy recipes_owner on public.recipes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  meal_slot text not null check (meal_slot in ('breakfast', 'lunch', 'dinner', 'snacks')),
  title text not null,
  recipe_id uuid null references public.recipes(id) on delete set null,
  calories numeric(8,2) null,
  is_consumed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_meal_plans_user_date on public.meal_plans (user_id, plan_date);
alter table public.meal_plans enable row level security;
revoke all on public.meal_plans from anon;
grant select, insert, update, delete on public.meal_plans to authenticated;
drop policy if exists meal_plans_owner on public.meal_plans;
create policy meal_plans_owner on public.meal_plans
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity text not null default '1',
  category text not null default 'Pantry',
  expires_at date null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

alter table public.pantry_items enable row level security;
revoke all on public.pantry_items from anon;
grant select, insert, update, delete on public.pantry_items to authenticated;
drop policy if exists pantry_items_owner on public.pantry_items;
create policy pantry_items_owner on public.pantry_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity text not null default '1',
  category text not null default 'Produce',
  is_checked boolean not null default false,
  estimated_cost_minor integer null,
  linked_transaction_id text null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

alter table public.grocery_items enable row level security;
revoke all on public.grocery_items from anon;
grant select, insert, update, delete on public.grocery_items to authenticated;
drop policy if exists grocery_items_owner on public.grocery_items;
create policy grocery_items_owner on public.grocery_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Canonical Hydration, Sleep, Fasting, Workouts & Body Measurements
create table if not exists public.hydration_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  logged_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_hydration_logs_user_time on public.hydration_logs (user_id, logged_at desc);
alter table public.hydration_logs enable row level security;
revoke all on public.hydration_logs from anon;
grant select, insert, update, delete on public.hydration_logs to authenticated;
drop policy if exists hydration_logs_owner on public.hydration_logs;
create policy hydration_logs_owner on public.hydration_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.sleep_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wake_date date not null,
  bedtime_minutes integer not null check (bedtime_minutes between 0 and 1439),
  wake_minutes integer not null check (wake_minutes between 0 and 1439),
  duration_minutes integer not null check (duration_minutes between 0 and 1440),
  quality smallint not null check (quality between 1 and 5),
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  unique (user_id, wake_date)
);

alter table public.sleep_records enable row level security;
revoke all on public.sleep_records from anon;
grant select, insert, update, delete on public.sleep_records to authenticated;
drop policy if exists sleep_records_owner on public.sleep_records;
create policy sleep_records_owner on public.sleep_records
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.fasting_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  protocol text not null default '16:8',
  target_hours numeric(4,2) not null default 16,
  started_at timestamptz not null,
  paused_at timestamptz null,
  accumulated_paused_ms bigint not null default 0,
  ended_at timestamptz null,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'cancelled')),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_fasting_sessions_user on public.fasting_sessions (user_id, started_at desc);
alter table public.fasting_sessions enable row level security;
revoke all on public.fasting_sessions from anon;
grant select, insert, update, delete on public.fasting_sessions to authenticated;
drop policy if exists fasting_sessions_owner on public.fasting_sessions;
create policy fasting_sessions_owner on public.fasting_sessions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  measured_date date not null,
  weight_kg numeric(5,2) null,
  body_fat_pct numeric(4,1) null,
  waist_cm numeric(5,1) null,
  chest_cm numeric(5,1) null,
  hips_cm numeric(5,1) null,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_body_measurements_user on public.body_measurements (user_id, measured_date desc);
alter table public.body_measurements enable row level security;
revoke all on public.body_measurements from anon;
grant select, insert, update, delete on public.body_measurements to authenticated;
drop policy if exists body_measurements_owner on public.body_measurements;
create policy body_measurements_owner on public.body_measurements
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
