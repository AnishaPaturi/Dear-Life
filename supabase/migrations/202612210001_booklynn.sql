-- One private projection per source record. Never touch journal_records.
create schema dl_books;
revoke all on schema dl_books from public,anon,authenticated;
create table dl_books.settings (
 owner uuid primary key references auth.users on delete cascade,
 zone text not null default 'UTC', history integer not null default 1,
 prefs jsonb not null default '{}', grants text[] not null default
 '{reading,listening,readingDuration,listeningDuration,pages,progress,completion,streaks,goals,metadata}',
 code_hash text unique, expires timestamptz, updated timestamptz default now()
);
create table dl_books.links (
 id uuid primary key default gen_random_uuid(), owner uuid not null references dl_books.settings on delete cascade,
 account uuid not null, linked timestamptz default now(), revoked timestamptz,
 attempted timestamptz, synced timestamptz, requested uuid default gen_random_uuid(),
 pending integer, exported integer default 0, finished boolean default false,
 unique(owner,id)
);
create unique index dl_owner on dl_books.links(owner) where revoked is null;
create unique index dl_account on dl_books.links(account) where revoked is null;
create table dl_books.events (
 link uuid references dl_books.links on delete cascade, eid uuid, digest text not null,
 state text not null, reason text, attempts int not null default 1, created timestamptz default now(),
 updated timestamptz default now(), primary key(link,eid)
);
create index dl_history on dl_books.events(link,updated desc);
create table dl_books.records (
 owner uuid references dl_books.settings on delete cascade, account uuid, kind text, rid uuid,
 rev bigint not null, occurred timestamptz not null, data jsonb not null,
 removed boolean not null, hidden boolean default false, updated timestamptz default now(),
 primary key(owner,account,kind,rid)
);
create index dl_dates on dl_books.records(owner,occurred);
create table dl_books.requests (nonce text primary key, bucket text, stamp timestamptz default now());
create index dl_rates on dl_books.requests(bucket,stamp);
create index dl_expiry on dl_books.requests(stamp);
alter table dl_books.settings enable row level security;
alter table dl_books.links enable row level security;
alter table dl_books.events enable row level security;
alter table dl_books.records enable row level security;
alter table dl_books.requests enable row level security;

create function public.dl_books_api(op text, p jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog,dl_books as $$
declare
 u uuid := (p->>'owner')::uuid;
 s settings; l links; e events; r records;
 a uuid := (p->>'account')::uuid;
 k text := p->>'kind'; d jsonb := p->'data';
 n uuid := (p->>'eventId')::uuid; rid uuid := (p->>'recordId')::uuid;
 v bigint := (p->>'revision')::bigint; msg text; st text; result jsonb;
begin
 if op='guard' then
  perform pg_advisory_xact_lock(hashtextextended(p->>'bucket',0));
  delete from requests where stamp < now()-interval '12 minutes';
  if (select count(*) from requests where bucket=p->>'bucket' and stamp>now()-interval '1 minute') >= (p->>'limit')::int then
   return '{"error":"rate_limit"}'; end if;
  insert into requests(nonce,bucket) values(p->>'nonce',p->>'bucket') on conflict do nothing;
  if not found then return '{"error":"replay"}'; end if;
  return '{}';
 end if;
 if op='pair' then
  select * into s from settings where code_hash=p->>'hash' and expires>clock_timestamp() for update;
  if not found then return '{"error":"invalid_code"}'; end if;
  begin
   insert into links(owner,account) values(s.owner,a) returning * into l;
  exception when unique_violation then return '{"error":"already_linked"}'; end;
  update settings set code_hash=null,expires=null where owner=s.owner;
 elsif u is not null then
  insert into settings(owner,zone) values(u,coalesce(p->>'zone','UTC')) on conflict do nothing;
  select * into s from settings where owner=u for update;
  select * into l from links where owner=u and revoked is null for update;
  if op='code' then
   if l.id is not null then return '{"error":"already_linked"}'; end if;
   update settings set code_hash=p->>'hash',expires=now()+interval '10 minutes',updated=now() where owner=u returning expires into s.expires;
   return jsonb_build_object('expires',s.expires);
  elsif op='settings' then
   update settings set zone=p->>'zone',history=(p->>'history')::int, prefs=p->'prefs',
    grants=array(select jsonb_array_elements_text(p->'permissions')),updated=now() where owner=u;
   if s.history<>(p->>'history')::int or s.zone<>p->>'zone' or not s.grants @> array(select jsonb_array_elements_text(p->'permissions')) then
    update links set requested=gen_random_uuid(),finished=false,exported=0,pending=null where id=l.id;
   end if;
   return '{}';
  elsif op='sync' then
   if l.id is null then return '{"error":"revoked"}'; end if;
   update links set requested=gen_random_uuid(),finished=false,exported=0,pending=null where id=l.id;
   return '{}';
  elsif op='hide' then
   update records set hidden=true,data='{}' where owner=u and account=a and kind=k and records.rid=(p->>'recordId')::uuid;
   return '{}';
  elsif op='snapshot' then
   select coalesce(jsonb_agg(t),'[]') into result from (
    select account,kind,records.rid,occurred,data from records where owner=u and not removed and not hidden
    and (p->'cursor' is null or (account,kind,records.rid)>((p#>>'{cursor,account}')::uuid,p#>>'{cursor,kind}',(p#>>'{cursor,rid}')::uuid))
    order by account,kind,records.rid limit 200) t;
   return jsonb_build_object('records',result,'zone',s.zone,'history',s.history,'permissions',s.grants,'prefs',s.prefs,
    'link',case when l.id is null then null else to_jsonb(l)-'owner' end,'counts',(select jsonb_object_agg(state,c) from (select state,count(*) c from events where link=l.id group by state) q),
    'log',(select jsonb_agg(q) from (select eid,state,reason,updated,attempts from events where link=l.id order by updated desc limit 20) q));
  end if;
 else
  select * into l from links where id=(p->>'connectionId')::uuid and account=a and revoked is null for update;
  if not found then return '{"error":"revoked"}'; end if;
  select * into s from settings where owner=l.owner;
 end if;
 if op='disconnect' then
  update links set revoked=now() where id=l.id;
  update settings set code_hash=null,expires=null where owner=s.owner;
  if u is not null and p->>'delete'='true' then
   delete from records where owner=u;
   delete from links where owner=u;
  end if;
  return '{}';
 elsif op in ('pair','status') then
  return jsonb_build_object('connectionId',l.id,'permissions',s.grants,'timezone',s.zone,'history',s.history,
   'requestId',l.requested,'finished',l.finished,'linked',l.linked,'lastSync',l.synced);
 elsif op='report' then
  update links set attempted=now(),pending=(p->>'pending')::int,exported=(p->>'exported')::int,
    finished=(p->>'finished')::boolean where id=l.id and requested=(p->>'requestId')::uuid;
  if not found then return '{"error":"obsolete_request"}'; end if;
  return '{}';
 elsif op<>'event' then raise exception 'bad operation'; end if;
 update links set attempted=now() where id=l.id;
 select * into e from events where link=l.id and eid=n;
 if found then
  if e.digest<>p->>'digest' then return '{"error":"id_conflict"}'; end if;
  if e.state='rejected' then return jsonb_build_object('error',e.reason); end if;
  if e.state in ('processed','stale') then return '{"state":"duplicate"}'; end if;
 end if;
 insert into events(link,eid,digest,state) values(l.id,n,p->>'digest','processing')
 on conflict(link,eid) do update set attempts=events.attempts+1,state='processing',updated=now();
 begin
  if not (s.grants @> array(select jsonb_array_elements_text(p->'required'))) then
    msg:='permission_denied';
  elsif (p->>'occurredAt')::timestamptz > now()+interval '5 minutes' then msg:='future_event';
  end if;
  select * into r from records x where x.owner=l.owner and x.account=a and x.kind=k and x.rid=(p->>'recordId')::uuid;
  if r.rev is null and s.history>0 and ((p->>'occurredAt')::timestamptz at time zone s.zone)::date < (l.linked at time zone s.zone)::date-s.history+1 then msg:='outside_history'; end if;
  if msg is not null then st:='rejected';
  elsif r.rev>=v then st:='stale';
  else
   insert into records as x(owner,account,kind,rid,rev,occurred,data,removed)
   values(l.owner,a,k,rid,v,(p->>'occurredAt')::timestamptz,d,(p->>'removed')::boolean)
   on conflict on constraint records_pkey do update set rev=v,occurred=excluded.occurred,
    data=case when x.hidden then '{}'::jsonb else excluded.data end,removed=excluded.removed,updated=now();
   st:='processed';
  end if;
  if st in ('processed','stale') then update links set synced=now() where id=l.id; end if;
 exception when others then st:='retryable';msg:='write_failed'; end;
 update events set state=st,reason=msg,updated=now() where link=l.id and eid=n;
 if msg is not null then return jsonb_build_object('error',msg); end if;
 return jsonb_build_object('state',st);
end $$;
revoke all on function public.dl_books_api(text,jsonb) from public,anon,authenticated;
grant execute on function public.dl_books_api(text,jsonb) to service_role;
