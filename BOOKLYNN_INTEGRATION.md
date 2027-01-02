# Booklynn ↔ Dear, Life Integration Handover Specification

**Contract Version:** `1.0`
**Last Updated:** `2026-12-21`
**Owner:** First-party ecosystem (`Dear, Life` + `Booklynn`)

> **Status Summary:** Dear, Life's integration infrastructure (additive PostgreSQL migration, Supabase Edge Functions, extensible client registry, privacy permissions, Connected Apps UI, illustrated dashboard widget, bookshelf/habit/goal/calendar/journal hooks, and unit test suite) is implemented. **Live end-to-end synchronization remains `integration_pending` until Booklynn's Flutter, Railway, and Neon changes below are implemented and deployed.**

---

## 1. Architecture Overview

```
Booklynn (Flutter/Dart)
   │  (user initiates link or completes reading/audio session)
   ▼
Booklynn Backend (Railway) ──▶ Neon PostgreSQL (authoritative reading data + outbox)
   │
   │  HMAC-SHA256 signed HTTPS requests (v1=<hex>)
   ▼
Dear, Life Supabase Edge Functions
   ├── /integration-link/*         (start, exchange, verify, revoke)
   ├── /integration-events/*       (ingest, batch-import, status)
   └── /integration-connections/*  (list, permissions, sync-request, disconnect)
   │
   ▼
Dear, Life Supabase PostgreSQL (RLS-protected)
   ├── integration_providers
   ├── integration_connections
   ├── integration_permissions
   ├── integration_link_requests   (SHA-256 code_hash only)
   ├── integration_nonces          (replay protection)
   ├── integration_events          (unique provider_id + external_event_id)
   ├── integration_sync_logs
   ├── external_book_references
   └── external_activity_records
   │
   ▼
Dear, Life Web/PWA (React 19 + Vite + IndexedDB offline cache)
```

---

## 2. Database Migration (Non-Destructive)

Run the additive SQL migration in your existing Dear, Life Supabase project:

- File: `supabase/migrations/20261221_connected_apps_integrations.sql`
- Preserves all existing tables and user data.
- Reuses `public.set_updated_at()` and extends `public.delete_my_account()` to clean integration records on account deletion.
- Enables RLS on every table and revokes `anon`/`authenticated` access from `integration_nonces` (service-role only).

---

## 3. Edge Functions Deployment

Deploy all three functions with the Supabase CLI:

```bash
supabase functions deploy integration-link
supabase functions deploy integration-events
supabase functions deploy integration-connections
```

Set required server-side secrets (never prefix with `VITE_`):

```bash
supabase secrets set \
  BOOKLYNN_WEBHOOK_SECRET="<32+ byte random hex secret>" \
  INTEGRATION_ALLOWED_ORIGINS="https://<your-dear-life-domain>" \
  INTEGRATION_LINK_TTL_SECONDS="300" \
  INTEGRATION_MAX_SKEW_SECONDS="300" \
  INTEGRATION_RATE_LIMIT_PER_MIN="120"
```

---

## 4. Environment Variables

Defined in `.env.example` (no secret values committed):

| Variable | Side | Description |
| --- | --- | --- |
| `BOOKLYNN_WEBHOOK_SECRET` | Edge Function / Railway | Shared HMAC-SHA256 signing secret (rotate independently per env). |
| `INTEGRATION_ALLOWED_ORIGINS` | Edge Function | Comma-separated CORS allowlist for authenticated browser calls. |
| `INTEGRATION_LINK_TTL_SECONDS` | Edge Function | Single-use pairing code expiry (default `300`). |
| `INTEGRATION_MAX_SKEW_SECONDS` | Edge Function | Max clock skew for webhook timestamps (default `300`). |
| `INTEGRATION_RATE_LIMIT_PER_MIN` | Edge Function | Per-connection rate limit window (default `120`). |

---

## 5. Endpoints Reference

Base URL: `https://<project-ref>.supabase.co/functions/v1`

### Account Linking (`integration-link`)
- `POST /integration-link/start` — User JWT. Creates single-use authorization code (stored hashed with SHA-256). Returns `{ authorizationCode, state, expiresAt, deepLinkUrl }`.
- `POST /integration-link/exchange` — **HMAC-signed** server-to-server from Booklynn Railway backend. Atomically consumes code, checks for external account conflicts, initializes default permissions, returns `{ connectionId, status: "connected" }`.
- `POST /integration-link/verify` — **HMAC-signed**. Confirms an existing connection is still active.
- `POST /integration-link/revoke` — User JWT or **HMAC-signed**. Marks connection `revoked`.

### Event Ingestion (`integration-events`)
- `POST /integration-events/ingest` — **HMAC-signed**. Ingests 1 signed v1.0 event envelope.
- `POST /integration-events/batch-import` — **HMAC-signed**. Historical backfill (1–100 events per request).
- `POST /integration-events/status` — **HMAC-signed**. Returns connection status + enabled permission keys.

### Connection Management (`integration-connections`)
- `GET /integration-connections/list` — User JWT.
- `PATCH /integration-connections/permissions` — User JWT. Updates user privacy permissions server-side.
- `POST /integration-connections/sync-request` — User JWT. Records a manual sync request.
- `POST /integration-connections/disconnect` — User JWT. Options: `{ removeImportedData, removePrivateJournalOnly }`.

---

## 6. HMAC-SHA256 Request Signing Specification

Required headers on every Booklynn Railway → Dear, Life Edge Function call:

```http
Content-Type: application/json
X-Integration-Provider: booklynn
X-Integration-Timestamp: <unix epoch seconds>
X-Integration-Nonce: <unique CSPRNG token per request>
X-Integration-Signature: v1=<hex lowercase HMAC-SHA256>
```

Canonical signed message:

```
<timestamp>.<nonce>.<exact raw UTF-8 request body>
```

Verification rules enforced server-side:
1. Timestamp must be within `INTEGRATION_MAX_SKEW_SECONDS` (default ±5 min).
2. Nonce is inserted into `integration_nonces`; duplicate nonces are rejected (`401 NONCE_REPLAY`).
3. Signature verified with constant-time byte comparison (`timingSafeEqual`).
4. Payload `user_id` is **never trusted**; target Dear, Life user is resolved exclusively from `integration_connections`.

---

## 7. Account-Linking Flow

1. User taps **Connect Booklynn** in Dear, Life (`Settings → Connected Apps`).
2. Dear, Life calls `POST /integration-link/start` with the signed-in user's Supabase JWT.
3. User opens Booklynn via deep link (`booklynn://link?code=...&state=...`) or pastes the single-use code.
4. Booklynn sends the code + authenticated Booklynn `externalAccountId` to its **Railway backend**.
5. Railway backend sends an **HMAC-signed** `POST /integration-link/exchange` request to Dear, Life.
6. Dear, Life atomically consumes the code, verifies no conflicting binding exists, stores the connection, and initializes permissions (private journal categories default `false`).
7. **Never link accounts by matching email address alone.**

---

## 8. Event Envelope & v1.0 Contract

```json
{
  "schemaVersion": "1.0",
  "eventId": "evt_01J9XYZ...",
  "eventType": "reading.session.completed",
  "providerId": "booklynn",
  "externalAccountId": "bk_usr_42",
  "externalRecordId": "sess_9812",
  "occurredAt": "2026-12-21T14:30:00.000Z",
  "recordVersion": 1,
  "payload": {
    "bookId": "book_piranesi",
    "title": "Piranesi",
    "author": "Susanna Clarke",
    "isbn": "9781635575637",
    "coverImageUrl": "https://covers.example.com/piranesi.jpg",
    "deepLinkUrl": "booklynn://book/book_piranesi",
    "format": "print",
    "startedAt": "2026-12-21T14:00:00.000Z",
    "endedAt": "2026-12-21T14:30:00.000Z",
    "activeDurationSeconds": 1800,
    "pagesRead": 25,
    "currentPage": 120,
    "totalPages": 272
  }
}
```

### Supported Booklynn Event Types (27)

- **Reading:** `reading.session.completed`, `reading.session.updated`, `reading.session.deleted`, `reading.progress.updated`, `reading.book.started`, `reading.book.completed`, `reading.book.updated`, `reading.book.removed`
- **Audiobooks:** `audiobook.session.completed`, `audiobook.session.updated`, `audiobook.session.deleted`, `audiobook.progress.updated`, `audiobook.completed`
- **Goals, Streaks & Milestones:** `reading.goal.updated`, `reading.streak.updated`, `reading.milestone.completed`
- **Optional Journal (disabled by default):** `reading.review.created`, `reading.review.updated`, `reading.review.deleted`, `reading.highlight.created`, `reading.highlight.updated`, `reading.highlight.deleted`, `reading.annotation.created`, `reading.annotation.updated`, `reading.annotation.deleted`, `reading.voice_note.created`, `reading.voice_note.deleted`

### Audiobook Data Integrity Rule
- Audiobook events send `listeningDurationSeconds` and `playbackProgressPct`.
- **Never populate `pagesRead` from audiobook playback duration.** Dear, Life ignores `pagesRead` on audiobook events both server-side and client-side.
- Print and audiobook completions sharing the same `bookId` are deduplicated when counting books.

### File Privacy Rule
- **Never send EPUB, PDF, raw audio files, or private un-signed file paths.** Only send metadata + safe `https://` cover URLs + optional user-consented text/transcripts.

---

## 9. Idempotency, Ordering & Retry Policy

- Unique constraint: `(provider_id, external_event_id)` in `integration_events`. Duplicate deliveries return `200 { status: "duplicate" }`.
- Ordering: events carry monotonically increasing integer `recordVersion` per `externalRecordId`. Stale versions (`incoming < stored`) are safely ignored.
- Recommended Railway outbox retry backoff: `5s → 30s → 2m → 10m → 1h` (max 8 attempts before surfacing error in Booklynn settings).
- Historical backfill: send in chronological batches of 1–100 events via `/integration-events/batch-import`.

---

## 10. Error Codes

| Code | HTTP | Meaning |
| --- | --- | --- |
| `INVALID_SIGNATURE` | 401 | HMAC verification failed. |
| `TIMESTAMP_OUT_OF_WINDOW` | 401 | Timestamp skew exceeded. |
| `NONCE_REPLAY` | 401 | Nonce already seen. |
| `CODE_INVALID_OR_EXPIRED` | 400 | Link code expired, unknown, or already consumed. |
| `EXTERNAL_ACCOUNT_CONFLICT` | 409 | Booklynn account already linked to another Dear, Life user. |
| `CONNECTION_INACTIVE` | 404 | No active connection for provider + `externalAccountId`. |
| `PERMISSION_DENIED` | 200 | Accepted & logged as skipped (user disabled category). |
| `RATE_LIMITED` | 429 | Retry after backoff window. |

---

## 11. Permission Model (15 Categories)

Default **enabled**: `reading_time`, `pages_read`, `reading_progress`, `audiobook_listening_time`, `completed_books`, `bookshelf_metadata`, `reading_habits`, `reading_goals`, `reading_streaks`, `achievements`.

Default **disabled (explicit opt-in)**: `calendar_activity`, `book_reviews`, `highlights`, `annotations`, `voice_notes`.

Permissions are enforced server-side in `integration-events` and mirrored in `Connected Apps`.

---

## 12. Deep-Link Contract

- Open pairing screen in Booklynn: `booklynn://link?code=<code>&state=<state>`
- Open specific book in Booklynn: `booklynn://book/<url-encoded-externalBookId>`
- Open Booklynn library fallback: `booklynn://library`
- Only `booklynn://` and `https://` URLs are allowed.

---

## 13. Required Changes in Booklynn (For Separate Implementation)

### A. Neon PostgreSQL
Add tables:
- `dear_life_links` (`user_id`, `dear_life_connection_id`, `status`, `enabled_permissions_json`, `linked_at`, `revoked_at`)
- `integration_outbox` (`id`, `event_id` unique, `event_type`, `external_record_id`, `record_version`, `payload_json`, `status`, `attempts`, `next_retry_at`, `last_error`)

### B. Railway Backend
1. Store `DEAR_LIFE_BASE_URL` and `BOOKLYNN_WEBHOOK_SECRET` in Railway env vars.
2. Add authenticated endpoints: `POST /dear-life/pair`, `POST /dear-life/sync`, `POST /dear-life/disconnect`.
3. Implement canonical HMAC-SHA256 signer + outbox worker with exponential backoff.
4. Emit versioned v1.0 events on reading/audiobook session completion, updates, deletions, book status changes, and user-permitted journal items.

### C. Flutter App
1. Register deep-link handler for `booklynn://link` and `booklynn://book/:id`.
2. Add **Connected Apps → Dear, Life** screen showing pairing status, last sync time, manual sync trigger, and disconnect action.
3. Pass single-use pairing code to Railway `POST /dear-life/pair` (never store `BOOKLYNN_WEBHOOK_SECRET` in the Flutter binary).

---

## 14. Automated & E2E Testing

Run Dear, Life's unit & integration suite locally:

```bash
npx tsx --test src/lib/integrations/__tests__/integrations.test.ts
```

Note: unit tests validate the event processor, permission enforcement, idempotency, HMAC signing/skew/replay logic, midnight-crossing calendar splits, habit rollback, audiobook separation, and disconnect behavior using deterministic local fixtures. **Live cross-app E2E verification requires deploying the SQL migration, Edge Functions, and Booklynn's Railway/Flutter pairing.**

---

## 15. Known Limitations & Completion Matrix

| Feature | Status |
| --- | --- |
| Additive SQL migration + RLS + `delete_my_account` cascade | Ready (needs deployment to live Supabase) |
| Edge Functions (`link`, `events`, `connections`) + HMAC/nonce | Ready (needs deployment & secrets) |
| Extensible registry (`booklynn` pending, `kitty_bites` planned) | Complete; `kitty_bites` remains an internal compatibility ID and is labeled **Nourishment** in the UI. |
| Connected Apps UI (Settings tab + header shortcut) | Complete |
| Illustrated `BooklynnReadingWidget` (all 7 states) | Complete |
| Bookshelf imported distinction + safe cover + deep link | Complete |
| Reading habit auto-completion rules + manual preservation | Complete |
| Reading goals (`daily_minutes`, `pages`, `audiobook`, `books`) | Complete |
| Optional Calendar reading activity layer + midnight split | Complete |
| Optional Journal reviews/highlights/annotations/voice notes | Complete |
| Automated unit test suite (20 scenarios) | Complete (see verification output) |
| Live Booklynn Railway / Neon / Flutter pairing & E2E sync | **Pending (Booklynn repo untouched)** |
| Automatic client pull from `external_activity_records` on login | Ready to wire once Edge Functions are deployed |
