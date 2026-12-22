// Shared validation helpers for Booklynn v1.0 & future provider event envelopes.

export const SUPPORTED_SCHEMA_VERSION = '1.0';

export const BOOKLYNN_EVENT_TYPES = new Set([
  // Reading
  'reading.session.completed',
  'reading.session.updated',
  'reading.session.deleted',
  'reading.progress.updated',
  'reading.book.started',
  'reading.book.completed',
  'reading.book.updated',
  'reading.book.removed',
  // Audiobooks
  'audiobook.session.completed',
  'audiobook.session.updated',
  'audiobook.session.deleted',
  'audiobook.progress.updated',
  'audiobook.completed',
  // Additional reading activity
  'reading.goal.updated',
  'reading.streak.updated',
  'reading.milestone.completed',
  'reading.review.created',
  'reading.review.updated',
  'reading.review.deleted',
  'reading.highlight.created',
  'reading.highlight.updated',
  'reading.highlight.deleted',
  'reading.annotation.created',
  'reading.annotation.updated',
  'reading.annotation.deleted',
  'reading.voice_note.created',
  'reading.voice_note.deleted',
]);

/** Maps each event type to the required permission keys (at least one must be enabled unless private). */
export function requiredPermissionsForEvent(eventType: string): {
  mode: 'any' | 'all';
  keys: string[];
} {
  if (eventType.startsWith('reading.session.')) {
    return { mode: 'any', keys: ['reading_time', 'pages_read', 'reading_progress'] };
  }
  if (eventType === 'reading.progress.updated') {
    return { mode: 'all', keys: ['reading_progress'] };
  }
  if (eventType.startsWith('reading.book.')) {
    if (eventType === 'reading.book.completed') {
      return { mode: 'any', keys: ['completed_books', 'bookshelf_metadata'] };
    }
    return { mode: 'all', keys: ['bookshelf_metadata'] };
  }
  if (eventType.startsWith('audiobook.session.') || eventType === 'audiobook.progress.updated') {
    return { mode: 'all', keys: ['audiobook_listening_time'] };
  }
  if (eventType === 'audiobook.completed') {
    return { mode: 'any', keys: ['audiobook_listening_time', 'completed_books'] };
  }
  if (eventType === 'reading.goal.updated' || eventType === 'reading.milestone.completed') {
    return { mode: 'all', keys: ['reading_goals'] };
  }
  if (eventType === 'reading.streak.updated') {
    return { mode: 'all', keys: ['reading_streaks'] };
  }
  if (eventType.startsWith('reading.review.')) {
    return { mode: 'all', keys: ['book_reviews'] };
  }
  if (eventType.startsWith('reading.highlight.')) {
    return { mode: 'all', keys: ['highlights'] };
  }
  if (eventType.startsWith('reading.annotation.')) {
    return { mode: 'all', keys: ['annotations'] };
  }
  if (eventType.startsWith('reading.voice_note.')) {
    return { mode: 'all', keys: ['voice_notes'] };
  }
  return { mode: 'all', keys: ['bookshelf_metadata'] };
}

export function isSafeHttpUrl(raw?: unknown): boolean {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeDeepLinkUrl(raw?: unknown): boolean {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  return /^(booklynn|https):\/\//i.test(raw.trim());
}

export interface IncomingEnvelope {
  schemaVersion: string;
  eventId: string;
  eventType: string;
  providerId: string;
  externalAccountId: string;
  externalRecordId: string;
  occurredAt: string;
  recordVersion: number;
  payload: Record<string, unknown>;
}

export function validateEventEnvelope(
  raw: unknown,
  signedProviderId: string,
): { ok: true; event: IncomingEnvelope } | { ok: false; code: string; message: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'INVALID_BODY', message: 'Event body must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const schemaVersion = typeof obj.schemaVersion === 'string' ? obj.schemaVersion.trim() : '';
  const eventId = typeof obj.eventId === 'string' ? obj.eventId.trim() : '';
  const eventType = typeof obj.eventType === 'string' ? obj.eventType.trim() : '';
  const providerId = typeof obj.providerId === 'string' ? obj.providerId.trim().toLowerCase() : '';
  const externalAccountId = typeof obj.externalAccountId === 'string' ? obj.externalAccountId.trim() : '';
  const externalRecordId = typeof obj.externalRecordId === 'string' ? obj.externalRecordId.trim() : '';
  const occurredAt = typeof obj.occurredAt === 'string' ? obj.occurredAt.trim() : '';
  const recordVersion = Number(obj.recordVersion ?? 1);
  const payload = obj.payload;

  if (schemaVersion !== SUPPORTED_SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'UNSUPPORTED_SCHEMA_VERSION',
      message: `Expected schemaVersion "${SUPPORTED_SCHEMA_VERSION}".`,
    };
  }
  if (!eventId || eventId.length > 160) {
    return { ok: false, code: 'INVALID_EVENT_ID', message: 'Valid eventId is required.' };
  }
  if (providerId !== signedProviderId) {
    return {
      ok: false,
      code: 'PROVIDER_MISMATCH',
      message: 'Payload providerId does not match signed X-DearLife-Provider header.',
    };
  }
  if (providerId === 'booklynn' && !BOOKLYNN_EVENT_TYPES.has(eventType)) {
    return {
      ok: false,
      code: 'UNSUPPORTED_EVENT_TYPE',
      message: `Unsupported Booklynn eventType "${eventType}".`,
    };
  }
  if (!externalAccountId || externalAccountId.length > 200) {
    return { ok: false, code: 'INVALID_EXTERNAL_ACCOUNT', message: 'Valid externalAccountId is required.' };
  }
  if (!externalRecordId || externalRecordId.length > 200) {
    return { ok: false, code: 'INVALID_EXTERNAL_RECORD', message: 'Valid externalRecordId is required.' };
  }
  if (!occurredAt || Number.isNaN(Date.parse(occurredAt))) {
    return { ok: false, code: 'INVALID_OCCURRED_AT', message: 'Valid ISO 8601 occurredAt timestamp is required.' };
  }
  if (!Number.isInteger(recordVersion) || recordVersion < 1) {
    return { ok: false, code: 'INVALID_RECORD_VERSION', message: 'recordVersion must be an integer >= 1.' };
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, code: 'INVALID_PAYLOAD', message: 'Event payload must be a JSON object.' };
  }

  return {
    ok: true,
    event: {
      schemaVersion,
      eventId,
      eventType,
      providerId,
      externalAccountId,
      externalRecordId,
      occurredAt,
      recordVersion,
      payload: payload as Record<string, unknown>,
    },
  };
}
