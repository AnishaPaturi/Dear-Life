-- =============================================================================
-- Dear, Life — Additive Production Migration (Non-Destructive)
-- Target: Existing Supabase project (preserves all rows in public.journal_records)
-- Date: 2026-12-21
-- =============================================================================

-- 1. Ensure baseline table exists (no-op on existing project)
create table if not exists public.journal_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_key text not null,
  payload jsonb not null,
  primary key (user_id, record_key)
);

-- 2. Additive sync metadata columns on public.journal_records (safe for existing rows)
alter table public.journal_records
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists client_updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz null,
  add column if not exists schema_version integer not null default 1;

create index if not exists idx_journal_records_user_updated
  on public.journal_records (user_id, updated_at desc);

create index if not exists idx_journal_records_user_key_prefix
  on public.journal_records (user_id, record_key text_pattern_ops);

-- Trigger to keep updated_at accurate on every write
create or replace function public.set_updated_at()
returns trigger
language plpgsql set search_path = pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace trigger trg_journal_records_updated_at
  before update on public.journal_records
  for each row execute function public.set_updated_at();

alter table public.journal_records enable row level security;
revoke all on public.journal_records from anon;
grant select, insert, update, delete on public.journal_records to authenticated;

alter policy journal_owner on public.journal_records to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 3. User profiles & preferences (mirrors settings without exposing secrets)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  theme text not null default 'day' check (theme in ('day', 'night')),
  environment_override text not null default 'auto' check (environment_override in ('auto', 'morning', 'day', 'evening', 'night')),
  timezone text not null default 'UTC',
  water_goal_ml integer not null default 2000 check (water_goal_ml between 250 and 10000),
  serving_size_ml integer not null default 250 check (serving_size_ml between 25 and 2000),
  water_unit text not null default 'ml' check (water_unit in ('ml', 'L')),
  sleep_goal_hours numeric(4,2) not null default 8.0 check (sleep_goal_hours between 3 and 14),
  focus_daily_minutes integer not null default 75 check (focus_daily_minutes between 5 and 720),
  reading_goal_books integer not null default 12 check (reading_goal_books between 1 and 500),
  reminders jsonb not null default '{"habits":false,"tasks":false,"events":false,"hydration":false,"focus":false,"reflection":false}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create or replace trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_owner') then
    create policy profiles_owner on public.profiles for all to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='journal_records') then
    alter publication supabase_realtime add table public.journal_records;
  end if;
end;
$$;

