import {
  Book,
  CalendarEvent,
  Goal,
  Habit,
  JournalEntry,
  PlannerState,
} from '../../types/planner';
import { addDays, toLocalDateKey } from '../../utils/dates';
import { buildBooklynnDeepLink } from './booklynnHandler';
import { createInitialIntegrationState } from './registry';
import {
  BooklynnEventPayload,
  HabitCompletionSourceMeta,
  IntegrationConnection,
  IntegrationEventEnvelope,
  IntegrationStateSnapshot,
  StoredExternalActivity,
} from './types';
import { isEventPermitted, isSafeExternalUrl, validateIncomingEvent } from './validators';

export type ProcessEventOutcome =
  | 'processed'
  | 'duplicate'
  | 'ignored_permission'
  | 'ignored_stale'
  | 'connection_inactive'
  | 'invalid';

export interface ProcessEventResult {
  state: PlannerState;
  outcome: ProcessEventOutcome;
  errorCode?: string;
  message: string;
}

const BOOKLYNN_SPINE_COLORS = ['#A62435', '#2E6B8A', '#4E7A61', '#C27B48', '#6E5A7E', '#B83A4B'];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function isoToLocalDateKey(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return toLocalDateKey();
  return toLocalDateKey(parsed);
}

/**
 * Splits a timestamped reading/audiobook session across local midnight boundaries
 * so every day on the Dear, Life calendar receives the accurate duration slice.
 */
export function splitSessionAcrossDays(
  startedIso: string,
  endedIso: string,
): { dateKey: string; startMinutes: number; endMinutes: number }[] {
  const start = new Date(startedIso);
  const end = new Date(endedIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    const dk = isoToLocalDateKey(endedIso || startedIso);
    const d = Number.isNaN(end.getTime()) ? new Date() : end;
    const mins = d.getHours() * 60 + d.getMinutes();
    return [{ dateKey: dk, startMinutes: Math.max(0, mins - 15), endMinutes: Math.min(1440, Math.max(15, mins)) }];
  }

  const slices: { dateKey: string; startMinutes: number; endMinutes: number }[] = [];
  let cursor = new Date(start);
  let guard = 0;

  while (cursor < end && guard < 14) {
    guard++;
    const dk = toLocalDateKey(cursor);
    const dayEnd = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1, 0, 0, 0, 0);
    const segmentEnd = end < dayEnd ? end : dayEnd;
    const startMins = cursor.getHours() * 60 + cursor.getMinutes();
    const rawEndMins =
      segmentEnd.getTime() === dayEnd.getTime()
        ? 1440
        : segmentEnd.getHours() * 60 + segmentEnd.getMinutes();
    const endMins = Math.max(startMins + 1, Math.min(1440, rawEndMins));
    slices.push({ dateKey: dk, startMinutes: startMins, endMinutes: endMins });
    cursor = dayEnd;
  }

  return slices;
}

/** Computes daily reading/audiobook aggregates purely from non-deleted stored external activities. */
export function aggregateReadingByDate(
  activities: Record<string, StoredExternalActivity>,
  dateKey: string,
): {
  readingMinutes: number;
  audiobookMinutes: number;
  pagesRead: number;
  sessionsCount: number;
  chaptersCompleted: number;
  booksCompletedIds: string[];
} {
  let readingSec = 0;
  let audioSec = 0;
  let pages = 0;
  let sessions = 0;
  let chapters = 0;
  const completedBooks = new Set<string>();

  for (const rec of Object.values(activities)) {
    if (rec.isDeleted || rec.dateKey !== dateKey) continue;
    const isReadingSession = rec.eventType.startsWith('reading.session.');
    const isAudioSession = rec.eventType.startsWith('audiobook.session.');

    if (isReadingSession) {
      readingSec += rec.activeDurationSeconds;
      pages += rec.pagesRead;
      chapters += rec.chaptersCompleted;
      sessions++;
    } else if (isAudioSession) {
      audioSec += rec.listeningDurationSeconds;
      sessions++;
    }
    if (
      rec.externalBookId &&
      (rec.eventType === 'reading.book.completed' || rec.eventType === 'audiobook.completed' || rec.completed)
    ) {
      completedBooks.add(rec.externalBookId);
    }
  }

  return {
    readingMinutes: Math.round(readingSec / 60),
    audiobookMinutes: Math.round(audioSec / 60),
    pagesRead: pages,
    sessionsCount: sessions,
    chaptersCompleted: chapters,
    booksCompletedIds: [...completedBooks],
  };
}

/** Counts unique completed books from integration activities (deduplicates print + audio editions of same bookId). */
export function countUniqueCompletedBooks(
  state: PlannerState,
  opts: { includeAudiobooks: boolean; datePrefix?: string },
): number {
  const seenExternalIds = new Set<string>();
  const activities = state.integrationState?.externalActivities ?? {};

  for (const rec of Object.values(activities)) {
    if (rec.isDeleted || !rec.externalBookId) continue;
    if (opts.datePrefix && !rec.dateKey.startsWith(opts.datePrefix)) continue;
    if (rec.eventType === 'reading.book.completed') {
      seenExternalIds.add(rec.externalBookId);
    } else if (rec.eventType === 'audiobook.completed' && opts.includeAudiobooks) {
      seenExternalIds.add(rec.externalBookId);
    }
  }

  // Also include completed books stored in bookshelf (deduplicating against externalBookId)
  let manualCount = 0;
  for (const book of state.books) {
    if (book.status !== 'completed') continue;
    if (opts.datePrefix && !(book.completedAt ?? '').startsWith(opts.datePrefix)) continue;
    if (book.source === 'booklynn' && book.externalBookId) {
      if (!opts.includeAudiobooks && book.format === 'audiobook') continue;
      seenExternalIds.add(book.externalBookId);
    } else {
      manualCount++;
    }
  }

  return seenExternalIds.size + manualCount;
}

/** Calculates progress percentage for a reading goal connected to verified Booklynn data. */
export function computeReadingGoalProgress(
  state: PlannerState,
  goal: Goal,
  todayKey = toLocalDateKey(),
): number | null {
  if (!goal.readingMetric) return null;
  const target = Math.max(1, goal.readingTarget ?? 1);
  const activities = state.integrationState?.externalActivities ?? {};
  const includeAudio =
    goal.includeAudiobooks ??
    state.integrationState?.connections?.booklynn?.includeAudiobooksInBookGoals ??
    false;

  switch (goal.readingMetric) {
    case 'daily_minutes': {
      const agg = aggregateReadingByDate(activities, todayKey);
      const mins = agg.readingMinutes + (includeAudio ? agg.audiobookMinutes : 0);
      return Math.min(100, Math.round((mins / target) * 100));
    }
    case 'daily_pages': {
      const agg = aggregateReadingByDate(activities, todayKey);
      return Math.min(100, Math.round((agg.pagesRead / target) * 100));
    }
    case 'audiobook_minutes': {
      const agg = aggregateReadingByDate(activities, todayKey);
      return Math.min(100, Math.round((agg.audiobookMinutes / target) * 100));
    }
    case 'weekly_minutes': {
      let mins = 0;
      for (let i = 0; i < 7; i++) {
        const agg = aggregateReadingByDate(activities, addDays(todayKey, -i));
        mins += agg.readingMinutes + (includeAudio ? agg.audiobookMinutes : 0);
      }
      return Math.min(100, Math.round((mins / target) * 100));
    }
    case 'monthly_books': {
      const count = countUniqueCompletedBooks(state, {
        includeAudiobooks: includeAudio,
        datePrefix: todayKey.slice(0, 7),
      });
      return Math.min(100, Math.round((count / target) * 100));
    }
    case 'annual_books': {
      const count = countUniqueCompletedBooks(state, {
        includeAudiobooks: includeAudio,
        datePrefix: todayKey.slice(0, 4),
      });
      return Math.min(100, Math.round((count / target) * 100));
    }
  }
}

function doesHabitMeetRule(
  habit: Habit,
  agg: ReturnType<typeof aggregateReadingByDate>,
): { met: boolean; value: number } {
  const rule = habit.integrationRule;
  if (!rule || !rule.enabled) return { met: false, value: 0 };
  const threshold = Math.max(1, rule.threshold || 1);
  switch (rule.condition) {
    case 'minutes':
      return { met: agg.readingMinutes >= threshold, value: agg.readingMinutes };
    case 'pages':
      return { met: agg.pagesRead >= threshold, value: agg.pagesRead };
    case 'sessions':
      return { met: agg.sessionsCount >= threshold, value: agg.sessionsCount };
    case 'audiobook_minutes':
      return { met: agg.audiobookMinutes >= threshold, value: agg.audiobookMinutes };
    case 'books':
      return { met: agg.booksCompletedIds.length >= threshold, value: agg.booksCompletedIds.length };
    case 'chapters':
      return { met: agg.chaptersCompleted >= threshold, value: agg.chaptersCompleted };
  }
}

/**
 * Recalculates automatic reading habit completions for a given date.
 * Strictly preserves manual completions — only creates/removes entries marked source === 'integration'.
 */
export function recalculateHabitsForDate(
  state: PlannerState,
  dateKey: string,
  providerId: string,
): PlannerState {
  const conn = state.integrationState?.connections?.[providerId];
  const allowed = conn?.permissions?.reading_habits === true;
  const activities = state.integrationState?.externalActivities ?? {};
  const agg = aggregateReadingByDate(activities, dateKey);

  const dayLogs = { ...(state.habitLogs[dateKey] ?? {}) };
  const sourcesRoot = { ...(state.habitCompletionSources ?? {}) };
  const daySources: Record<string, HabitCompletionSourceMeta> = { ...(sourcesRoot[dateKey] ?? {}) };
  let changed = false;

  for (const habit of state.habits) {
    const rule = habit.integrationRule;
    if (!rule || rule.providerId !== providerId || !rule.enabled) continue;
    const currentSource = daySources[habit.id];
    const currentCount = dayLogs[habit.id] ?? 0;

    // Never overwrite a manual user completion
    if (currentCount > 0 && currentSource?.source !== 'integration') continue;

    const check = allowed ? doesHabitMeetRule(habit, agg) : { met: false, value: 0 };

    if (check.met) {
      if (currentCount < habit.targetCount || currentSource?.source !== 'integration') {
        dayLogs[habit.id] = habit.targetCount;
        daySources[habit.id] = {
          source: 'integration',
          providerId,
          autoCompletedAt: new Date().toISOString(),
          matchedValue: check.value,
        };
        changed = true;
      }
    } else if (currentSource?.source === 'integration') {
      // Session updated or deleted so threshold is no longer met -> roll back auto completion only
      delete dayLogs[habit.id];
      delete daySources[habit.id];
      changed = true;
    }
  }

  if (!changed) return state;

  sourcesRoot[dateKey] = daySources;
  return {
    ...state,
    habitLogs: {
      ...state.habitLogs,
      [dateKey]: dayLogs,
    },
    habitCompletionSources: sourcesRoot,
  };
}

/**
 * Pure, deterministic, idempotent processor for an incoming external integration event.
 * Never mutates input state. Never touches unrelated manual records.
 */
export function processIntegrationEvent(
  inputState: PlannerState,
  rawEnvelope: unknown,
): ProcessEventResult {
  const validation = validateIncomingEvent(rawEnvelope);
  if (!validation.ok) {
    return {
      state: inputState,
      outcome: 'invalid',
      errorCode: validation.code,
      message: validation.message,
    };
  }

  const event: IntegrationEventEnvelope = validation.event;
  const intState: IntegrationStateSnapshot = inputState.integrationState ?? createInitialIntegrationState();
  const conn: IntegrationConnection | undefined = intState.connections[event.providerId];

  // Require an active verified connection matching the externalAccountId
  if (!conn || conn.status !== 'connected' || conn.externalAccountId !== event.externalAccountId) {
    return {
      state: inputState,
      outcome: 'connection_inactive',
      errorCode: 'CONNECTION_INACTIVE',
      message: 'No active connection matches this provider and external account ID.',
    };
  }

  // Idempotency: duplicate eventId check
  if (intState.processedEventIds.includes(event.eventId)) {
    return {
      state: inputState,
      outcome: 'duplicate',
      message: `Duplicate event "${event.eventId}" safely ignored.`,
    };
  }

  // Permission enforcement (never process disabled categories)
  if (!isEventPermitted(event.eventType, conn.permissions)) {
    return {
      state: {
        ...inputState,
        integrationState: {
          ...intState,
          processedEventIds: [...intState.processedEventIds.slice(-499), event.eventId],
          syncLogs: [
            {
              id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              providerId: event.providerId,
              action: 'event_processed',
              status: 'warning',
              summary: `Skipped ${event.eventType} — permission disabled by user.`,
              eventsSkipped: 1,
              createdAt: new Date().toISOString(),
            },
            ...intState.syncLogs.slice(0, 49),
          ],
        },
      },
      outcome: 'ignored_permission',
      message: `Event "${event.eventType}" ignored because permission is disabled.`,
    };
  }

  const recordKey = `${event.providerId}:${event.externalRecordId}`;
  const prevRecord = intState.externalActivities[recordKey];

  // Out-of-order stale version check
  if (prevRecord && event.recordVersion < prevRecord.recordVersion) {
    return {
      state: {
        ...inputState,
        integrationState: {
          ...intState,
          processedEventIds: [...intState.processedEventIds.slice(-499), event.eventId],
        },
      },
      outcome: 'ignored_stale',
      message: `Stale version ${event.recordVersion} < ${prevRecord.recordVersion} safely ignored.`,
    };
  }

  const payload = (event.payload ?? {}) as BooklynnEventPayload;
  const isDeleted = event.eventType.endsWith('.deleted') || event.eventType === 'reading.book.removed';
  const isAudiobook = event.eventType.startsWith('audiobook.');
  const dateKey = isoToLocalDateKey(payload.endedAt ?? event.occurredAt);

  // Strictly separate audiobook duration from reading duration and NEVER invent pages from audio
  const activeDurationSeconds =
    !isAudiobook && typeof payload.activeDurationSeconds === 'number'
      ? Math.max(0, Math.round(payload.activeDurationSeconds))
      : 0;
  const listeningDurationSeconds =
    isAudiobook && typeof payload.listeningDurationSeconds === 'number'
      ? Math.max(0, Math.round(payload.listeningDurationSeconds))
      : 0;
  const pagesRead =
    !isAudiobook && typeof payload.pagesRead === 'number'
      ? Math.max(0, Math.round(payload.pagesRead))
      : 0;

  const stored: StoredExternalActivity = {
    externalRecordId: event.externalRecordId,
    providerId: event.providerId,
    externalBookId: payload.bookId,
    eventType: event.eventType,
    sourceEventId: event.eventId,
    recordVersion: event.recordVersion,
    occurredAt: event.occurredAt,
    dateKey,
    startedAt: payload.startedAt,
    endedAt: payload.endedAt,
    activeDurationSeconds,
    listeningDurationSeconds,
    pagesRead,
    chaptersCompleted: typeof payload.chaptersCompleted === 'number' ? Math.max(0, Math.round(payload.chaptersCompleted)) : 0,
    progressPct: isAudiobook ? payload.playbackProgressPct ?? payload.progressPct : payload.progressPct,
    chapterRef: payload.chapterRef,
    pageRef: payload.pageRef,
    bookTitle: payload.title,
    bookAuthor: payload.author,
    format: payload.format ?? (isAudiobook ? 'audiobook' : undefined),
    completed: Boolean(payload.completed) || event.eventType.endsWith('.completed'),
    isDeleted,
    payload,
  };

  let nextState: PlannerState = {
    ...inputState,
    integrationState: {
      ...intState,
      externalActivities: {
        ...intState.externalActivities,
        [recordKey]: stored,
      },
      processedEventIds: [...intState.processedEventIds.slice(-499), event.eventId],
      readingStreakDays:
        event.eventType === 'reading.streak.updated' && typeof payload.streakDays === 'number'
          ? Math.max(0, Math.round(payload.streakDays))
          : intState.readingStreakDays,
      connections: {
        ...intState.connections,
        [event.providerId]: {
          ...conn,
          lastSyncedAt: new Date().toISOString(),
          lastEventAt: event.occurredAt,
          lastErrorCode: null,
          lastErrorMessage: null,
        },
      },
      lastUpdatedAt: new Date().toISOString(),
      syncLogs: [
        {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          providerId: event.providerId,
          action: 'event_processed',
          status: 'ok',
          summary: `${event.eventType}${payload.title ? ` · ${payload.title}` : ''}`,
          eventsProcessed: 1,
          createdAt: new Date().toISOString(),
        },
        ...intState.syncLogs.slice(0, 49),
      ],
    },
  };

  // 1. Update Illustrated Bookshelf (stable externalBookId, never duplicates or overwrites manual books)
  if (
    payload.bookId &&
    (event.eventType.startsWith('reading.book.') ||
      event.eventType === 'reading.progress.updated' ||
      event.eventType === 'audiobook.progress.updated' ||
      event.eventType === 'audiobook.completed' ||
      event.eventType === 'reading.session.completed' ||
      event.eventType === 'audiobook.session.completed') &&
    conn.permissions.bookshelf_metadata
  ) {
    const extId = payload.bookId;
    if (event.eventType === 'reading.book.removed') {
      nextState = {
        ...nextState,
        books: nextState.books.filter(
          (b) => !(b.source === 'booklynn' && b.externalBookId === extId),
        ),
      };
    } else {
      const idx = nextState.books.findIndex(
        (b) => b.source === 'booklynn' && b.externalBookId === extId,
      );
      const existing = idx >= 0 ? nextState.books[idx] : undefined;
      const isCompleted =
        event.eventType === 'reading.book.completed' ||
        event.eventType === 'audiobook.completed' ||
        payload.completed === true ||
        existing?.status === 'completed';

      const safeCover = isSafeExternalUrl(payload.coverImageUrl)
        ? payload.coverImageUrl
        : existing?.coverUrl;

      const updatedBook: Book = {
        id: existing?.id ?? `bk_ext_${event.providerId}_${extId}`,
        title: payload.title || existing?.title || 'Untitled book',
        author: payload.author || existing?.author || 'Unknown author',
        coverUrl: safeCover,
        spineColor:
          existing?.spineColor ??
          BOOKLYNN_SPINE_COLORS[hashString(extId) % BOOKLYNN_SPINE_COLORS.length],
        status: isCompleted ? 'completed' : 'reading',
        totalPages:
          typeof payload.totalPages === 'number' && payload.totalPages > 0
            ? Math.round(payload.totalPages)
            : existing?.totalPages ?? 100,
        pagesRead: isAudiobook
          ? existing?.pagesRead ?? 0
          : typeof payload.currentPage === 'number'
            ? Math.max(0, Math.round(payload.currentPage))
            : existing?.pagesRead ?? 0,
        minutesRead:
          (existing?.minutesRead ?? 0) +
          (event.eventType === 'reading.session.completed'
            ? Math.round(activeDurationSeconds / 60)
            : 0),
        rating: payload.rating ?? existing?.rating,
        startedAt: existing?.startedAt ?? dateKey,
        completedAt: isCompleted ? existing?.completedAt ?? dateKey : undefined,
        notes: existing?.notes ?? '',
        source: 'booklynn',
        providerId: event.providerId,
        externalBookId: extId,
        isbn: payload.isbn ?? existing?.isbn,
        format: payload.format ?? (isAudiobook ? 'audiobook' : existing?.format ?? 'unknown'),
        deepLinkUrl: buildBooklynnDeepLink(extId, payload.deepLinkUrl) ?? undefined,
        progressPct: !isAudiobook
          ? payload.progressPct ?? existing?.progressPct
          : existing?.progressPct,
        audioProgressPct: isAudiobook
          ? payload.playbackProgressPct ?? payload.progressPct ?? existing?.audioProgressPct
          : existing?.audioProgressPct,
        audioDurationMinutes:
          (existing?.audioDurationMinutes ?? 0) +
          (event.eventType === 'audiobook.session.completed'
            ? Math.round(listeningDurationSeconds / 60)
            : 0),
        lastSyncedAt: new Date().toISOString(),
      };

      const nextBooks = [...nextState.books];
      if (idx >= 0) nextBooks[idx] = updatedBook;
      else nextBooks.unshift(updatedBook);
      nextState = { ...nextState, books: nextBooks };
    }
  }

  // 2. Calendar activity layer (deduplicated by externalRecordId; handles sessions crossing midnight)
  if (
    conn.calendarLayerEnabled &&
    conn.permissions.calendar_activity &&
    (event.eventType.startsWith('reading.session.') ||
      event.eventType.startsWith('audiobook.session.'))
  ) {
    // Remove prior slices for this exact externalRecordId first (supports update + delete cleanly)
    const remaining = nextState.events.filter(
      (ev) => !(ev.source === 'integration' && ev.externalRecordId === event.externalRecordId),
    );
    if (!isDeleted && payload.startedAt && payload.endedAt) {
      const slices = splitSessionAcrossDays(payload.startedAt, payload.endedAt);
      const newEvents: CalendarEvent[] = slices.map((slice, idx) => ({
        id: `evt_ext_${event.providerId}_${event.externalRecordId}_${idx}`,
        title: `${isAudiobook ? 'Listening' : 'Reading'}: ${payload.title ?? 'Booklynn session'}`,
        date: slice.dateKey,
        startMinutes: slice.startMinutes,
        endMinutes: slice.endMinutes,
        allDay: false,
        category: isAudiobook ? 'Audiobook' : 'Reading',
        color: isAudiobook ? '#4A89AA' : '#A62435',
        recurring: 'none',
        notes: payload.chapterRef ? `Chapter: ${payload.chapterRef}` : 'Synced from Booklynn',
        source: 'integration',
        providerId: event.providerId,
        externalRecordId: event.externalRecordId,
        activityType: isAudiobook ? 'audiobook' : 'reading',
      }));
      nextState = { ...nextState, events: [...remaining, ...newEvents] };
    } else {
      nextState = { ...nextState, events: remaining };
    }
  }

  // 3. Optional Journal integration (reviews, highlights, annotations, voice note transcripts — disabled by default)
  if (
    event.eventType.startsWith('reading.review.') ||
    event.eventType.startsWith('reading.highlight.') ||
    event.eventType.startsWith('reading.annotation.') ||
    event.eventType.startsWith('reading.voice_note.')
  ) {
    const remaining = nextState.journalEntries.filter(
      (j) => !(j.source === 'integration' && j.externalRecordId === event.externalRecordId),
    );
    if (!isDeleted && (payload.textContent || payload.transcript)) {
      const label = event.eventType.includes('review')
        ? 'Review'
        : event.eventType.includes('highlight')
          ? 'Highlight'
          : event.eventType.includes('annotation')
            ? 'Annotation'
            : 'Voice note';
      const entry: JournalEntry = {
        id: `jr_ext_${event.providerId}_${event.externalRecordId}`,
        date: dateKey,
        type: 'daily',
        title: `${label}: ${payload.title ?? 'Booklynn note'}`,
        content: (payload.textContent || payload.transcript || '').trim(),
        tags: ['booklynn', label.toLowerCase().replace(/\s+/g, '-')],
        createdAt: event.occurredAt,
        updatedAt: new Date().toISOString(),
        source: 'integration',
        providerId: event.providerId,
        externalRecordId: event.externalRecordId,
        bookTitle: payload.title,
        bookAuthor: payload.author,
        pageRef: payload.pageRef,
        chapterRef: payload.chapterRef,
      };
      nextState = { ...nextState, journalEntries: [entry, ...remaining] };
    } else {
      nextState = { ...nextState, journalEntries: remaining };
    }
  }

  // 4. Automatic reading habit completion & rollback recalculation (preserves manual entries)
  nextState = recalculateHabitsForDate(nextState, dateKey, event.providerId);
  if (prevRecord && prevRecord.dateKey !== dateKey) {
    nextState = recalculateHabitsForDate(nextState, prevRecord.dateKey, event.providerId);
  }

  return {
    state: nextState,
    outcome: 'processed',
    message: `Processed ${event.eventType}.`,
  };
}

/** Disconnects a provider and optionally removes imported books, calendar events, journal items, and activities. */
export function disconnectProviderInState(
  state: PlannerState,
  providerId: string,
  options: { removeImportedData: boolean; removePrivateJournalOnly?: boolean },
): PlannerState {
  const intState = state.integrationState ?? createInitialIntegrationState();
  const conn = intState.connections[providerId];
  if (!conn) return state;

  const nowIso = new Date().toISOString();
  const nextActivities = { ...intState.externalActivities };
  let nextBooks = state.books;
  let nextEvents = state.events;
  let nextJournal = state.journalEntries;

  if (options.removeImportedData) {
    for (const [k, rec] of Object.entries(nextActivities)) {
      if (rec.providerId === providerId) delete nextActivities[k];
    }
    nextBooks = nextBooks.filter((b) => b.providerId !== providerId);
    nextEvents = nextEvents.filter((e) => !(e.source === 'integration' && e.providerId === providerId));
    nextJournal = nextJournal.filter((j) => !(j.source === 'integration' && j.providerId === providerId));
  } else if (options.removePrivateJournalOnly) {
    nextJournal = nextJournal.filter((j) => !(j.source === 'integration' && j.providerId === providerId));
  }

  return {
    ...state,
    books: nextBooks,
    events: nextEvents,
    journalEntries: nextJournal,
    integrationState: {
      ...intState,
      externalActivities: nextActivities,
      connections: {
        ...intState.connections,
        [providerId]: {
          ...conn,
          status: 'disconnected',
          disconnectedAt: nowIso,
        },
      },
      syncLogs: [
        {
          id: `log_${Date.now()}`,
          providerId,
          action: options.removeImportedData ? 'data_removed' : 'disconnected',
          status: 'ok',
          summary: options.removeImportedData
            ? 'Disconnected and removed imported records.'
            : options.removePrivateJournalOnly
              ? 'Disconnected and removed imported private journal notes.'
              : 'Disconnected while keeping previously imported activity.',
          createdAt: nowIso,
        },
        ...intState.syncLogs.slice(0, 49),
      ],
    },
  };
}
