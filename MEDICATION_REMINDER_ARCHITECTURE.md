# Medication Reminder Architecture

## Current status

No medication domain, medication schedule, dose occurrence, private attachment,
or durable native reminder scheduler was found in the audited repository. This
document records the safety and design gates only; it is not an implemented
medical feature or a prescribing workflow.

## Data separation required before implementation

1. **User-entered medication:** name, strength, form, prescribed dose/unit,
   instructions, dates, notes, optional prescriber and private attachments.
2. **Schedule definition:** user-entered local time(s), recurrence, timezone,
   course boundaries, enabled reminder state, and schedule version. Keep
   schedule edits separate from historical occurrences.
3. **Dose occurrence:** unique stable occurrence ID, medication/schedule IDs,
   intended local time, scheduled instant, timezone/version, and status
   (`upcoming`, `due`, `snoozed`, `taken`, `skipped`, or `unconfirmed`).
4. **Dose log:** explicit confirmation timestamp, actual time, optional note,
   correction/audit history, and idempotency key.
5. **Inventory/refill:** user-entered stock and unit, refill threshold/date,
   and adjustments; decrement only from compatible, confirmed doses.
6. **Reminder job:** occurrence ID, platform/device, scheduled delivery, job
   version, cancellation/update state, and delivery result where known.

Every user-owned table requires authenticated ownership enforcement, RLS,
restricted grants, validation, and export/deletion behavior. Private documents
must use a private storage bucket and confirmed owner-scoped policies. No
medication name, schedule, or journal text should go to AI by default.

## Scheduling and dose safety

- Generate a deterministic unique occurrence ID for each medication schedule
  occurrence and make all confirmation writes idempotent.
- Store schedule timezone and local intent separately from the computed UTC
  instant; present timezone changes for review. Do not silently reinterpret
  prescribed intervals during travel or daylight-saving changes.
- On schedule edits, version the definition and reconcile future reminders
  without rewriting historical occurrences.
- Confirmed doses update other devices via sync and cancel or supersede pending
  local reminders when the platform supports it.
- Notification open/dismiss/snooze, routine completion, character animation,
  and medicine-cabinet interaction never confirm consumption.
- An overdue dose remains unconfirmed; never advise doubling or taking a missed
  dose. Display the user's own instructions and advise asking their pharmacist
  or prescriber when uncertain.
- Refill estimates use confirmed doses only when dose/inventory units match.

## Platform boundaries

Browser JavaScript timers are not durable when a tab closes or a device
restarts. The current repository only showed browser Notification API helpers;
it did not show a native scheduled-notification plugin or a configured push
sender. A future implementation needs platform scheduling and explicit
permission handling, plus a clear fallback when permission is denied or a
platform cannot guarantee delivery. Do not label reminders emergency-grade or
guaranteed.

Before any medication launch, test closed-app delivery, restart, offline
confirmation, duplicate delivery, snooze, timezone/DST/travel, account
isolation, concurrent devices, schedule edit/cancel, private export, and
notification privacy on physical supported devices.
