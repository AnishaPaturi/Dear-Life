# Dear, Life × Booklynn | API v1

## Audit and boundaries

Baseline Dear-Life main 1a2cec2 has Next.js App Router, a Supabase browser client, AuthGate, a single owner-protected journal_records table, IndexedDB journal queue, dated illustrated templates, a Contents spread, an art-only service worker and a Python navigation smoke test. There was no integration specification, event identifier, endpoint, migration, dashboard customization system or Edge Function on this branch. All identifiers below are new. No legacy aliases or separate activity-status GET exist. The integration preserves the original manual tracker values and derives imported indicators separately. The existing app starts at journal year 2027. Dated planner links support earlier history.

Flutter → authenticated Railway API → signed HTTPS POST → Supabase Edge Function → transactional PostgreSQL RPC → authenticated Dear, Life PWA. Booklynn owns source facts. Dear, Life owns mappings, manual entries and sharing preferences. No cross-database access. Integration files live under supabase/functions/booklynn, supabase/migrations, components/Reading.tsx and lib/book-activity.ts.

## Transport

Production base https://<PROJECT_REF>.supabase.co/functions/v1/booklynn/v1 (configure from the existing project's URL). Local base http://127.0.0.1:54321/functions/v1/booklynn/v1. Production PWA https://dear-life-five.vercel.app and local http://localhost:3000. No query parameters. Every operation uses POST, Content-Type application/json, UTF-8 without BOM, maximum 131072 bytes. No additional fields. Response JSON with private, no-store. OPTIONS is for browser preflight only. Success HTTP 200. No caller provides a Dear, Life user ID.

Railway sends X-BL-Key (key identifier), X-BL-Timestamp (ten decimal Unix seconds, ±300 s), X-BL-Nonce (fresh lowercase UUID per HTTP attempt) and X-BL-Signature. No Supabase API key is needed by Railway. Join these five strings with one LF between each and no final newline.

1. POST
2. /functions/v1/booklynn/v1/ followed by the operation name
3. Exact timestamp string
4. Exact nonce
5. Lowercase hex SHA-256 of the exact transmitted body bytes

Sign the UTF-8 result using HMAC-SHA-256 with the shared secret as literal UTF-8 text, output lowercase hex. Web Crypto verifies before dispatch. Signed nonces are consumed globally for 12 minutes. Rotate by adding a second ID and random secret to BOOKLYNN_KEYS, switching Railway, verifying delivery and retiring the first after in-flight attempts expire. Never reuse an ID for a different secret during overlap. The signing credential authenticates the sender, the active connection plus source account authorizes the event. Rate limits per rolling minute after authentication are 30 pair requests and 600 per other sender operation per key, five codes and 120 per other client operation per user. Railway must additionally rate-limit attempts per account and IP. Use upstream request limits for invalid unauthenticated traffic.

## Railway operations

All IDs in requests are canonical lowercase UUID strings. account is the immutable Booklynn account UUID from Railway authentication. C denotes exactly {"account":UUID,"connectionId":UUID}. Spread notation means include fields directly.

- pair receives {"account":UUID,"code":20 lowercase hex characters}. Returns S below. One outstanding code per initiating user, 80 random bits, SHA-256 stored, expires after ten minutes, consumed once under row lock. Reissue replaces prior code. One active link per side.
- status receives C. Returns S. This is the sole exporter status path. Poll for a new requestId and updated grants. The initial request is automatic.
- S = {connectionId:UUID,permissions:string[],timezone:string,history:0|1|7|30|90,requestId:UUID,finished:boolean,linked:timestamp,lastSync:timestamp|null}. History is all (0) or inclusive calendar days ending on the original local connection date for the initial cutoff. New activity after that date is accepted. Recalculate cutoff from linked on a settings change. A narrower scope does not erase existing records. Existing records can be corrected outside the window.
- report receives {...C,requestId:UUID,pending:int,exported:int,finished:boolean}. Counts 0–2147483647. Finished requires zero pending. Returns {}. Obsolete request IDs return 409. Submit after each historical batch and on completion. A manual sync generates a new ID. Last successful sync reflects accepted events, not a report or refresh.
- revoke receives C and returns {}. Immediately disables the link, preserving imports. Disconnect from Dear, Life can explicitly purge imports instead.
- events receives {"events":[E,...]} with 1–25 events. Returns {"results":[R,...]} in order. Each R is {eventId:UUID,status:200,state:"processed"|"duplicate"|"stale"} or {eventId:UUID|null,status:number,error:string}. Parse every result even on HTTP 200. Each event commits separately.

### E and payloads

Example showing all envelope fields. Timestamp input is UTC YYYY-MM-DDTHH:mm:ssZ or with three fractional digits. occurredAt is session start or fact time. createdAt is creation of this revision, no earlier than end or occurrence, up to five minutes ahead. revision is 1–9007199254740991 increasing per account, kind and source record. Use a new eventId for each revision. Send full replacements.

```json
{"version":1,"source":"booklynn","type":"reading.session.completed","account":"11111111-1111-4111-8111-111111111111","connectionId":"22222222-2222-4222-8222-222222222222","recordId":"33333333-3333-4333-8333-333333333333","eventId":"44444444-4444-4444-8444-444444444444","revision":1,"occurredAt":"2026-12-20T07:00:00Z","createdAt":"2026-12-20T07:35:00Z","payload":{"bookId":"55555555-5555-4555-8555-555555555555","title":"Twisted Love","author":"Ana Huang","end":"2026-12-20T07:35:00Z","activeSeconds":2100,"pages":16,"progress":20}}
```

All non-deletion payloads require bookId except goal, streak, milestone and challenge (optional there). All allow optional title, author (1–240 characters) and cover only with metadata permission. Cover format https://covers.openlibrary.org/b/isbn/9780000000000-M.jpg or /b/id/123-S.jpg, 1–16 digits or X, size S/M/L. No other URLs. Text is plain, nonblank, excluding location strings, credentials, encoded blobs and control characters. Exact validator in contract.ts. Never send files, Base64, passwords, device paths, bookmarks, content URIs, access tokens or recordings. Each permission is case-sensitive.

| Event type | Record kind | Required grant | Additional payload |
| --- | --- | --- | --- |
| reading.session.started, reading.session.updated, reading.session.completed, reading.session.corrected, reading.session.deleted | reading | reading | Session fields below |
| listening.session.started, listening.session.updated, listening.session.completed, listening.session.corrected, listening.session.deleted | listening | listening | Session fields below |
| reading.progress.updated | readingProgress | progress | progress number 0–100 |
| audiobook.progress.updated | audioProgress | progress | progress number 0–100 |
| pages.read.updated | pages | pages | pages integer 0–100000, standalone informational checkpoint |
| book.completed, audiobook.completed | completion | completion | completed boolean, false reverses |
| book.added, book.removed | book | shelf | No extras |
| book.metadata.updated | book | metadata | No extras |
| reading.status.changed | status | status | status reading, finished, paused, planned or abandoned |
| favourite.changed | favourite | favourites | favourite boolean |
| goal.upserted, goal.achieved | goal | goals | metric, period, target positive int, achieved boolean optional on upsert and required on achievement |
| streak.updated | streak | streaks | days nonnegative int |
| milestone.achieved | milestone | streaks | label 1–240 |
| challenge.upserted | challenge | challenges | label 1–240 |
| rating.upserted | rating | ratings | rating number 0–5 |
| illustratedReview.upserted | illustratedReview | reviews | text 1–4000 from the visible My Review section after per-review opt-in |
| review.upserted | review | reviews | text 1–4000 |
| highlight.upserted | highlight | highlights | text 1–4000 |
| annotation.upserted | annotation | annotations | text 1–4000 |
| note.upserted | note | notes | text 1–4000 |
| reflection.upserted | reflection | journal | text 1–4000 |
| voice.metadata.upserted | voice | voice | label 1–240, seconds nonnegative int |

Journal removals use illustratedReview.deleted, review.deleted, highlight.deleted, annotation.deleted, note.deleted, reflection.deleted and voice.deleted. Each uses the original grant and record ID, an empty payload and a higher revision. Older edits cannot restore deleted text. A newer restore can reappear unless locally hidden. Hiding is one-way and leaves Booklynn unchanged. Deploy this function before enabling Booklynn V51.

Use recordId = bookId for book, completion, status, favourite, readingProgress, audioProgress and rating. Use one completion revision stream across formats. For other kinds use persistent source IDs. All deletions including book.removed require payload {}. Removing a library reference does not erase sessions.

Sessions use end (UTC, required for completed, corrected and whenever activeSeconds is sent, elapsed 0–604800 seconds), activeSeconds (integer 0 through elapsed, requires readingDuration or listeningDuration respectively), optional pages (reading only, requires pages) and optional progress (requires progress). Send activeSeconds whenever granted. No duration is inferred if absent. Only completed or corrected sessions contribute. The receiver allocates reported seconds and pages proportionally by elapsed time across local calendar days, using differences of rounded cumulative totals at actual timezone boundaries. For exact allocation send distinct, nonoverlapping active segments. Streak counts consecutive days through the selected day with positive seconds or pages. Pages and time totals come exclusively from sessions to avoid double counting checkpoints. Daily habit and goal contributions are projections, never persisted manual ticks. Real corrections replace the full session. No historical notifications.

Default grants are reading, listening, readingDuration, listeningDuration, pages, progress, completion, streaks, goals and metadata. Every other grant is off by default. Stop sending revoked fields immediately. Existing imports are retained. Fetch current grants before constructing an export.

## Dear, Life operations

Send Authorization Bearer with the current Supabase access token. Edge validates against Auth /user. Origin must match DL_ORIGINS if present. Never bundle the service role. Use empty JSON objects where indicated.

- code {} → {code:string,expires:timestamp}. Display once, never persist in browser storage.
- settings {zone:IANA name,history:0|1|7|30|90,permissions:string[],prefs:P} → {}. P = {planner:boolean,widget:boolean,journal:boolean,mappings:M[]}. M = {name:string 1–80,metric:reading|listening|total|pages|books|streak,period:day|week|month|year,target:integer 1–1000000,slot:string under 120}. Maximum 32. Minutes for time metrics. Empty slot is independent. Existing habit slot names are Annual habit tracker, Monthly habit tracker and Weekly habits. Goal slots use planner-fields.json check labels. An expanded permission set, history or zone change requests export.
- snapshot {zone:IANA name,cursor?:{account:UUID,kind:string,rid:UUID}} → {zone,history,permissions,prefs:P or {} before setup,link:L|null,counts:map of state to count or null,log:[{eid,state,reason,updated,attempts}] or null,records:[{account,kind,rid,occurred,data}]}. Zone initializes on first read. L = {id,account,linked,revoked:null,attempted:timestamp|null,synced:timestamp|null,requested:UUID,pending:int|null,exported:int,finished:boolean}. Log newest 20, reason null on success. Data is the payload plus final boolean on sessions. Page forward with last row cursor while count is 200. Responses use PostgreSQL ISO timestamps with offset. Read models are owner-scoped and never cached by service worker.
- sync {} → {} queues exporter request. hide {account:UUID,kind:illustratedReview|review|highlight|annotation|note|reflection|voice,recordId:UUID} → {} removes imported content and hides future revisions. disconnect {delete:boolean} → {} revokes and invalidates codes, optionally deletes all retained imported records and link history for this owner, preserving settings and manual journal entries.
- Open /journal/booklynn in the PWA. Manual pairing is authoritative. The existing iOS widget launch URI booklynn://widget?homeWidget=1 is a best-effort shortcut with a manual fallback. No pairing codes in URLs.

## Errors, ordering and recovery

HTTP failures return {"error":"code"}. Same codes apply per R. 400 invalid_payload/invalid_code, 401 unauthorized/invalid_signature, 403 forbidden/revoked/permission_denied/outside_history, 404 route, 405 method, 409 already_linked/id_conflict/replay/obsolete_request, 413 too_large, 422 unsupported_version/future_event, 429 rate_limit, 503 write_failed/unavailable. Malformed or unauthenticated input may be rejected before an event row exists. Retry transport timeouts, 408, 429 and 5xx with new timestamp/nonce, same event and full jitter up to min(3600, 2^attempt) seconds. Wait at least 60 seconds on rate_limit. Resolve other errors before resending. Split oversized batches. Never blindly re-pair after a lost response.

Duplicate IDs within a link require the same canonical parsed JSON (recursively sorted object keys, ordered arrays). Different content returns id_conflict. Prior success is duplicate. A different ID at equal or lower revision is stale. A per-link lock serializes writes. A nested SQL transaction rolls back projection failures and persists retryable status. A full transaction failure leaves the sender responsible for retry. Rejections retain a digest and error only. Generate a fresh event ID after permissions change. Tombstones keep stale records from returning. Synchronization dates never replace occurrence times.
