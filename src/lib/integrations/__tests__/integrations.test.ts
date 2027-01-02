import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import { createEmptyState } from '../../../store/defaults';
import { PlannerState } from '../../../types/planner';
import { computeGoalProgress } from '../../../utils/achievements';
import { buildBooklynnDeepLink } from '../booklynnHandler';
import {
  aggregateReadingByDate,
  computeReadingGoalProgress,
  countUniqueCompletedBooks,
  disconnectProviderInState,
  processIntegrationEvent,
  splitSessionAcrossDays,
} from '../processor';
import {
  BOOKLYNN_PERMISSIONS,
  INTEGRATION_PROVIDERS,
  createDefaultPermissions,
  createInitialIntegrationState,
} from '../registry';
import { IntegrationEventEnvelope, PermissionMap } from '../types';
import { isSafeBooklynnDeepLink, isSafeExternalUrl, validateIncomingEvent } from '../validators';

// Test-only local HMAC signing & verification helpers mirroring Edge Function crypto.ts
function signWebhookPayload(secret: string, timestamp: string, nonce: string, rawBody: string): string {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(`${timestamp}.${nonce}.${rawBody}`);
  return `v1=${hmac.digest('hex')}`;
}

function verifyWebhookRequest(opts: {
  secret: string;
  signature: string;
  timestamp: string;
  nonce: string;
  rawBody: string;
  nowMs: number;
  maxSkewSeconds?: number;
  seenNonces: Set<string>;
}): { ok: boolean; reason?: string } {
  const maxSkew = (opts.maxSkewSeconds ?? 300) * 1000;
  const tsMs = Number(opts.timestamp) * 1000;
  if (!Number.isFinite(tsMs) || Math.abs(opts.nowMs - tsMs) > maxSkew) {
    return { ok: false, reason: 'TIMESTAMP_OUT_OF_WINDOW' };
  }
  if (opts.seenNonces.has(opts.nonce)) {
    return { ok: false, reason: 'NONCE_REPLAY' };
  }
  const expected = signWebhookPayload(opts.secret, opts.timestamp, opts.nonce, opts.rawBody);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(opts.signature, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'INVALID_SIGNATURE' };
  }
  opts.seenNonces.add(opts.nonce);
  return { ok: true };
}

function createConnectedTestState(overrides?: {
  permissions?: Partial<PermissionMap>;
  calendarLayerEnabled?: boolean;
  includeAudiobooksInBookGoals?: boolean;
}): PlannerState {
  const base = createEmptyState();
  const intState = createInitialIntegrationState();
  intState.connections.booklynn = {
    ...intState.connections.booklynn,
    id: 'conn_test_1',
    status: 'connected',
    externalAccountId: 'bk_user_42',
    externalAccountLabel: 'Test Booklynn Account',
    connectedAt: '2026-12-20T10:00:00.000Z',
    permissions: {
      ...createDefaultPermissions(),
      ...overrides?.permissions,
    },
    calendarLayerEnabled: overrides?.calendarLayerEnabled ?? false,
    includeAudiobooksInBookGoals: overrides?.includeAudiobooksInBookGoals ?? false,
  };
  return {
    ...base,
    habits: [
      ...base.habits,
      {
        id: 'hab_read_auto',
        name: 'Read 20 minutes',
        category: 'Mind',
        icon: 'book',
        color: '#A62435',
        frequency: 'daily',
        targetCount: 1,
        createdAt: '2026-12-01',
        archived: false,
        integrationRule: {
          providerId: 'booklynn',
          enabled: true,
          condition: 'minutes',
          threshold: 20,
        },
      },
    ],
    books: [
      {
        id: 'book_manual_1',
        title: 'Existing manual book',
        author: 'Test Author',
        spineColor: '#B9A3E3',
        status: 'reading',
        totalPages: 120,
        pagesRead: 32,
        minutesRead: 0,
        notes: '',
        source: 'manual',
      },
    ],
    integrationState: intState,
  };
}

function makeEvent(partial: Partial<IntegrationEventEnvelope>): IntegrationEventEnvelope {
  return {
    schemaVersion: '1.0',
    eventId: partial.eventId ?? `evt_${Math.random().toString(36).slice(2, 10)}`,
    eventType: partial.eventType ?? 'reading.session.completed',
    providerId: partial.providerId ?? 'booklynn',
    externalAccountId: partial.externalAccountId ?? 'bk_user_42',
    externalRecordId: partial.externalRecordId ?? 'rec_1',
    occurredAt: partial.occurredAt ?? '2026-12-21T14:30:00.000Z',
    recordVersion: partial.recordVersion ?? 1,
    payload: partial.payload ?? {
      bookId: 'book_1',
      title: 'Piranesi',
      author: 'Susanna Clarke',
      format: 'print',
      startedAt: '2026-12-21T14:00:00.000Z',
      endedAt: '2026-12-21T14:30:00.000Z',
      activeDurationSeconds: 1800,
      pagesRead: 25,
      currentPage: 120,
      totalPages: 272,
    },
  };
}

describe('Dear, Life — Connected Apps & Booklynn Integration Suite', () => {
  // 1. Registry & honest defaults
  it('1. registers Booklynn as integration_pending and private journal permissions off by default', () => {
    const booklynn = INTEGRATION_PROVIDERS.find((p) => p.id === 'booklynn');
    assert.ok(booklynn);
    assert.equal(booklynn.availability, 'integration_pending');

    assert.equal(BOOKLYNN_PERMISSIONS.length, 15);
    const defaults = createDefaultPermissions();
    assert.equal(defaults.calendar_activity, false);
    assert.equal(defaults.book_reviews, false);
    assert.equal(defaults.highlights, false);
    assert.equal(defaults.annotations, false);
    assert.equal(defaults.voice_notes, false);
    assert.equal(defaults.reading_time, true);
    assert.equal(defaults.audiobook_listening_time, true);
  });

  it('keeps the nutrition integration ID while displaying its Nourishment name', () => {
    const nourishment = INTEGRATION_PROVIDERS.find((provider) => provider.id === 'kitty_bites');
    assert.ok(nourishment);
    assert.equal(nourishment.name, 'Nourishment');
    assert.equal(nourishment.availability, 'active');
  });

  // 2. Expired code & invalid HMAC signature
  it('2. rejects expired timestamp / linking code window', () => {
    const secret = 'test-secret-key';
    const rawBody = JSON.stringify({ eventId: 'evt_old' });
    const nowMs = Date.UTC(2026, 11, 21, 15, 0, 0);
    const expiredTs = String(Math.floor(nowMs / 1000) - 900); // 15 min old
    const sig = signWebhookPayload(secret, expiredTs, 'nonce_1', rawBody);
    const res = verifyWebhookRequest({
      secret,
      signature: sig,
      timestamp: expiredTs,
      nonce: 'nonce_1',
      rawBody,
      nowMs,
      seenNonces: new Set(),
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'TIMESTAMP_OUT_OF_WINDOW');
  });

  // 3. Invalid signature rejected
  it('3. rejects invalid HMAC-SHA256 webhook signature', () => {
    const rawBody = JSON.stringify({ eventId: 'evt_tampered' });
    const nowMs = Date.UTC(2026, 11, 21, 15, 0, 0);
    const ts = String(Math.floor(nowMs / 1000));
    const sig = signWebhookPayload('wrong-secret', ts, 'nonce_2', rawBody);
    const res = verifyWebhookRequest({
      secret: 'real-secret',
      signature: sig,
      timestamp: ts,
      nonce: 'nonce_2',
      rawBody,
      nowMs,
      seenNonces: new Set(),
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'INVALID_SIGNATURE');
  });

  // 4. Nonce replay attack blocked
  it('4. blocks replayed webhook nonce', () => {
    const secret = 'test-secret-key';
    const rawBody = JSON.stringify({ eventId: 'evt_replay' });
    const nowMs = Date.UTC(2026, 11, 21, 15, 0, 0);
    const ts = String(Math.floor(nowMs / 1000));
    const sig = signWebhookPayload(secret, ts, 'nonce_shared', rawBody);
    const seen = new Set<string>();

    const first = verifyWebhookRequest({
      secret,
      signature: sig,
      timestamp: ts,
      nonce: 'nonce_shared',
      rawBody,
      nowMs,
      seenNonces: seen,
    });
    const replay = verifyWebhookRequest({
      secret,
      signature: sig,
      timestamp: ts,
      nonce: 'nonce_shared',
      rawBody,
      nowMs,
      seenNonces: seen,
    });
    assert.equal(first.ok, true);
    assert.equal(replay.ok, false);
    assert.equal(replay.reason, 'NONCE_REPLAY');
  });

  // 5. Unauthorized account / user isolation
  it('5. rejects events targeting a mismatched or disconnected externalAccountId', () => {
    const state = createConnectedTestState();
    const res = processIntegrationEvent(
      state,
      makeEvent({ externalAccountId: 'other_users_booklynn_id' }),
    );
    assert.equal(res.outcome, 'connection_inactive');
    assert.equal(Object.keys(res.state.integrationState!.externalActivities).length, 0);
  });

  // 6. Duplicate event idempotency
  it('6. deduplicates duplicate eventId without double counting', () => {
    const state = createConnectedTestState();
    const evt = makeEvent({ eventId: 'evt_dup_1', externalRecordId: 'sess_dup' });
    const first = processIntegrationEvent(state, evt);
    assert.equal(first.outcome, 'processed');

    const second = processIntegrationEvent(first.state, evt);
    assert.equal(second.outcome, 'duplicate');
    const dateKey = Object.values(second.state.integrationState!.externalActivities)[0].dateKey;
    const agg = aggregateReadingByDate(second.state.integrationState!.externalActivities, dateKey);
    assert.equal(agg.readingMinutes, 30);
    assert.equal(agg.pagesRead, 25);
  });

  // 7. Reading session completion, update, and deletion
  it('7. handles session creation, update, and deletion cleanly', () => {
    const state = createConnectedTestState();
    const s1 = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_s1',
        externalRecordId: 'sess_1',
        recordVersion: 1,
        payload: {
          bookId: 'book_1',
          title: 'Piranesi',
          endedAt: '2026-12-21T14:30:00.000Z',
          activeDurationSeconds: 1800,
          pagesRead: 25,
        },
      }),
    );
    const dk = Object.values(s1.state.integrationState!.externalActivities)[0].dateKey;
    assert.equal(aggregateReadingByDate(s1.state.integrationState!.externalActivities, dk).readingMinutes, 30);

    // Update duration down to 10 min
    const s2 = processIntegrationEvent(
      s1.state,
      makeEvent({
        eventId: 'evt_s2',
        eventType: 'reading.session.updated',
        externalRecordId: 'sess_1',
        recordVersion: 2,
        payload: {
          bookId: 'book_1',
          title: 'Piranesi',
          endedAt: '2026-12-21T14:10:00.000Z',
          activeDurationSeconds: 600,
          pagesRead: 8,
        },
      }),
    );
    assert.equal(aggregateReadingByDate(s2.state.integrationState!.externalActivities, dk).readingMinutes, 10);

    // Delete session
    const s3 = processIntegrationEvent(
      s2.state,
      makeEvent({
        eventId: 'evt_s3',
        eventType: 'reading.session.deleted',
        externalRecordId: 'sess_1',
        recordVersion: 3,
        payload: { bookId: 'book_1', endedAt: '2026-12-21T14:10:00.000Z' },
      }),
    );
    assert.equal(aggregateReadingByDate(s3.state.integrationState!.externalActivities, dk).readingMinutes, 0);
  });

  // 8. Automatic habit completion & rollback
  it('8. auto-completes reading habit and rolls back when session drops below threshold', () => {
    const state = createConnectedTestState();
    const s1 = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_h1',
        externalRecordId: 'sess_h1',
        recordVersion: 1,
        payload: {
          bookId: 'b1',
          title: 'Circe',
          endedAt: '2026-12-21T16:30:00.000Z',
          activeDurationSeconds: 1500, // 25 min >= 20 min threshold
        },
      }),
    );
    const dk = Object.values(s1.state.integrationState!.externalActivities)[0].dateKey;
    assert.equal(s1.state.habitLogs[dk]?.hab_read_auto, 1);
    assert.equal(s1.state.habitCompletionSources?.[dk]?.hab_read_auto?.source, 'integration');

    // Roll back when deleted
    const s2 = processIntegrationEvent(
      s1.state,
      makeEvent({
        eventId: 'evt_h2',
        eventType: 'reading.session.deleted',
        externalRecordId: 'sess_h1',
        recordVersion: 2,
        payload: { endedAt: '2026-12-21T16:30:00.000Z' },
      }),
    );
    assert.equal(s2.state.habitLogs[dk]?.hab_read_auto, undefined);
  });

  // 9. Never overwrites manual habit completion
  it('9. preserves manual habit completions even if Booklynn session is deleted', () => {
    const base = createConnectedTestState();
    const dk = '2026-12-21';
    base.habitLogs[dk] = { hab_read_auto: 1 };
    base.habitCompletionSources = { [dk]: { hab_read_auto: { source: 'manual' } } };

    const s1 = processIntegrationEvent(
      base,
      makeEvent({
        eventId: 'evt_m1',
        eventType: 'reading.session.deleted',
        externalRecordId: 'sess_m1',
        payload: { endedAt: '2026-12-21T16:00:00.000Z' },
      }),
    );
    assert.equal(s1.state.habitLogs[dk]?.hab_read_auto, 1);
    assert.equal(s1.state.habitCompletionSources?.[dk]?.hab_read_auto?.source, 'manual');
  });

  // 10. Audiobook duration strictly separated from pages
  it('10. tracks audiobook listening time without fabricating pages read', () => {
    const state = createConnectedTestState();
    const res = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_audio_1',
        eventType: 'audiobook.session.completed',
        externalRecordId: 'aud_1',
        payload: {
          bookId: 'book_audio',
          title: 'Project Hail Mary',
          format: 'audiobook',
          endedAt: '2026-12-21T18:00:00.000Z',
          listeningDurationSeconds: 2700, // 45 min
          playbackProgressPct: 35,
          pagesRead: 999, // adversarial/erroneous value must be ignored
        },
      }),
    );
    const dk = Object.values(res.state.integrationState!.externalActivities)[0].dateKey;
    const agg = aggregateReadingByDate(res.state.integrationState!.externalActivities, dk);
    assert.equal(agg.audiobookMinutes, 45);
    assert.equal(agg.readingMinutes, 0);
    assert.equal(agg.pagesRead, 0);
  });

  // 11. Reading goals + audiobook inclusion toggle + deduplication
  it('11. deduplicates print + audiobook completions and respects includeAudiobooks toggle', () => {
    let state = createConnectedTestState({ includeAudiobooksInBookGoals: false });
    state = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_c1',
        eventType: 'reading.book.completed',
        externalRecordId: 'comp_1',
        payload: { bookId: 'same_book', title: 'Dune', format: 'print', endedAt: '2026-12-21T12:00:00.000Z', completed: true },
      }),
    ).state;
    state = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_c2',
        eventType: 'audiobook.completed',
        externalRecordId: 'comp_2',
        payload: { bookId: 'same_book', title: 'Dune', format: 'audiobook', endedAt: '2026-12-21T13:00:00.000Z', completed: true },
      }),
    ).state;
    state = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_c3',
        eventType: 'audiobook.completed',
        externalRecordId: 'comp_3',
        payload: { bookId: 'audio_only_book', title: 'Atomic Habits', format: 'audiobook', endedAt: '2026-12-21T14:00:00.000Z', completed: true },
      }),
    ).state;

    // Count excluding audio-only books -> only 1 synced completed book (+ any manual completed books)
    const manualCompleted = state.books.filter((b) => b.source !== 'booklynn' && b.status === 'completed').length;
    assert.equal(countUniqueCompletedBooks(state, { includeAudiobooks: false, datePrefix: '2026' }), manualCompleted + 1);
    assert.equal(countUniqueCompletedBooks(state, { includeAudiobooks: true, datePrefix: '2026' }), manualCompleted + 2);

    const pct = computeReadingGoalProgress(
      state,
      {
        id: 'g_read',
        title: 'Finish 2 books',
        category: 'Reading',
        horizon: 'short-term',
        targetDate: '2026-12-31',
        notes: '',
        progressMode: 'reading',
        readingMetric: 'annual_books',
        readingTarget: manualCompleted + 2,
        includeAudiobooks: true,
        manualProgress: 0,
        linkedHabitIds: [],
        linkedTaskIds: [],
        milestones: [],
        completed: false,
        archived: false,
        createdAt: '2026-12-01',
      },
      '2026-12-21',
    );
    assert.equal(pct, 100);
  });

  // 12. Bookshelf updates preserve manual books
  it('12. updates synced books without modifying or removing manual bookshelf books', () => {
    const base = createConnectedTestState();
    const manualCount = base.books.length;
    const res = processIntegrationEvent(
      base,
      makeEvent({
        eventId: 'evt_bk1',
        eventType: 'reading.book.started',
        externalRecordId: 'bk_ext_start',
        payload: {
          bookId: 'bk_xyz',
          title: 'The Overstory',
          author: 'Richard Powers',
          isbn: '9780393635522',
          format: 'ebook',
          totalPages: 502,
          currentPage: 12,
        },
      }),
    );
    assert.equal(res.state.books.length, manualCount + 1);
    const imported = res.state.books.find((b) => b.externalBookId === 'bk_xyz');
    assert.ok(imported);
    assert.equal(imported.source, 'booklynn');
    assert.equal(imported.deepLinkUrl, 'booklynn://book/bk_xyz');
  });

  // 13. Calendar activity layer & midnight-crossing session splitting
  it('13. splits midnight-crossing sessions into separate calendar day slices', () => {
    const slices = splitSessionAcrossDays('2026-12-21T23:40:00', '2026-12-22T00:25:00');
    assert.equal(slices.length, 2);
    assert.equal(slices[0].dateKey, '2026-12-21');
    assert.equal(slices[0].endMinutes, 1440);
    assert.equal(slices[1].dateKey, '2026-12-22');
    assert.equal(slices[1].startMinutes, 0);
    assert.equal(slices[1].endMinutes, 25);

    const state = createConnectedTestState({ calendarLayerEnabled: true, permissions: { calendar_activity: true } });
    const res = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_cal1',
        externalRecordId: 'sess_cal1',
        payload: {
          bookId: 'b1',
          title: 'Night Reading',
          startedAt: '2026-12-21T23:40:00',
          endedAt: '2026-12-22T00:25:00',
          activeDurationSeconds: 2700,
        },
      }),
    );
    const importedEvents = res.state.events.filter((e) => e.source === 'integration');
    assert.equal(importedEvents.length, 2);
  });

  // 14. Private journal categories disabled by default
  it('14. blocks highlights/reviews/annotations/voice notes when permission is disabled', () => {
    const state = createConnectedTestState();
    const res = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_priv_1',
        eventType: 'reading.highlight.created',
        externalRecordId: 'hl_1',
        payload: {
          bookId: 'b1',
          title: 'Piranesi',
          textContent: 'The Beauty of the House is immeasurable.',
        },
      }),
    );
    assert.equal(res.outcome, 'ignored_permission');
    assert.equal(res.state.journalEntries.filter((j) => j.source === 'integration').length, 0);
  });

  // 15. Optional journal import allowed once user opts in
  it('15. imports review into journal with source attribution only when enabled', () => {
    const state = createConnectedTestState({ permissions: { book_reviews: true } });
    const res = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_rev_1',
        eventType: 'reading.review.created',
        externalRecordId: 'rev_1',
        payload: {
          bookId: 'b1',
          title: 'Piranesi',
          author: 'Susanna Clarke',
          pageRef: '272',
          textContent: 'Quiet, haunting, unforgettable.',
        },
      }),
    );
    assert.equal(res.outcome, 'processed');
    const note = res.state.journalEntries.find((j) => j.externalRecordId === 'rev_1');
    assert.ok(note);
    assert.equal(note.source, 'integration');
    assert.equal(note.bookTitle, 'Piranesi');
  });

  // 16. Historical batch import (sequential idempotent)
  it('16. processes historical batch events cleanly and ignores duplicates', () => {
    let state = createConnectedTestState();
    const batch = [
      makeEvent({ eventId: 'b_1', externalRecordId: 'h_1', payload: { endedAt: '2026-11-01T10:30:00Z', activeDurationSeconds: 1200, pagesRead: 15 } }),
      makeEvent({ eventId: 'b_2', externalRecordId: 'h_2', payload: { endedAt: '2026-11-02T10:30:00Z', activeDurationSeconds: 1800, pagesRead: 22 } }),
      makeEvent({ eventId: 'b_1', externalRecordId: 'h_1', payload: { endedAt: '2026-11-01T10:30:00Z', activeDurationSeconds: 1200, pagesRead: 15 } }),
    ];
    for (const evt of batch) {
      state = processIntegrationEvent(state, evt).state;
    }
    const keys = Object.keys(state.integrationState!.externalActivities);
    assert.equal(keys.length, 2);
  });

  // 17. Out-of-order stale recordVersion rejected
  it('17. ignores stale out-of-order events with older recordVersion', () => {
    const base = createConnectedTestState();
    const v2 = processIntegrationEvent(
      base,
      makeEvent({
        eventId: 'evt_v2',
        eventType: 'reading.session.updated',
        externalRecordId: 'sess_order',
        recordVersion: 2,
        payload: { endedAt: '2026-12-21T14:30:00Z', activeDurationSeconds: 2400, pagesRead: 40 },
      }),
    );
    const v1 = processIntegrationEvent(
      v2.state,
      makeEvent({
        eventId: 'evt_v1',
        eventType: 'reading.session.completed',
        externalRecordId: 'sess_order',
        recordVersion: 1,
        payload: { endedAt: '2026-12-21T14:30:00Z', activeDurationSeconds: 300, pagesRead: 5 },
      }),
    );
    assert.equal(v1.outcome, 'ignored_stale');
    assert.equal(
      v1.state.integrationState!.externalActivities['booklynn:sess_order'].activeDurationSeconds,
      2400,
    );
  });

  // 18. URL & deep-link safety validation
  it('18. blocks unsafe javascript:/data: cover URLs and invalid deep links', () => {
    assert.equal(isSafeExternalUrl('https://covers.example.com/a.jpg'), true);
    assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
    assert.equal(isSafeExternalUrl('data:text/html,<script>'), false);
    assert.equal(isSafeBooklynnDeepLink('booklynn://book/123'), true);
    assert.equal(isSafeBooklynnDeepLink('javascript:alert(1)'), false);
    assert.equal(buildBooklynnDeepLink('abc 123'), 'booklynn://book/abc%20123');
    const badEnv = validateIncomingEvent({ schemaVersion: '9.9' });
    assert.equal(badEnv.ok, false);
  });

  // 19. Disconnect keep vs remove imported data
  it('19. supports disconnect keeping data or removing imported Booklynn records only', () => {
    let state = createConnectedTestState({ permissions: { book_reviews: true } });
    const initialManualBooks = state.books.length;
    state = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_d_bk',
        eventType: 'reading.book.started',
        externalRecordId: 'd_bk',
        payload: { bookId: 'bk_rm', title: 'Synced Book', author: 'Author' },
      }),
    ).state;
    state = processIntegrationEvent(
      state,
      makeEvent({
        eventId: 'evt_d_rev',
        eventType: 'reading.review.created',
        externalRecordId: 'd_rev',
        payload: { bookId: 'bk_rm', title: 'Synced Book', textContent: 'Review text' },
      }),
    ).state;

    const kept = disconnectProviderInState(state, 'booklynn', { removeImportedData: false });
    assert.equal(kept.integrationState!.connections.booklynn.status, 'disconnected');
    assert.equal(kept.books.length, initialManualBooks + 1);

    const removed = disconnectProviderInState(state, 'booklynn', { removeImportedData: true });
    assert.equal(removed.books.length, initialManualBooks);
    assert.equal(removed.journalEntries.filter((j) => j.source === 'integration').length, 0);
  });

  // 20. Existing app goal calculation sanity check
  it('20. preserves existing Dear, Life milestone/manual goal calculations', () => {
    const state = createConnectedTestState();
    const pct = computeGoalProgress(state, {
      id: 'g_manual',
      title: 'Calm evening',
      category: 'Calm',
      horizon: 'short-term',
      targetDate: '2026-12-31',
      notes: '',
      progressMode: 'manual',
      manualProgress: 65,
      linkedHabitIds: [],
      linkedTaskIds: [],
      milestones: [],
      completed: false,
      archived: false,
      createdAt: '2026-12-01',
    });
    assert.equal(pct, 65);
  });
});
