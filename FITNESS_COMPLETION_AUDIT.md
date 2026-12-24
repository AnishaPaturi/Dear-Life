# Fitness completion audit

## Evidence and scope
Repository main inspected through fitness goal validation commit dfe0066. CI run 51350932345 succeeded. CI success is not physical-device or production integration evidence.

| Requirement | Classification | Evidence / gap |
|---|---|---|
| Manual workout history and weekly plan | Partially implemented | FitnessView and PlannerContext implement editing and logging; device E2E pending. |
| Live workout timer and recovery | Partially implemented | Account-scoped device storage, stable IDs, pause/resume, committed-history check; runtime failure and multi-tab tests pending. |
| Timer lifecycle unit tests | Implemented and verified | tests/fitnessSession.test.ts; CI run 51350211441 passed. |
| Fitness goals | Partially implemented | Shared validation in dfe0066; CI passed, UI and import paths require testing. |
| Dedicated FitnessContext | Missing | Fitness currently uses PlannerContext. A separate context is not automatically necessary. |
| Guided exercise progression | Missing | Timer and manual review do not implement guided progression. |
| Fitness onboarding | Missing | Current FitnessSettings only contains activity/step/workout targets and units. |
| Adaptive workout generation | Missing | No generator identified in inspected FitnessView or fitness-specific files. |
| AI workout Edge Function | Missing | Repository functions include gemini-nutrition but no dedicated workout function. |
| Cross-device active session | Missing | Active session is device-local. |
| Cloud history synchronization | Partially implemented | Shared planner synchronization exists; Fitness-specific live E2E pending. |
| Today, Planner, Kitty Bites, Wellness, Habits, Growth, Journal, notifications | Partially implemented | Integration-specific evidence not yet collected; no completion claim. |
| Domain events and widget publishing | Partially implemented | Fitness-specific end-to-end evidence not yet collected. |
| Physical iPhone verification | Blocked by external infrastructure | Requires installed current IPA and device testing. |

## Personalization prerequisites
Collect optional experience level, preferred activities, equipment, available days, preferred duration and recovery preferences. Do not infer fitness capacity from step targets alone. Preserve existing schedules; preview proposed changes and require explicit acceptance. Keep manual planning available. Do not treat a nutrition AI function as a workout generator.

## Next verification
Audit existing weekly plan editor and defaults; validate plan data at the shared state boundary. Add regression tests. Review integration paths before adding a new broad feature cycle.

## Follow-up audit: personalization and guided sessions
- Personalization editor and optional shared preferences: partially implemented; CI 51363805391 passed, device and sync tests pending.
- Rule-based weekly plan preview and explicit approval: partially implemented; CI 51366099378 passed. Not AI generation.
- Equipment-aware focus labels: partially implemented; no individual exercise prescription or equipment inventory.
- Guided exercise progression: missing. FitnessView creates manual exercise/set drafts, while active session stores ID and timing only. A guided player would need a persisted exercise sequence, current exercise/set, completion/skip state and recovery behavior. Do not conflate timer recovery with guided progression.

## Guided player and integration follow-up
- Guided strength exercise selection, set progression, skip and device-local recovery: partially implemented; CI 51370370953 passed. Browser/iPhone lifecycle not verified.
- History: stable completion ID and completed-only conversion; local persistence acknowledgment exists. Latest conversion tests pending CI. Cross-device duplicates and interrupted completion not end-to-end verified.
- TodayDashboard directly reads workouts, steps and fitness goals: partially implemented, source verified only.
- PlannerView, GrowthView, KittyBitesView and achievements utility: no direct workout/fitness references found in inspected files. Indirect integration not yet established.
- Domain event type workout.completed exists; publication not established by this audit. Widget bridge inspected but no direct fitness references found; snapshot producer requires separate inspection.

## Planner and Today integration
- Planner now reads the shared recurring fitness plan in day/week views and selected-date summary in month view. No calendar records are generated; no timed scheduling or completion inference. Partially implemented, CI and runtime pending.
- Today now shows the approved daily target separately from logged activity. Partially implemented, runtime pending.
- Previous completion safeguards CI 51489143649 passed.


## Fitness widget and domain event follow-up

- Partially implemented: workout.completed emitted after local IndexedDB acknowledgement for newly logged workouts. In-memory pending IDs are not a durable event outbox; no cross-device exactly-once guarantee.
- Partially implemented: Fitness-only widget snapshot, opt-in settings, serialized publishing/clearing, authenticated Planner publisher, Swift reference optional decoder. Web CI run 51515348348 passed. Native extension compilation, registration, deep-link handling and physical device testing remain unverified.
- Partially implemented: widget metrics and isolated snapshot regression tests added; latest CI pending. These do not exercise native refresh or logout races.
- Partially implemented: Growth fitness achievements and consistency heatmap; web CI run 51505015572 passed, no dedicated achievement regression tests.


## Fitness, Kitty Bites and Wellness integration

- Partially implemented: Kitty Bites reads date-matched workout history and recorded energy without adjusting nutrition targets or duplicating records. Shared hydration logging uses PlannerContext and saved serving size.
- Implemented and verified (pure calculations): daily activity and hydration deduplication, invalid value filtering, missing versus zero energy. CI 51517803205 passed.
- Partially implemented: Home, Fitness, Kitty Bites, Wellness and widget totals use shared helpers where applicable. Weekly regression test added; latest CI and cross-device verification pending.
- Missing or unverified: AI adaptive workout generation, onboarding completion, Journal and notification integration, durable event delivery, native WidgetKit packaging and physical iPhone end-to-end testing. Do not classify the overall Fitness module as complete.


## Phase 7 — Adaptive and optional AI Fitness verification

- Implemented and verified (CI): local adaptive planning, conservative duration adjustment and regression tests; AI response validation tests; optional Gemini preview frontend and stale-baseline guard. CI runs 51519455230, 51520544774, 51522349001, 51522463738 succeeded.
- Partially implemented: gemini-fitness Edge Function deployed ACTIVE v2 with JWT verification, explicit server activation gate, authenticated user check, bounded schedule payload, 15-second upstream timeout and quota RPC. No live authenticated Gemini request verified.
- Implemented and verified (database access checks only): private quota schema denies authenticated direct schema access; RLS enabled; anonymous execute denied; authenticated execute granted; reservation without user identity returns false.
- Partially implemented: five requests per UTC day and 60-second cooldown; authenticated sequential and concurrent enforcement not tested. Project-wide spending cap not implemented.
- Partially implemented: frontend explicit consent, local fallback and approval; actual offline, error and physical iOS behavior not verified.
- Blocked by external infrastructure: authenticated end-to-end testing requires a test account/session; activation secret state and upstream Gemini availability not independently verified. Do not enable AI until verified and usage controls reviewed.


## Phases 8–10: Habits, Journal and reminders
- Habits: derived workout progress, activity filters, daily/weekly/monthly display, streaks, goals, achievements, Today and Growth integrated; regression CI 51566830283 passed. Widgets and physical cross-device verification remain partial.
- Journal: read-only selected-date workout summary and optional reflection; CI 51566995549 passed. No automatic journal entries or draft mutation introduced.
- Reminders: opt-in validated settings and foreground account-scoped scheduler, local time 60-minute window, rest-day and completed-workout suppression; CI 51568325346 passed. Eligibility regression tests added, awaiting CI. Local storage reservation and in-process lock are not atomic across tabs or devices. Closed-app Web Push/native scheduling and physical iOS delivery remain unverified. Notification API acceptance is not proof of user-visible delivery.


## Phase 11.1 — Consolidated current status (supersedes earlier status tables)

Latest inspected CI: 51568640156 succeeded (TypeScript, automated tests and web build workflow). Earlier sections are historical evidence, not current classifications.

| Requirement | Current classification | Evidence and remaining gate |
|---|---|---|
| Manual history, goals and weekly planning | Partially implemented | Shared state and validation; actual device CRUD and cloud round trip pending. |
| Timer and guided strength player | Partially implemented | Stable IDs, local recovery, set progression, rest deadline, committed-history acknowledgement; lifecycle E2E pending. |
| Timer, guided progression and plan calculation unit tests | Implemented and verified | CI 51350211441, 51370370953, 51366099378, 51519455230. |
| Fitness personalization | Partially implemented | Optional preferences and setup gate; device onboarding pending. |
| Local adaptive plan and AI response validation | Implemented and verified (pure logic) | CI 51519455230 and 51520544774. |
| Live AI generation | Partially implemented | Deployed gated function and quota; authenticated live calls and concurrency unverified. Keep activation unchanged. |
| Today, Planner, Kitty Bites, Wellness, Habits, Growth and Journal | Partially implemented | Source integrations and web CI passed; authenticated cross-module device scenario pending. |
| Habit progress and daily wellness calculations | Implemented and verified (pure logic) | CI 51566830283 and 51517803205. |
| Foreground reminder eligibility | Implemented and verified (pure logic) | CI 51568640156. |
| Actual notification delivery | Partially implemented | Foreground scheduler; permission and delivery on real devices pending. |
| Cross-device active session | Missing | Device-local by design; do not claim active timer handoff. |
| Durable workout event outbox | Missing | Current pending event IDs are in memory. |
| Fitness widget | Partially implemented | Snapshot and reference Swift implementation; native packaging and device refresh unverified. |
| Dedicated FitnessContext | Missing as a separate abstraction | Existing PlannerContext owns Fitness state; no requirement to duplicate state merely for naming. |
| Closed-app reminders | Missing | No native scheduler or configured push sender verified. |
| Authenticated cloud and physical iPhone E2E | Blocked by external infrastructure | Requires test account/session and installed current IPA. |
| Dependency security review | Partially implemented | Prior npm ci reported four moderate and one high vulnerability; package-specific audit and remediation pending. |

Release gate: verify authenticated create/edit/delete and reload across web and iOS, timer interruption and recovery, account isolation, native widget availability, actual reminder delivery, and dependency findings. Do not mark the overall module fully verified on CI evidence alone.


## Phase 11.2 — Persistence source review
- saveWorkout uses stable completion IDs and rejects duplicate completion IDs; edit maps by ID, delete filters by ID, undo avoids duplicate IDs.
- savePlannerState awaits IndexedDB transaction completion and writes account-scoped fallback; only IndexedDB success acknowledges live completion. Success toast is emitted before persistence confirmation.
- Cloud mutation queue is separate from local planner persistence and debounced 450 ms. Dirty flag clears before queue persistence succeeds; pagehide/beforeunload async flush is best effort. Abrupt termination and queue failure can leave local history without a durable cloud mutation. Do not claim crash-safe synchronization.
- queueRecordWrite persists mutation before network flush and flushOutbox verifies session ownership. Authenticated cloud round trip, conflict resolution and restart recovery remain unverified.
- Next gate: review startup reconciliation and atomic local/outbox persistence before changing shared synchronization; test workout create/edit/delete, independent IDs and concurrent conflicts. No production changes made in this review.


## Phase 11.2.1–11.2.8 — Persistence corrections and verification
- Queue failure warnings and dirty-state restoration: ccc6786, CI 51569409732 passed.
- Optional atomic Planner state/cache/outbox transaction: 60d721a, CI 51569626674 passed; connected sync API and Planner callers in 003b74a/f12451e, CI 51569796659 passed.
- Removed 450ms pre-queue debounce: 3101887, CI 51570181159 passed.
- Authenticated dirty-state completion acknowledgement awaits queue persistence: 18d4370, CI 51570528774 passed.
- Startup accepts pending cached snapshot and workout toast no longer claims immediate success: ea63ad6, CI 51571278178 passed.
- Six workout-specific snapshot merge regression tests: 0c9ae0d, CI 51571391682 in progress at review time.
- Classification: partially implemented. CI success is not proof of transaction rollback or authenticated runtime recovery. Lifecycle flush still saves separately, dirty flag and in-flight writes can race, stale cached startup payload may race queue changes, failed queue persistence lacks automatic retry, legacy unqueued edits can be lost, and completion events are not durable. Confirmed success feedback, physical restart and cross-device tests remain outstanding. No claim of crash-safe persistence.


## Phase 11.3 — Timer and guided workout recovery
- 6ad216c: synchronous active timer storage on transitions; CI 51571667808 passed.
- e9b5117: stop expired rest intervals and refresh on visibility/focus; CI 51572046288 passed.
- 3faa6f8: reject stale guided actions and mismatched workout IDs; CI 51572292291 passed.
- 82d99be: show pending local completion acknowledgement; CI 51572393133 passed.
- f81a979: interrupted guided recovery, replay rejection and simulated storage failure tests; workflow evidence at review: [{"id":51572744456,"conclusion":"success","status":"completed"}].
- Classification: partially implemented. Pure timer and guided logic has automated coverage; actual iPhone termination, rapid taps, native storage failure, review draft recovery, automatic failed-save retry and multi-tab/device coordination are not verified or implemented. Pending status does not prevent manual discard. Timer uses wall-clock time and is vulnerable to clock adjustments. No claim of native background execution or crash-safe completion.


## Phase 11.4 — Cross-module source review
All seven module reviews completed. CI evidence for changes: Today/Fitness selected-day totals f6882a1 (51573308452 success); Planner actual vs planned cf26706 (51573483021 success); Kitty Bites energy clarification f2f12eb (51573611857 success); Wellness movement 9f18081 (51574222645 success); Habits shared progress 7bd86b3 (51574624188 success); Growth heatmap 57eff45 (51575925424 success).
Journal source reviewed: selectedDate drives dailyActivity memo, count and minutes, conditional movement reflection; no automatic journal writes. No correction necessary for this scope.
Classification: partially implemented overall. Shared calculations and existing unit tests support consistency, but CI is not authenticated web/iPhone end-to-end evidence. Planner actual totals are not plan completion; month view selected date only. Nutrition goals remain independent. Wellness movement is today's summary. Habit history can predate creation; Growth badges are not revoked and achievement-specific regression coverage remains outstanding. Journal reflection remains optional and read-only. No new feature cycle required for these reviews.
