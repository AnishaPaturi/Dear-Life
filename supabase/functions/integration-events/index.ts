// Supabase Edge Function: integration-events
// Server-to-server endpoint for receiving signed, idempotent external activity events.
//
// Routes:
//   POST /integration-events/ingest       (HMAC signed) -> single event
//   POST /integration-events/batch-import (HMAC signed) -> historical import batch (up to 100 events)
//   POST /integration-events/status       (HMAC signed) -> query processing status by eventId

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { verifySignedServerRequest } from '../_shared/crypto.ts';
import {
  IncomingEnvelope,
  isSafeDeepLinkUrl,
  isSafeHttpUrl,
  requiredPermissionsForEvent,
  validateEventEnvelope,
} from '../_shared/validation.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function processSingleEvent(
  admin: ReturnType<typeof getAdminClient>,
  event: IncomingEnvelope,
): Promise<{
  eventId: string;
  status: 'processed' | 'duplicate' | 'ignored_permission' | 'ignored_stale' | 'failed';
  errorCode?: string;
  message?: string;
}> {
  // Never trust user_id in payload; resolve strictly via active integration_connections row
  const { data: conn } = await admin
    .from('integration_connections')
    .select('id, user_id, status')
    .eq('provider_id', event.providerId)
    .eq('external_account_id', event.externalAccountId)
    .maybeSingle();

  if (!conn || conn.status !== 'connected') {
    return {
      eventId: event.eventId,
      status: 'failed',
      errorCode: 'CONNECTION_INACTIVE',
      message: 'No active connection matches providerId and externalAccountId.',
    };
  }

  // Duplicate event check (idempotency via unique provider_id + external_event_id)
  const { data: existingEvent } = await admin
    .from('integration_events')
    .select('id, processing_status')
    .eq('provider_id', event.providerId)
    .eq('external_event_id', event.eventId)
    .maybeSingle();

  if (existingEvent) {
    return {
      eventId: event.eventId,
      status: 'duplicate',
      message: 'Event was already received.',
    };
  }

  // Load permissions enforced on backend
  const { data: permRows } = await admin
    .from('integration_permissions')
    .select('permission_key, enabled')
    .eq('connection_id', conn.id);

  const permMap = new Map<string, boolean>();
  for (const row of permRows ?? []) {
    permMap.set(row.permission_key, Boolean(row.enabled));
  }

  const reqPerm = requiredPermissionsForEvent(event.eventType);
  const permitted =
    reqPerm.mode === 'any'
      ? reqPerm.keys.some((k) => permMap.get(k) === true)
      : reqPerm.keys.every((k) => permMap.get(k) === true);

  if (!permitted) {
    await admin.from('integration_events').insert({
      connection_id: conn.id,
      user_id: conn.user_id,
      provider_id: event.providerId,
      external_account_id: event.externalAccountId,
      external_event_id: event.eventId,
      external_record_id: event.externalRecordId,
      event_type: event.eventType,
      schema_version: event.schemaVersion,
      record_version: event.recordVersion,
      occurred_at: event.occurredAt,
      processed_at: new Date().toISOString(),
      processing_status: 'ignored_permission',
      payload: {},
    });
    return {
      eventId: event.eventId,
      status: 'ignored_permission',
      message: 'User has disabled permission for this event category.',
    };
  }

  // Out-of-order stale version check against external_activity_records
  const { data: existingRecord } = await admin
    .from('external_activity_records')
    .select('id, record_version')
    .eq('user_id', conn.user_id)
    .eq('provider_id', event.providerId)
    .eq('external_record_id', event.externalRecordId)
    .maybeSingle();

  if (existingRecord && event.recordVersion < existingRecord.record_version) {
    await admin.from('integration_events').insert({
      connection_id: conn.id,
      user_id: conn.user_id,
      provider_id: event.providerId,
      external_account_id: event.externalAccountId,
      external_event_id: event.eventId,
      external_record_id: event.externalRecordId,
      event_type: event.eventType,
      schema_version: event.schemaVersion,
      record_version: event.recordVersion,
      occurred_at: event.occurredAt,
      processed_at: new Date().toISOString(),
      processing_status: 'ignored_stale',
      payload: event.payload,
    });
    return {
      eventId: event.eventId,
      status: 'ignored_stale',
      message: 'A newer recordVersion is already stored.',
    };
  }

  const isDeleted = event.eventType.endsWith('.deleted') || event.eventType === 'reading.book.removed';
  const payload = event.payload;
  const nowIso = new Date().toISOString();

  // Persist raw validated event first
  const { error: evInsertErr } = await admin.from('integration_events').insert({
    connection_id: conn.id,
    user_id: conn.user_id,
    provider_id: event.providerId,
    external_account_id: event.externalAccountId,
    external_event_id: event.eventId,
    external_record_id: event.externalRecordId,
    event_type: event.eventType,
    schema_version: event.schemaVersion,
    record_version: event.recordVersion,
    occurred_at: event.occurredAt,
    processing_status: 'pending',
    payload,
  });

  if (evInsertErr) {
    // Handle concurrent unique race gracefully as duplicate
    if (evInsertErr.code === '23505') {
      return { eventId: event.eventId, status: 'duplicate', message: 'Duplicate event ignored.' };
    }
    return {
      eventId: event.eventId,
      status: 'failed',
      errorCode: 'EVENT_INSERT_FAILED',
      message: evInsertErr.message,
    };
  }

  try {
    // Upsert normalized external activity record (audiobook duration kept separate from pages!)
    const isAudiobook = event.eventType.startsWith('audiobook.');
    const durationSec =
      typeof payload.activeDurationSeconds === 'number'
        ? Math.max(0, Math.round(payload.activeDurationSeconds))
        : typeof payload.listeningDurationSeconds === 'number'
          ? Math.max(0, Math.round(payload.listeningDurationSeconds))
          : null;

    const pagesRead =
      !isAudiobook && typeof payload.pagesRead === 'number'
        ? Math.max(0, Math.round(payload.pagesRead))
        : null;

    const progressPct =
      typeof payload.progressPct === 'number'
        ? Math.max(0, Math.min(100, payload.progressPct))
        : typeof payload.playbackProgressPct === 'number'
          ? Math.max(0, Math.min(100, payload.playbackProgressPct))
          : null;

    const externalBookId = typeof payload.bookId === 'string' ? payload.bookId : null;

    await admin.from('external_activity_records').upsert(
      {
        user_id: conn.user_id,
        connection_id: conn.id,
        provider_id: event.providerId,
        external_account_id: event.externalAccountId,
        external_record_id: event.externalRecordId,
        external_book_id: externalBookId,
        activity_type: event.eventType,
        source_event_id: event.eventId,
        record_version: event.recordVersion,
        occurred_at: event.occurredAt,
        started_at: typeof payload.startedAt === 'string' ? payload.startedAt : null,
        ended_at: typeof payload.endedAt === 'string' ? payload.endedAt : null,
        duration_seconds: durationSec,
        pages_read: pagesRead,
        progress_pct: progressPct,
        chapter_ref: typeof payload.chapterRef === 'string' ? payload.chapterRef.slice(0, 160) : null,
        page_ref: typeof payload.pageRef === 'string' ? payload.pageRef.slice(0, 64) : null,
        completed: Boolean(payload.completed) || event.eventType.endsWith('.completed'),
        is_deleted: isDeleted,
        deleted_at: isDeleted ? nowIso : null,
        payload,
      },
      { onConflict: 'user_id,provider_id,external_record_id' },
    );

    // Update external book metadata reference when applicable (never stores EPUB/PDF/audio files)
    if (externalBookId && typeof payload.title === 'string' && permMap.get('bookshelf_metadata') === true) {
      const safeCover = isSafeHttpUrl(payload.coverImageUrl) ? String(payload.coverImageUrl) : null;
      const safeDeepLink = isSafeDeepLinkUrl(payload.deepLinkUrl) ? String(payload.deepLinkUrl) : null;
      const bookStatus =
        event.eventType === 'reading.book.removed'
          ? 'removed'
          : event.eventType === 'reading.book.completed' || event.eventType === 'audiobook.completed' || payload.completed === true
            ? 'completed'
            : 'reading';

      await admin.from('external_book_references').upsert(
        {
          user_id: conn.user_id,
          connection_id: conn.id,
          provider_id: event.providerId,
          external_book_id: externalBookId,
          isbn: typeof payload.isbn === 'string' ? payload.isbn.slice(0, 32) : null,
          title: payload.title.slice(0, 300),
          author: typeof payload.author === 'string' ? payload.author.slice(0, 200) : 'Unknown author',
          cover_image_url: safeCover,
          format: typeof payload.format === 'string' ? payload.format : isAudiobook ? 'audiobook' : 'unknown',
          status: bookStatus,
          total_pages: typeof payload.totalPages === 'number' ? Math.max(1, Math.round(payload.totalPages)) : null,
          pages_read: !isAudiobook && typeof payload.currentPage === 'number' ? Math.max(0, Math.round(payload.currentPage)) : null,
          progress_pct: !isAudiobook ? progressPct : null,
          audio_progress_pct: isAudiobook ? progressPct : null,
          deep_link_url: safeDeepLink,
          completed_at: bookStatus === 'completed' ? event.occurredAt : null,
          record_version: event.recordVersion,
          last_event_at: event.occurredAt,
        },
        { onConflict: 'user_id,provider_id,external_book_id' },
      );
    }

    await admin
      .from('integration_events')
      .update({ processing_status: 'processed', processed_at: nowIso })
      .eq('provider_id', event.providerId)
      .eq('external_event_id', event.eventId);

    await admin
      .from('integration_connections')
      .update({
        last_synced_at: nowIso,
        last_event_at: event.occurredAt,
        last_error_code: null,
        last_error_message: null,
      })
      .eq('id', conn.id);

    return { eventId: event.eventId, status: 'processed' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Processing failed';
    await admin
      .from('integration_events')
      .update({
        processing_status: 'failed',
        retry_count: 1,
        error_code: 'PROCESSING_ERROR',
        error_message: message.slice(0, 400),
      })
      .eq('provider_id', event.providerId)
      .eq('external_event_id', event.eventId);

    await admin
      .from('integration_connections')
      .update({
        last_error_code: 'PROCESSING_ERROR',
        last_error_message: message.slice(0, 400),
      })
      .eq('id', conn.id);

    return {
      eventId: event.eventId,
      status: 'failed',
      errorCode: 'PROCESSING_ERROR',
      message,
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }, 405, req);
  }

  const pathname = new URL(req.url).pathname;
  const action = pathname.split('/').filter(Boolean).pop() ?? '';
  const rawBody = await req.text();

  const verification = await verifySignedServerRequest(req, rawBody);
  if (!verification.ok || !verification.providerId || !verification.nonce) {
    return jsonResponse(
      { error: verification.errorCode ?? 'UNAUTHORIZED', message: verification.errorMessage ?? 'Invalid signature.' },
      401,
      req,
    );
  }

  const admin = getAdminClient();

  // Simple DB-backed rate limit per provider per minute
  const maxPerMin = Math.max(10, Number(Deno.env.get('INTEGRATION_RATE_LIMIT_PER_MIN') ?? '120'));
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count: recentCount } = await admin
    .from('integration_nonces')
    .select('*', { count: 'exact', head: true })
    .eq('provider_id', verification.providerId)
    .gte('received_at', minuteAgo);

  if ((recentCount ?? 0) >= maxPerMin) {
    return jsonResponse({ error: 'RATE_LIMITED', message: 'Too many requests. Retry with backoff.' }, 429, req);
  }

  // Record nonce for replay protection
  const { error: nonceErr } = await admin.from('integration_nonces').insert({
    provider_id: verification.providerId,
    nonce: verification.nonce,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });
  if (nonceErr) {
    return jsonResponse({ error: 'REPLAY_DETECTED', message: 'Duplicate request nonce rejected.' }, 409, req);
  }

  let parsedBody: unknown;
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return jsonResponse({ error: 'INVALID_JSON', message: 'Body must be valid JSON.' }, 400, req);
  }

  if (action === 'ingest') {
    const validated = validateEventEnvelope(parsedBody, verification.providerId);
    if (!validated.ok) {
      return jsonResponse({ error: validated.code, message: validated.message }, 400, req);
    }
    const result = await processSingleEvent(admin, validated.event);
    const httpStatus = result.status === 'failed' ? 422 : result.status === 'duplicate' ? 200 : 202;
    return jsonResponse(result, httpStatus, req);
  }

  if (action === 'batch-import') {
    const eventsRaw = (parsedBody as { events?: unknown[] } | null)?.events;
    if (!Array.isArray(eventsRaw) || eventsRaw.length === 0 || eventsRaw.length > 100) {
      return jsonResponse(
        { error: 'INVALID_BATCH', message: 'events must be an array containing 1 to 100 envelopes.' },
        400,
        req,
      );
    }

    const results = [];
    for (const item of eventsRaw) {
      const validated = validateEventEnvelope(item, verification.providerId);
      if (!validated.ok) {
        results.push({
          eventId: (item as { eventId?: string } | null)?.eventId ?? 'unknown',
          status: 'failed',
          errorCode: validated.code,
          message: validated.message,
        });
        continue;
      }
      results.push(await processSingleEvent(admin, validated.event));
    }

    const processed = results.filter((r) => r.status === 'processed').length;
    const skipped = results.filter((r) => r.status === 'duplicate' || r.status === 'ignored_permission' || r.status === 'ignored_stale').length;
    const failed = results.filter((r) => r.status === 'failed').length;

    return jsonResponse({ processed, skipped, failed, results }, 200, req);
  }

  if (action === 'status') {
    const eventId = (parsedBody as { eventId?: string } | null)?.eventId?.trim();
    if (!eventId) {
      return jsonResponse({ error: 'INVALID_REQUEST', message: 'eventId is required.' }, 400, req);
    }
    const { data: ev } = await admin
      .from('integration_events')
      .select('external_event_id, processing_status, processed_at, error_code, error_message')
      .eq('provider_id', verification.providerId)
      .eq('external_event_id', eventId)
      .maybeSingle();

    if (!ev) {
      return jsonResponse({ error: 'EVENT_NOT_FOUND', message: 'Event not found.' }, 404, req);
    }
    return jsonResponse(ev, 200, req);
  }

  return jsonResponse({ error: 'NOT_FOUND', message: `Unknown action "${action}".` }, 404, req);
});
