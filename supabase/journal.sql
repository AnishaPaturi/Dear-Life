-- Authoritative original Dear, Life table definition (preserved untouched).
-- Run this only on a fresh project; existing projects already have this table.

create table if not exists public.journal_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_key text not null,
  payload jsonb not null,
  primary key (user_id, record_key)
);

alter table public.journal_records enable row level security;

revoke all on public.journal_records from anon;
grant select, insert, update, delete on public.journal_records to authenticated;

drop policy if exists journal_owner on public.journal_records;
create policy journal_owner on public.journal_records
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
