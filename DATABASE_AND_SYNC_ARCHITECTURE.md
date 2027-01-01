# Database and Synchronization Architecture

## Verified repository baseline

- Supabase PostgreSQL migrations are additive and include owner-scoped RLS
  source policies for reviewed user records. Actual deployed migration versions,
  live policies, and production data were not inspected.
- `journal_records(user_id, record_key, payload)` is the flexible cloud snapshot
  store. Planner snapshots and nutrition state use stable record keys.
- The Planner stores account-scoped IndexedDB state, a local record cache, a
  deduplicated mutation outbox, and recovery copies. A localStorage fallback is
  also present.
- Nutrition state uses an account-derived localStorage key and queues a cloud
  snapshot for authenticated synchronization.
- The sync client has retries/backoff, conditional compare-write calls, merge
  conflict detection, reviewed conflict paths, and a Supabase Realtime
  subscription. This is not proof of crash-safe or exactly-once behavior.
- Existing relational tables cover profile, push subscription, media, Booklynn
  integration, food/custom-food logs, meal plans, recipes, pantry/groceries,
  hydration, sleep, fasting, and body measurements.
- No room/world, devotional, mythology, or medication schema was found.

## Safety constraints for future migrations

Do not reset or rewrite production data. Before adding a domain schema, inspect
the live migration history only in an authorized non-production environment.
Prefer additive tables/columns and preserve existing record IDs and snapshots.
Require ownership foreign keys, restrictive grants, RLS policies, validation,
indexes, unique/idempotency constraints, and deletion/export behavior. Do not
put service-role credentials in browser bundles. Sensitive medical and
devotional data must have explicit privacy/export controls and must not be sent
to unrelated AI or integrations.

## Proposed synchronization shape (not implemented)

Keep stable client-generated IDs and a version/revision per record. Write local
state and its durable mutation together in one local transaction, then perform
authenticated conditional upload. Use idempotency keys for retried writes,
tombstones for synchronized deletion, bounded retry/backoff, conflict reporting,
and version-aware pull. Never accept a stale pull over a pending local mutation.
Per-domain entities should remain authoritative and auditable; a JSON snapshot
may be a compatibility/import boundary, not a substitute for every required
domain invariant.

Time-based records need explicit timezone semantics. Medication schedule
definitions must be separate from dose occurrences and logs; a dose occurrence
must have a stable unique ID and confirmation must be explicit, versioned, and
idempotent. Daily mythology selection must be deterministic and account-aware
across devices. Neither domain is implemented in the current repository.

## Verification state

Local sync/merge unit tests are included in the 82-test baseline. No authenticated
multi-device session, live RLS check, production migration, background-sync
recovery, or concurrent offline-write scenario was run. Those remain
implemented-but-awaiting-verification or externally blocked, not complete.
