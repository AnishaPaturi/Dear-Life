# Railway and Neon implementation handover

These are required Booklynn changes. They are not live endpoints. The Dear, Life receiver and local test client are in this repository. Use BOOKLYNN_INTEGRATION.md for every wire field and tests/local.mjs as the signing reference. Do not share databases.

## Authenticated Flutter API to add

Under the existing Railway /api/v1/dear-life prefix, require the existing Booklynn access token. Resolve account exclusively from the authenticated principal and validate ownership of all records. Content-Type application/json. No Supabase token. Return HTTP 200 on success.

- POST /pair {"code":"<20 lowercase hex>"} → D. Limit to five attempts per account and ten per IP per minute before signing. Never log or durably store a code. Send pair with the authenticated UUID and code. Persist the returned S before reporting connected. If a response is lost, report pairing_uncertain and instruct the user to check Dear, Life and disconnect there before re-pairing. Do not retry a possibly consumed code indefinitely.
- GET /status → D. Disconnected D is {"connected":false}. Connected D is {"connected":true,"connectionId":UUID,"linked":timestamp,"permissions":string[],"timezone":IANA,"history":number,"lastSync":timestamp|null,"lastAttempt":timestamp|null,"pending":number,"failed":number,"finished":boolean}. Use the receiver's signed POST status for refresh. Exclude the signing secret, pairing hash, nonce and Dear, Life identifiers.
- POST /sync {} → {"queued":true}. Enqueue a bounded reconciliation using the current grants. Do not claim completion. Permission changes take place in Dear, Life only.
- POST /disconnect {} → {"connected":false}. Freeze export first, call signed revoke, treat already revoked as success, invalidate pending exports and clear the local connection. If delivery fails, retain revoking state and retry only revocation. Purge of imported records is user-controlled in Dear, Life.
- Error body {"error":"code"}. 400 invalid_code, 401 unauthorized, 409 already_linked or pairing_uncertain, 429 rate_limit, 503 unavailable. Sanitize upstream failures.

## Storage and execution

Use a new forward Flyway migration after the actual current version. Keep connection, revisions and outbox in the same transaction domain as source activity. Proposed Neon schema, adapting the account FK to the existing users table:

```sql
create table dear_life_link (
 account uuid primary key, connection_id uuid unique not null,
 state text not null check(state in ('active','revoking','revoked')),
 linked timestamptz not null, permissions text[] not null, zone text not null,
 history int not null, request_id uuid not null, cursor_json jsonb,
 last_attempt timestamptz,last_sync timestamptz, next_poll timestamptz not null default now(),
 exported integer not null default 0, finished boolean not null default false
);
create table dear_life_revision (
 account uuid, kind text, record_id uuid, revision bigint not null,
 deleted boolean not null, occurred_at timestamptz not null,
 primary key(account,kind,record_id)
);
create table dear_life_outbox (
 event_id uuid primary key, account uuid not null, connection_id uuid not null,
 kind text not null,record_id uuid not null,revision bigint not null,
 event_type text not null, occurred_at timestamptz not null,created_at timestamptz not null,
 state text not null, attempts int not null default 0, next_at timestamptz not null default now(),
 lease_until timestamptz, payload_ciphertext bytea, last_error text,
 unique(connection_id,kind,record_id,revision)
);
create index dear_life_due on dear_life_outbox(state,next_at);
```

1. In the source-write transaction bump the aggregate revision via upsert returning revision. Deduplicate phone retries by stable session UUID. Persist an outbox record with the same logical occurrence, not delivery time. Preserve revision counters across relinks. Emit tombstones even when source rows are deleted. Group cross-format completion into one book identity. No file contents or device references.
2. Read active links on a bounded schedule, staggered to keep signed status below 600/minute/key. Refresh status before each export. Start with one worker and a shared rate limiter. On 403 revoked, freeze the link, discard private staged data and stop. When requestId changes, reset history cursor and stream by (occurred_at,record_id) with a fixed upper watermark, backfilling current full revisions and recovering interrupted pages. Keep live writes concurrent. Honor the local date window and preserve original UTC dates. Do not generate notifications.
3. Use FOR UPDATE SKIP LOCKED to lease due records in short transactions for 90 seconds, reclaim expired leases, group by connection, then release database locks before HTTP. Filter grants at both construction and delivery. If a frozen payload becomes disallowed, cancel it and build a fresh authorized revision with a new UUID. For a newly allowed field or reimport after a rejected attempt, bump revision before export. Store approved immutable JSON encrypted with an independent application encryption key until acknowledged. Never store user tokens in the outbox.
4. Use Railway secrets DEAR_LIFE_SIGNING_KEY and DEAR_LIFE_KEY_ID. Sign the exact serialized UTF-8 byte array and send it unchanged to DEAR_LIFE_BASE_URL/events. Set a 15-second timeout and disable redirects. Example body {"events":[E]} where E is the complete example in BOOKLYNN_INTEGRATION.md. Expected response {"results":[{"eventId":"44444444-4444-4444-8444-444444444444","status":200,"state":"processed"}]}. Correlate every UUID. Mark only processed, stale or duplicate as delivered. Never log bodies. Retry missing acknowledgements and transport errors using the documented jitter strategy with fresh nonces. After 12 failed attempts move to a review queue with a user-triggered retry path. Do not drop unacknowledged rows.
5. Report progress via report with the active requestId, confirmed count and pending count. Keep finished false while failures remain. Monitor queue age, rejected count and delivery latency. Retain only audit IDs after acknowledgement. Use separate credentials and accounts in staging. Run the full acceptance sequence before enabling production export.
