// Supabase Edge Function: integration-link
// Handles secure account linking between Dear, Life and external apps (Booklynn, future Kitty Bites).
//
// Routes:
//   POST /integration-link/start    (Dear, Life user JWT required) -> issues short-lived single-use link code
//   POST /integration-link/exchange (HMAC signed server-to-server) -> exchanges code + verified externalAccountId
//   POST /integration-link/verify   (HMAC signed server-to-server) -> verifies active connection status
//   POST /integration-link/revoke   (HMAC signed server-to-server) -> revokes connection from external app side

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { generateSecureToken, sha256Hex, verifySignedServerRequest } from '../_shared/crypto.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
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
  let body: Record<string, unknown> = {};
  try {
    body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};
  } catch {
    return jsonResponse({ error: 'INVALID_JSON', message: 'Body must be valid JSON.' }, 400, req);
  }

  const admin = getAdminClient();

  // 1. User-authenticated start-link (generates short-lived single-use code; stores SHA-256 hash only)
  if (action === 'start') {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ error: 'UNAUTHORIZED', message: 'Valid Dear, Life session required.' }, 401, req);
    }

    const providerId = typeof body.providerId === 'string' ? body.providerId.trim().toLowerCase() : '';
    const requestedPermissions =
      body.requestedPermissions && typeof body.requestedPermissions === 'object'
        ? (body.requestedPermissions as Record<string, boolean>)
        : {};

    const { data: provider, error: provErr } = await admin
      .from('integration_providers')
      .select('id, name, availability, deep_link_scheme')
      .eq('id', providerId)
      .maybeSingle();

    if (provErr || !provider) {
      return jsonResponse({ error: 'PROVIDER_NOT_FOUND', message: 'Unknown integration provider.' }, 404, req);
    }
    if (provider.availability === 'planned' || provider.availability === 'deprecated') {
      return jsonResponse(
        { error: 'PROVIDER_UNAVAILABLE', message: `${provider.name} is not available for linking yet.` },
        409,
        req,
      );
    }

    const ttlSec = Math.max(120, Math.min(900, Number(Deno.env.get('INTEGRATION_LINK_TTL_SECONDS') ?? '600')));
    const code = generateSecureToken(32);
    const codeHash = await sha256Hex(code);
    const stateNonce = generateSecureToken(24);
    const codeChallenge = typeof body.codeChallenge === 'string' ? body.codeChallenge.trim() : null;
    const expiresAt = new Date(Date.now() + ttlSec * 1000).toISOString();

    const { error: insertErr } = await admin.from('integration_link_requests').insert({
      user_id: user.id,
      provider_id: providerId,
      code_hash: codeHash,
      code_challenge: codeChallenge,
      state_nonce: stateNonce,
      requested_permissions: requestedPermissions,
      status: 'pending',
      expires_at: expiresAt,
    });

    if (insertErr) {
      return jsonResponse({ error: 'LINK_REQUEST_FAILED', message: 'Unable to create linking request.' }, 500, req);
    }

    await admin.from('integration_sync_logs').insert({
      user_id: user.id,
      provider_id: providerId,
      action: 'link_started',
      status: 'pending',
      summary: `Initiated single-use linking authorization for ${provider.name}.`,
    });

    const deepLinkUrl = provider.deep_link_scheme
      ? `${provider.deep_link_scheme}link?code=${encodeURIComponent(code)}&state=${encodeURIComponent(stateNonce)}`
      : null;

    return jsonResponse(
      {
        providerId,
        authorizationCode: code,
        state: stateNonce,
        expiresAt,
        deepLinkUrl,
        availability: provider.availability,
      },
      201,
      req,
    );
  }

  // Remaining routes require HMAC-SHA256 server-to-server signature + nonce replay check
  const verification = await verifySignedServerRequest(req, rawBody);
  if (!verification.ok || !verification.providerId || !verification.nonce) {
    return jsonResponse(
      { error: verification.errorCode ?? 'UNAUTHORIZED', message: verification.errorMessage ?? 'Invalid signature.' },
      401,
      req,
    );
  }

  // Persist nonce atomically to block replay attacks within skew window
  const nonceExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const { error: nonceErr } = await admin.from('integration_nonces').insert({
    provider_id: verification.providerId,
    nonce: verification.nonce,
    expires_at: nonceExpires,
  });
  if (nonceErr) {
    return jsonResponse(
      { error: 'REPLAY_DETECTED', message: 'Duplicate request nonce rejected.' },
      409,
      req,
    );
  }

  // 2. Server-to-server code exchange
  if (action === 'exchange') {
    const code = typeof body.authorizationCode === 'string' ? body.authorizationCode.trim() : '';
    const externalAccountId = typeof body.externalAccountId === 'string' ? body.externalAccountId.trim() : '';
    const externalAccountLabel =
      typeof body.externalAccountLabel === 'string' ? body.externalAccountLabel.trim().slice(0, 120) : null;
    const codeVerifier = typeof body.codeVerifier === 'string' ? body.codeVerifier.trim() : '';

    if (!code || !externalAccountId) {
      return jsonResponse(
        { error: 'INVALID_REQUEST', message: 'authorizationCode and externalAccountId are required.' },
        400,
        req,
      );
    }

    const codeHash = await sha256Hex(code);
    const { data: linkReq, error: reqErr } = await admin
      .from('integration_link_requests')
      .select('*')
      .eq('code_hash', codeHash)
      .eq('provider_id', verification.providerId)
      .maybeSingle();

    if (reqErr || !linkReq) {
      return jsonResponse({ error: 'INVALID_CODE', message: 'Authorization code not found.' }, 404, req);
    }
    if (linkReq.status !== 'pending' || linkReq.consumed_at) {
      return jsonResponse({ error: 'CODE_ALREADY_USED', message: 'Authorization code was already consumed or revoked.' }, 409, req);
    }
    if (Date.parse(linkReq.expires_at) <= Date.now()) {
      await admin.from('integration_link_requests').update({ status: 'expired' }).eq('id', linkReq.id);
      return jsonResponse({ error: 'CODE_EXPIRED', message: 'Authorization code has expired.' }, 410, req);
    }

    // Optional PKCE S256 check if code_challenge was supplied at /start
    if (linkReq.code_challenge) {
      if (!codeVerifier) {
        return jsonResponse({ error: 'PKCE_VERIFIER_REQUIRED', message: 'codeVerifier is required.' }, 400, req);
      }
      const computedChallenge = await sha256Hex(codeVerifier);
      if (computedChallenge !== linkReq.code_challenge) {
        return jsonResponse({ error: 'PKCE_MISMATCH', message: 'codeVerifier does not match codeChallenge.' }, 401, req);
      }
    }

    // Mark request consumed atomically BEFORE linking (prevents race replays)
    const nowIso = new Date().toISOString();
    const { data: consumed } = await admin
      .from('integration_link_requests')
      .update({
        status: 'consumed',
        consumed_at: nowIso,
        consumed_external_account_id: externalAccountId,
      })
      .eq('id', linkReq.id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();

    if (!consumed) {
      return jsonResponse({ error: 'CODE_ALREADY_USED', message: 'Authorization code was already consumed.' }, 409, req);
    }

    // Prevent stealing an external account already bound to a different Dear, Life user
    const { data: existingExt } = await admin
      .from('integration_connections')
      .select('id, user_id')
      .eq('provider_id', verification.providerId)
      .eq('external_account_id', externalAccountId)
      .maybeSingle();

    if (existingExt && existingExt.user_id !== linkReq.user_id) {
      return jsonResponse(
        { error: 'EXTERNAL_ACCOUNT_CONFLICT', message: 'This external account is already linked to another user.' },
        409,
        req,
      );
    }

    const { data: conn, error: connErr } = await admin
      .from('integration_connections')
      .upsert(
        {
          user_id: linkReq.user_id,
          provider_id: verification.providerId,
          external_account_id: externalAccountId,
          external_account_label: externalAccountLabel,
          status: 'connected',
          connected_at: nowIso,
          disconnected_at: null,
          last_error_code: null,
          last_error_message: null,
        },
        { onConflict: 'user_id,provider_id' },
      )
      .select('id, user_id, provider_id, external_account_id, status, connected_at')
      .single();

    if (connErr || !conn) {
      return jsonResponse({ error: 'CONNECTION_SAVE_FAILED', message: 'Could not finalize connection.' }, 500, req);
    }

    // Initialize explicit permissions (private journal categories ALWAYS default to false unless requested)
    const { data: prov } = await admin
      .from('integration_providers')
      .select('default_permissions')
      .eq('id', verification.providerId)
      .maybeSingle();

    const defaults = (prov?.default_permissions ?? {}) as Record<string, boolean>;
    const requested = (linkReq.requested_permissions ?? {}) as Record<string, boolean>;
    const permRows = Object.keys(defaults).map((key) => {
      const enabled = typeof requested[key] === 'boolean' ? requested[key] : Boolean(defaults[key]);
      return {
        connection_id: conn.id,
        user_id: linkReq.user_id,
        provider_id: verification.providerId,
        permission_key: key,
        enabled,
        granted_at: enabled ? nowIso : null,
        revoked_at: enabled ? null : nowIso,
      };
    });

    if (permRows.length > 0) {
      await admin
        .from('integration_permissions')
        .upsert(permRows, { onConflict: 'connection_id,permission_key' });
    }

    await admin.from('integration_sync_logs').insert({
      connection_id: conn.id,
      user_id: linkReq.user_id,
      provider_id: verification.providerId,
      action: 'link_completed',
      status: 'ok',
      summary: `Linked external account ${externalAccountLabel ?? externalAccountId}.`,
    });

    return jsonResponse(
      {
        connectionId: conn.id,
        providerId: conn.provider_id,
        externalAccountId: conn.external_account_id,
        status: conn.status,
        connectedAt: conn.connected_at,
        grantedPermissions: permRows.filter((p) => p.enabled).map((p) => p.permission_key),
      },
      200,
      req,
    );
  }

  // 3. Server-to-server connection verification
  if (action === 'verify') {
    const externalAccountId = typeof body.externalAccountId === 'string' ? body.externalAccountId.trim() : '';
    if (!externalAccountId) {
      return jsonResponse({ error: 'INVALID_REQUEST', message: 'externalAccountId is required.' }, 400, req);
    }
    const { data: conn } = await admin
      .from('integration_connections')
      .select('id, status, last_synced_at, connected_at')
      .eq('provider_id', verification.providerId)
      .eq('external_account_id', externalAccountId)
      .maybeSingle();

    if (!conn) {
      return jsonResponse({ connected: false, status: 'not_found' }, 200, req);
    }
    const { data: perms } = await admin
      .from('integration_permissions')
      .select('permission_key, enabled')
      .eq('connection_id', conn.id);

    return jsonResponse(
      {
        connected: conn.status === 'connected',
        connectionId: conn.id,
        status: conn.status,
        lastSyncedAt: conn.last_synced_at,
        permissions: Object.fromEntries((perms ?? []).map((p) => [p.permission_key, p.enabled])),
      },
      200,
      req,
    );
  }

  // 4. Server-to-server revocation
  if (action === 'revoke') {
    const externalAccountId = typeof body.externalAccountId === 'string' ? body.externalAccountId.trim() : '';
    if (!externalAccountId) {
      return jsonResponse({ error: 'INVALID_REQUEST', message: 'externalAccountId is required.' }, 400, req);
    }
    const nowIso = new Date().toISOString();
    const { data: conn } = await admin
      .from('integration_connections')
      .update({ status: 'revoked', disconnected_at: nowIso })
      .eq('provider_id', verification.providerId)
      .eq('external_account_id', externalAccountId)
      .select('id, user_id')
      .maybeSingle();

    if (!conn) {
      return jsonResponse({ error: 'CONNECTION_NOT_FOUND', message: 'No matching connection found.' }, 404, req);
    }

    await admin.from('integration_sync_logs').insert({
      connection_id: conn.id,
      user_id: conn.user_id,
      provider_id: verification.providerId,
      action: 'revoked',
      status: 'warning',
      summary: 'Connection revoked by external application.',
    });

    return jsonResponse({ revoked: true, connectionId: conn.id }, 200, req);
  }

  return jsonResponse({ error: 'NOT_FOUND', message: `Unknown action "${action}".` }, 404, req);
});
