import { IntegrationEventEnvelope, IntegrationPermissionKey, PermissionMap } from './types';

export const EVENT_SCHEMA_VERSION = '1.0';

export const BOOKLYNN_SUPPORTED_EVENTS = new Set([
  'reading.session.completed',
  'reading.session.updated',
  'reading.session.deleted',
  'reading.progress.updated',
  'reading.book.started',
  'reading.book.completed',
  'reading.book.updated',
  'reading.book.removed',
  'audiobook.session.completed',
  'audiobook.session.updated',
  'audiobook.session.deleted',
  'audiobook.progress.updated',
  'audiobook.completed',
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

export function requiredPermissionsForEvent(eventType: string): {
  mode: 'any' | 'all';
  keys: IntegrationPermissionKey[];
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

export function isEventPermitted(eventType: string, permissions: PermissionMap): boolean {
  const req = requiredPermissionsForEvent(eventType);
  return req.mode === 'any'
    ? req.keys.some((k) => permissions[k] === true)
    : req.keys.every((k) => permissions[k] === true);
}

export function isSafeExternalUrl(url?: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeBooklynnDeepLink(url?: string): boolean {
  if (!url || !url.trim()) return false;
  return /^(booklynn|https):\/\//i.test(url.trim());
}

export function validateIncomingEvent(
  raw: unknown,
): { ok: true; event: IntegrationEventEnvelope } | { ok: false; code: string; message: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'INVALID_BODY', message: 'Event envelope must be an object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== EVENT_SCHEMA_VERSION) {
    return {
      ok: false,
      code: 'UNSUPPORTED_SCHEMA_VERSION',
      message: `Expected schemaVersion "${EVENT_SCHEMA_VERSION}".`,
    };
  }
  const eventId = typeof obj.eventId === 'string' ? obj.eventId.trim() : '';
  const eventType = typeof obj.eventType === 'string' ? obj.eventType.trim() : '';
  const providerId = typeof obj.providerId === 'string' ? obj.providerId.trim().toLowerCase() : '';
  const externalAccountId = typeof obj.externalAccountId === 'string' ? obj.externalAccountId.trim() : '';
  const externalRecordId = typeof obj.externalRecordId === 'string' ? obj.externalRecordId.trim() : '';
  const occurredAt = typeof obj.occurredAt === 'string' ? obj.occurredAt.trim() : '';
  const recordVersion = Number(obj.recordVersion ?? 0);

  if (!eventId) return { ok: false, code: 'INVALID_EVENT_ID', message: 'eventId is required.' };
  if (!providerId) return { ok: false, code: 'INVALID_PROVIDER', message: 'providerId is required.' };
  if (providerId === 'booklynn' && !BOOKLYNN_SUPPORTED_EVENTS.has(eventType)) {
    return { ok: false, code: 'UNSUPPORTED_EVENT_TYPE', message: `Unsupported eventType "${eventType}".` };
  }
  if (!externalAccountId) {
    return { ok: false, code: 'INVALID_EXTERNAL_ACCOUNT', message: 'externalAccountId is required.' };
  }
  if (!externalRecordId) {
    return { ok: false, code: 'INVALID_EXTERNAL_RECORD', message: 'externalRecordId is required.' };
  }
  if (!occurredAt || Number.isNaN(Date.parse(occurredAt))) {
    return { ok: false, code: 'INVALID_OCCURRED_AT', message: 'Valid ISO 8601 occurredAt timestamp is required.' };
  }
  if (!Number.isInteger(recordVersion) || recordVersion < 1) {
    return { ok: false, code: 'INVALID_RECORD_VERSION', message: 'recordVersion must be an integer >= 1.' };
  }
  if (!obj.payload || typeof obj.payload !== 'object' || Array.isArray(obj.payload)) {
    return { ok: false, code: 'INVALID_PAYLOAD', message: 'payload must be an object.' };
  }

  return {
    ok: true,
    event: obj as unknown as IntegrationEventEnvelope,
  };
}
