create schema if not exists fitness_private;
create table if not exists fitness_private.ai_usage (
 user_id uuid primary key references auth.users(id) on delete cascade,
 usage_day date not null,
 requests integer not null check (requests between 1 and 5),
 last_request timestamptz not null
);
alter table fitness_private.ai_usage enable row level security;
revoke all on schema fitness_private from public, anon, authenticated;
revoke all on fitness_private.ai_usage from public, anon, authenticated;
create or replace function public.reserve_fitness_ai_request() returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ts timestamptz := clock_timestamp(); day_key date := (ts at time zone 'UTC')::date; accepted integer;
begin
 if uid is null then return false; end if;
 insert into fitness_private.ai_usage as u(user_id,usage_day,requests,last_request)
 values(uid,day_key,1,ts)
 on conflict(user_id) do update set usage_day=excluded.usage_day,
 requests=case when u.usage_day=excluded.usage_day then u.requests+1 else 1 end,
 last_request=excluded.last_request
 where u.last_request <= ts - interval '60 seconds' and (u.usage_day<>day_key or u.requests<5)
 returning requests into accepted;
 return accepted is not null;
end $$;
revoke all on function public.reserve_fitness_ai_request() from public, anon;
grant execute on function public.reserve_fitness_ai_request() to authenticated;