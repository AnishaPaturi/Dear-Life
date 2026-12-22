// Supabase Edge Function: integration-connections
// User-authenticated management endpoint for Connected Apps inside Dear, Life.
//
// Routes:
//   GET   /integration-connections/list         -> user's connections, permissions, sync logs, imported counts
//   PATCH /integration-connections/permissions  -> update per-category consent flags
//   POST  /integration-connections/sync-request -> queue a manual sync check & log request
//   POST  /integration-connections/disconnect   -> disconnect & optionally delete imported records

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

async function getUserAndClients(req: Request) {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return null;
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { user: data.user, admin };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }

  const ctx = await getUserAndClients(req);
  if (!ctx) {
    return jsonResponse({ error: 'UNAUTHORIZED', message: 'Valid Dear, Life session required.' }, 401, req);
  }
  const { user, admin } = ctx;
  const action = new URL(req.url).pathname.split('/').filter(Boolean).pop() ?? '';

  if (req.method === 'GET' && action === 'list') {
    const [providersRes, connsRes, permsRes, logsRes, booksRes, activityRes] = await Promise.all([
      admin.from('integration_providers').select('*').order('id'),
      admin.from('integration_connections').select('*').eq('user_id', user.id),
      admin.from('integration_permissions').select('*').eq('user_id', user.id),
      admin.from('integration_sync_logs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      admin.from('external_book_references').select('*').eq('user_id', user.id).neq('status', 'removed'),
      admin.from('external_activity_records').select('*').eq('user_id', user.id).eq('is_deleted', false).order('occurred_at', { ascending: false }).limit(150),
    ]);

    return jsonResponse(
      {
        providers: providersRes.data ?? [],
        connections: connsRes.data ?? [],
        permissions: permsRes.data ?? [],
        logs: logsRes.data ?? [],
        books: booksRes.data ?? [],
        activities: activityRes.data ?? [],
      },
      200,
      req,
    );
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return jsonResponse({ error: 'INVALID_JSON', message: 'Body must be valid JSON.' }, 400, req);
  }

  if (req.method === 'PATCH' && action === 'permissions') {
    const connectionId = typeof body.connectionId === 'string' ? body.connectionId : '';
    const permissions = body.permissions as Record<string, boolean> | undefined;
    if (!connectionId || !permissions || typeof permissions !== 'object') {
      return jsonResponse({ error: 'INVALID_REQUEST', message: 'connectionId and permissions map are required.' }, 400, req);
    }

    const { data: conn } = await admin
      .from('integration_connections')
      .select('id, provider_id')
      .eq('id', connectionId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!conn) {
      return jsonResponse({ error: 'CONNECTION_NOT_FOUND', message: 'Connection not found.' }, 404, req);
    }

    const nowIso = new Date().toISOString();
    const rows = Object.entries(permissions).map(([key, enabled]) => ({
      connection_id: conn.id,
      user_id: user.id,
      provider_id: conn.provider_id,
      permission_key: key,
      enabled: Boolean(enabled),
      granted_at: enabled ? nowIso : null,
      revoked_at: enabled ? null : nowIso,
    }));

    const { error } = await admin
      .from('integration_permissions')
      .upsert(rows, { onConflict: 'connection_id,permission_key' });

    if (error) {
      return jsonResponse({ error: 'PERMISSION_UPDATE_FAILED', message: error.message }, 500, req);
    }

    await admin.from('integration_sync_logs').insert({
      connection_id: conn.id,
      user_id: user.id,
      provider_id: conn.provider_id,
      action: 'permission_updated',
      status: 'ok',
      summary: `Updated ${rows.length} privacy permissions.`,
    });

    return jsonResponse({ updated: rows.length }, 200, req);
  }

  if (req.method === 'POST' && action === 'sync-request') {
    const providerId = typeof body.providerId === 'string' ? body.providerId.trim().toLowerCase() : '';
    const { data: conn } = await admin
      .from('integration_connections')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('provider_id', providerId)
      .maybeSingle();

    if (!conn || conn.status !== 'connected') {
      return jsonResponse(
        { error: 'NOT_CONNECTED', message: 'Provider is not actively connected yet.' },
        409,
        req,
      );
    }

    await admin.from('integration_sync_logs').insert({
      connection_id: conn.id,
      user_id: user.id,
      provider_id: providerId,
      action: 'sync_requested',
      status: 'pending',
      summary: 'Manual sync request logged. Waiting for signed events from external app backend.',
    });

    return jsonResponse({ requested: true, connectionId: conn.id }, 202, req);
  }

  if (req.method === 'POST' && action === 'disconnect') {
    const providerId = typeof body.providerId === 'string' ? body.providerId.trim().toLowerCase() : '';
    const removeImportedData = Boolean(body.removeImportedData);
    const removePrivateJournalOnly = Boolean(body.removePrivateJournalOnly);

    const { data: conn } = await admin
      .from('integration_connections')
      .select('id')
      .eq('user_id', user.id)
      .eq('provider_id', providerId)
      .maybeSingle();

    if (!conn) {
      return jsonResponse({ error: 'CONNECTION_NOT_FOUND', message: 'Connection not found.' }, 404, req);
    }

    const nowIso = new Date().toISOString();
    await admin
      .from('integration_connections')
      .update({ status: 'disconnected', disconnected_at: nowIso })
      .eq('id', conn.id)
      .eq('user_id', user.id);

    if (removeImportedData) {
      await admin.from('external_activity_records').delete().eq('connection_id', conn.id).eq('user_id', user.id);
      await admin.from('external_book_references').delete().eq('connection_id', conn.id).eq('user_id', user.id);
    } else if (removePrivateJournalOnly) {
      await admin
        .from('external_activity_records')
        .delete()
        .eq('connection_id', conn.id)
        .eq('user_id', user.id)
        .in('activity_type', [
          'reading.review.created',
          'reading.review.updated',
          'reading.highlight.created',
          'reading.highlight.updated',
          'reading.annotation.created',
          'reading.annotation.updated',
          'reading.voice_note.created',
        ]);
    }

    await admin.from('integration_sync_logs').insert({
      connection_id: conn.id,
      user_id: user.id,
      provider_id: providerId,
      action: removeImportedData ? 'data_removed' : 'disconnected',
      status: 'ok',
      summary: removeImportedData
        ? 'Disconnected and removed previously imported records.'
        : 'Disconnected while keeping previously imported records.',
    });

    return jsonResponse({ disconnected: true, removedImportedData: removeImportedData }, 200, req);
  }

  return jsonResponse({ error: 'NOT_FOUND', message: `Unknown action "${action}".` }, 404, req);
});
