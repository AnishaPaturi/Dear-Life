-- =============================================================================
-- Dear, Life — Connected Apps & Booklynn Integration Migration (Additive)
-- Non-destructive migration targeting the existing Supabase project.
-- Preserves all existing tables and rows (public.journal_records, profiles, etc.)
-- Date: 2026-12-21
-- =============================================================================

-- 1. Integration Provider Registry (extensible for Booklynn, Kitty Bites, etc.)
create table if not exists public.integration_providers (
  id text primary key,
  name text not null,
  description text not null,
  category text not null default 'personal',
  availability text not null default 'planned' check (availability in ('active', 'integration_pending', 'planned', 'deprecated')),
  schema_version text not null default '1.0',
  deep_link_scheme text null,
  default_permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_integration_providers_updated_at on public.integration_providers;
create trigger trg_integration_providers_updated_at
  before update on public.integration_providers
  for each row execute function public.set_updated_at();

alter table public.integration_providers enable row level security;
revoke all on public.integration_providers from anon;
grant select on public.integration_providers to authenticated;

drop policy if exists integration_providers_read on public.integration_providers;
create policy integration_providers_read on public.integration_providers
  for select to authenticated
  using (true);

insert into public.integration_providers (id, name, description, category, availability, schema_version, deep_link_scheme, default_permissions)
values
  (
    'booklynn',
    'Booklynn',
    'Reading sessions, audiobooks, bookshelf progress, goals, and optional reviews or highlights.',
    'reading',
    'integration_pending',
    '1.0',
    'booklynn://',
    '{
      "reading_time": true,
      "pages_read": true,
      "reading_progress": true,
      "audiobook_listening_time": true,
      "completed_books": true,
      "bookshelf_metadata": true,
      "reading_habits": true,
      "reading_goals": true,
      "reading_streaks": true,
      "achievements": true,
      "calendar_activity": false,
      "book_reviews": false,
      "highlights": false,
      "annotations": false,
      "voice_notes": false
    }'::jsonb
  ),
  (
    'kitty_bites',
    'Kitty Bites',
    'Gentle nutrition, meal journaling, and mindful eating check-ins.',
    'nutrition',
    'planned',
    '1.0',
    null,
    '{}'::jsonb
  )
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  availability = excluded.availability,
  schema_version = excluded.schema_version,
  deep_link_scheme = excluded.deep_link_scheme;

-- 2. User-to-Provider Connections
create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  external_account_id text not null,
  external_account_label text null,
  status text not null default 'pending' check (status in ('pending', 'connected', 'error', 'disconnected', 'revoked')),
  last_synced_at timestamptz null,
  last_event_at timestamptz null,
  sync_cursor text null,
  last_error_code text null,
  last_error_message text null,
  connected_at timestamptz null,
  disconnected_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_id),
  unique (provider_id, external_account_id)
);

create index if not exists idx_integration_connections_user
  on public.integration_connections (user_id, status);

create index if not exists idx_integration_connections_provider_ext
  on public.integration_connections (provider_id, external_account_id);

drop trigger if exists trg_integration_connections_updated_at on public.integration_connections;
create trigger trg_integration_connections_updated_at
  before update on public.integration_connections
  for each row execute function public.set_updated_at();

alter table public.integration_connections enable row level security;
revoke all on public.integration_connections from anon;
grant select, update, delete on public.integration_connections to authenticated;

drop policy if exists integration_connections_owner_select on public.integration_connections;
create policy integration_connections_owner_select on public.integration_connections
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists integration_connections_owner_update on public.integration_connections;
create policy integration_connections_owner_update on public.integration_connections
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists integration_connections_owner_delete on public.integration_connections;
create policy integration_connections_owner_delete on public.integration_connections
  for delete to authenticated
  using (auth.uid() = user_id);

-- 3. Granular Permissions (server-enforced per category; private journal defaults to false)
create table if not exists public.integration_permissions (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  permission_key text not null,
  enabled boolean not null default false,
  granted_at timestamptz null,
  revoked_at timestamptz null,
  updated_at timestamptz not null default now(),
  unique (connection_id, permission_key)
);

create index if not exists idx_integration_permissions_conn
  on public.integration_permissions (connection_id);

create index if not exists idx_integration_permissions_user
  on public.integration_permissions (user_id, provider_id);

drop trigger if exists trg_integration_permissions_updated_at on public.integration_permissions;
create trigger trg_integration_permissions_updated_at
  before update on public.integration_permissions
  for each row execute function public.set_updated_at();

alter table public.integration_permissions enable row level security;
revoke all on public.integration_permissions from anon;
grant select, insert, update, delete on public.integration_permissions to authenticated;

drop policy if exists integration_permissions_owner on public.integration_permissions;
create policy integration_permissions_owner on public.integration_permissions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Short-Lived Single-Use Account-Linking Requests
-- Raw authorization codes are NEVER stored; only SHA-256 hashes are persisted.
create table if not exists public.integration_link_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  code_hash text not null unique,
  code_challenge text null,
  state_nonce text not null,
  requested_permissions jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'consumed', 'expired', 'revoked')),
  expires_at timestamptz not null,
  consumed_at timestamptz null,
  consumed_external_account_id text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_integration_link_requests_user
  on public.integration_link_requests (user_id, provider_id, status);

create index if not exists idx_integration_link_requests_expires
  on public.integration_link_requests (expires_at);

alter table public.integration_link_requests enable row level security;
revoke all on public.integration_link_requests from anon;
grant select on public.integration_link_requests to authenticated;

drop policy if exists integration_link_requests_owner_read on public.integration_link_requests;
create policy integration_link_requests_owner_read on public.integration_link_requests
  for select to authenticated
  using (auth.uid() = user_id);

-- 5. Replay-Protection Nonces (server-side Edge Function access only)
create table if not exists public.integration_nonces (
  provider_id text not null references public.integration_providers(id) on delete cascade,
  nonce text not null,
  received_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (provider_id, nonce)
);

create index if not exists idx_integration_nonces_expires
  on public.integration_nonces (expires_at);

alter table public.integration_nonces enable row level security;
revoke all on public.integration_nonces from anon, authenticated;

-- 6. Incoming Activity Events (idempotent, versioned, auditable)
create table if not exists public.integration_events (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  external_account_id text not null,
  external_event_id text not null,
  external_record_id text not null,
  event_type text not null,
  schema_version text not null default '1.0',
  record_version integer not null default 1 check (record_version >= 1),
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz null,
  processing_status text not null default 'pending' check (processing_status in ('pending', 'processed', 'ignored_permission', 'ignored_stale', 'duplicate', 'failed')),
  retry_count integer not null default 0,
  error_code text null,
  error_message text null,
  payload jsonb not null,
  unique (provider_id, external_event_id)
);

create index if not exists idx_integration_events_user_occurred
  on public.integration_events (user_id, occurred_at desc);

create index if not exists idx_integration_events_record_ver
  on public.integration_events (connection_id, external_record_id, record_version desc);

create index if not exists idx_integration_events_status
  on public.integration_events (processing_status, received_at asc)
  where processing_status in ('pending', 'failed');

alter table public.integration_events enable row level security;
revoke all on public.integration_events from anon;
grant select on public.integration_events to authenticated;

drop policy if exists integration_events_owner_read on public.integration_events;
create policy integration_events_owner_read on public.integration_events
  for select to authenticated
  using (auth.uid() = user_id);

-- 7. Synchronization Logs (connection & sync history shown to the user)
create table if not exists public.integration_sync_logs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid null references public.integration_connections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  action text not null check (action in ('link_started', 'link_completed', 'link_failed', 'sync_requested', 'event_processed', 'batch_imported', 'permission_updated', 'error', 'retry', 'disconnected', 'revoked', 'data_removed')),
  status text not null check (status in ('ok', 'pending', 'warning', 'error')),
  summary text not null,
  events_processed integer not null default 0,
  events_skipped integer not null default 0,
  events_failed integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_integration_sync_logs_user
  on public.integration_sync_logs (user_id, created_at desc);

alter table public.integration_sync_logs enable row level security;
revoke all on public.integration_sync_logs from anon;
grant select on public.integration_sync_logs to authenticated;

drop policy if exists integration_sync_logs_owner_read on public.integration_sync_logs;
create policy integration_sync_logs_owner_read on public.integration_sync_logs
  for select to authenticated
  using (auth.uid() = user_id);

-- 8. External Book References (stable identity for imported books; never stores EPUB/PDF/audio files)
create table if not exists public.external_book_references (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  external_book_id text not null,
  isbn text null,
  title text not null,
  author text not null default 'Unknown author',
  cover_image_url text null,
  format text not null default 'unknown' check (format in ('print', 'ebook', 'epub', 'pdf', 'audiobook', 'mixed', 'unknown')),
  status text not null default 'reading' check (status in ('reading', 'completed', 'to-read', 'removed')),
  total_pages integer null,
  pages_read integer null,
  progress_pct numeric(5,2) null check (progress_pct is null or (progress_pct >= 0 and progress_pct <= 100)),
  audio_progress_pct numeric(5,2) null check (audio_progress_pct is null or (audio_progress_pct >= 0 and audio_progress_pct <= 100)),
  reading_minutes_total integer not null default 0,
  listening_minutes_total integer not null default 0,
  deep_link_url text null,
  started_at timestamptz null,
  completed_at timestamptz null,
  record_version integer not null default 1,
  last_event_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_id, external_book_id)
);

create index if not exists idx_external_books_user_status
  on public.external_book_references (user_id, status, updated_at desc);

drop trigger if exists trg_external_book_references_updated_at on public.external_book_references;
create trigger trg_external_book_references_updated_at
  before update on public.external_book_references
  for each row execute function public.set_updated_at();

alter table public.external_book_references enable row level security;
revoke all on public.external_book_references from anon;
grant select, delete on public.external_book_references to authenticated;

drop policy if exists external_books_owner_select on public.external_book_references;
create policy external_books_owner_select on public.external_book_references
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists external_books_owner_delete on public.external_book_references;
create policy external_books_owner_delete on public.external_book_references
  for delete to authenticated
  using (auth.uid() = user_id);

-- 9. External Activity Records (sessions, audiobook logs, reviews, highlights, annotations, voice note metadata)
create table if not exists public.external_activity_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  connection_id uuid not null references public.integration_connections(id) on delete cascade,
  provider_id text not null references public.integration_providers(id) on delete restrict,
  external_account_id text not null,
  external_record_id text not null,
  external_book_id text null,
  activity_type text not null,
  source_event_id text not null,
  record_version integer not null default 1,
  occurred_at timestamptz not null,
  started_at timestamptz null,
  ended_at timestamptz null,
  duration_seconds integer null check (duration_seconds is null or duration_seconds >= 0),
  pages_read integer null check (pages_read is null or pages_read >= 0),
  progress_pct numeric(5,2) null check (progress_pct is null or (progress_pct >= 0 and progress_pct <= 100)),
  chapter_ref text null,
  page_ref text null,
  completed boolean not null default false,
  is_deleted boolean not null default false,
  deleted_at timestamptz null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_id, external_record_id)
);

create index if not exists idx_external_activity_user_occurred
  on public.external_activity_records (user_id, occurred_at desc)
  where not is_deleted;

create index if not exists idx_external_activity_user_book
  on public.external_activity_records (user_id, external_book_id)
  where external_book_id is not null and not is_deleted;

drop trigger if exists trg_external_activity_records_updated_at on public.external_activity_records;
create trigger trg_external_activity_records_updated_at
  before update on public.external_activity_records
  for each row execute function public.set_updated_at();

alter table public.external_activity_records enable row level security;
revoke all on public.external_activity_records from anon;
grant select, delete on public.external_activity_records to authenticated;

drop policy if exists external_activity_owner_select on public.external_activity_records;
create policy external_activity_owner_select on public.external_activity_records
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists external_activity_owner_delete on public.external_activity_records;
create policy external_activity_owner_delete on public.external_activity_records
  for delete to authenticated
  using (auth.uid() = user_id);

-- 10. Update account deletion RPC to also cleanly remove integration data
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

  delete from public.external_activity_records where user_id = v_uid;
  delete from public.external_book_references where user_id = v_uid;
  delete from public.integration_sync_logs where user_id = v_uid;
  delete from public.integration_events where user_id = v_uid;
  delete from public.integration_link_requests where user_id = v_uid;
  delete from public.integration_permissions where user_id = v_uid;
  delete from public.integration_connections where user_id = v_uid;
  delete from public.push_subscriptions where user_id = v_uid;
  delete from public.user_media where user_id = v_uid;
  delete from public.journal_records where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
