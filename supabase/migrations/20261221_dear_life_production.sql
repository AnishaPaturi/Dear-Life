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
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_journal_records_updated_at on public.journal_records;
create trigger trg_journal_records_updated_at
  before update on public.journal_records
  for each row execute function public.set_updated_at();

alter table public.journal_records enable row level security;
revoke all on public.journal_records from anon;
grant select, insert, update, delete on public.journal_records to authenticated;

drop policy if exists journal_owner on public.journal_records;
create policy journal_owner on public.journal_records
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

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

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

drop policy if exists profiles_owner on public.profiles;
create policy profiles_owner on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 4. Push notification subscriptions (for genuine server-side VAPID web push)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create index if not exists idx_push_subscriptions_user
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

drop policy if exists push_subscriptions_owner on public.push_subscriptions;
create policy push_subscriptions_owner on public.push_subscriptions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. User media metadata table (tracks vision board & book cover uploads)
create table if not exists public.user_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null default 'dear-life-media',
  object_path text not null,
  purpose text not null check (purpose in ('vision-board', 'book-cover', 'avatar')),
  content_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 5242880),
  created_at timestamptz not null default now(),
  unique (bucket, object_path)
);

alter table public.user_media enable row level security;
revoke all on public.user_media from anon;
grant select, insert, update, delete on public.user_media to authenticated;

drop policy if exists user_media_owner on public.user_media;
create policy user_media_owner on public.user_media
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Private Supabase Storage bucket for vision board images & book covers
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dear-life-media',
  'dear-life-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists dear_life_media_select on storage.objects;
create policy dear_life_media_select on storage.objects
  for select to authenticated
  using (bucket_id = 'dear-life-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists dear_life_media_insert on storage.objects;
create policy dear_life_media_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'dear-life-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists dear_life_media_update on storage.objects;
create policy dear_life_media_update on storage.objects
  for update to authenticated
  using (bucket_id = 'dear-life-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists dear_life_media_delete on storage.objects;
create policy dear_life_media_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'dear-life-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- 7. Secure self-service account deletion RPC (no service role key needed in browser)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.push_subscriptions where user_id = v_uid;
  delete from public.user_media where user_id = v_uid;
  delete from public.journal_records where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
