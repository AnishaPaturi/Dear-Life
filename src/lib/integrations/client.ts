import { supabase, supabaseUrl } from '../supabase';
import { IntegrationLinkStartResult, IntegrationProviderId, PermissionMap } from './types';

function functionUrl(fnName: string, action: string): string {
  return `${supabaseUrl}/functions/v1/${fnName}/${action}`;
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export interface EdgeCallResult<T> {
  ok: boolean;
  data?: T;
  errorCode?: string;
  message: string;
}

/**
 * Initiates a real single-use linking authorization code via Supabase Edge Function.
 * Never fabricates a connected status if the Edge Function or Booklynn backend is not deployed yet.
 */
export async function startAccountLinking(
  providerId: IntegrationProviderId,
  requestedPermissions: Partial<PermissionMap>,
): Promise<EdgeCallResult<IntegrationLinkStartResult>> {
  const token = await getAccessToken();
  if (!supabase || !supabaseUrl || !token) {
    return {
      ok: false,
      errorCode: 'AUTH_OR_BACKEND_UNAVAILABLE',
      message:
        'Sign in with a configured Supabase project and deploy the integration-link Edge Function to generate a live linking code.',
    };
  }

  try {
    const res = await fetch(functionUrl('booklynn', 'v1/code'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        errorCode: String(json.error ?? 'LINK_FAILED'),
        message: String(json.message ?? 'Could not start linking authorization.'),
      };
    }
    if (
      typeof json.code !== 'string' ||
      !/^[a-f0-9]{20}$/.test(json.code) ||
      typeof json.expires !== 'string'
    ) {
      return {
        ok: false,
        errorCode: 'INVALID_PAIRING_RESPONSE',
        message: 'Server returned an invalid pairing code.',
      };
    }
    return {
      ok: true,
      data: {
        providerId,
        authorizationCode: json.code,
        expiresAt: json.expires,
        state: '',
        deepLinkUrl: null,
        availability: 'active',
      },
      message: 'Single-use authorization code issued.',
    };
  } catch {
    return {
      ok: false,
      errorCode: 'EDGE_FUNCTION_UNREACHABLE',
      message:
        'The integration-link Edge Function is not deployed yet. Run the SQL migration and deploy supabase/functions to activate live linking.',
    };

  }
}

export async function updateRemotePermissions(
  connectionId: string,
  permissions: Partial<PermissionMap>,
): Promise<EdgeCallResult<{ updated: number }>> {
  const token = await getAccessToken();
  if (!supabase || !supabaseUrl || !token) {
    return { ok: false, errorCode: 'LOCAL_ONLY', message: 'Saved locally until cloud account is connected.' };
  }
  try {
    const res = await fetch(functionUrl('integration-connections', 'permissions'), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ connectionId, permissions }),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        errorCode: String(json.error ?? 'PERMISSION_UPDATE_FAILED'),
        message: String(json.message ?? 'Could not update remote permissions.'),
      };
    }
    return { ok: true, data: { updated: Number(json.updated ?? 0) }, message: 'Permissions updated.' };
  } catch {
    return { ok: false, errorCode: 'EDGE_FUNCTION_UNREACHABLE', message: 'Saved locally; deploy Edge Functions to enforce remotely.' };
  }
}

export async function requestRemoteSync(
  providerId: IntegrationProviderId,
): Promise<EdgeCallResult<{ requested: boolean }>> {
  const token = await getAccessToken();
  if (!supabase || !supabaseUrl || !token) {
    return { ok: false, errorCode: 'LOCAL_ONLY', message: 'Booklynn backend integration is pending.' };
  }
  try {
    const res = await fetch(functionUrl('booklynn', 'v1/sync'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        errorCode: String(json.error ?? 'SYNC_REQUEST_FAILED'),
        message: String(json.message ?? 'Provider is not connected yet.'),
      };
    }
    return { ok: true, data: { requested: true }, message: 'Sync request recorded.' };
  } catch {
    return { ok: false, errorCode: 'EDGE_FUNCTION_UNREACHABLE', message: 'Integration service is not reachable yet.' };
  }
}

export async function disconnectRemoteProvider(
  providerId: IntegrationProviderId,
  options: { removeImportedData: boolean; removePrivateJournalOnly?: boolean },
): Promise<EdgeCallResult<{ disconnected: boolean }>> {
  const token = await getAccessToken();
  if (!supabase || !supabaseUrl || !token) {
    return { ok: true, data: { disconnected: true }, message: 'Disconnected locally.' };
  }
  try {
    const res = await fetch(functionUrl('integration-connections', 'disconnect'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ providerId, ...options }),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        errorCode: String(json.error ?? 'DISCONNECT_FAILED'),
        message: String(json.message ?? 'Could not disconnect remotely.'),
      };
    }
    return { ok: true, data: { disconnected: true }, message: 'Disconnected.' };
  } catch {
    return { ok: false, errorCode: 'EDGE_FUNCTION_UNREACHABLE', message: 'Updated locally; deploy Edge Functions to sync revocation.' };
  }
}

export interface BooklynnSnapshot {
  link: { id: string; account: string; linked: string; synced: string | null; finished: boolean } | null;
  records: { account: string; kind: string; rid: string; occurred: string; data: Record<string, unknown> }[];
  counts: Record<string, number> | null;
  log: { state: string; reason: string | null; updated: string }[] | null;
}
export async function fetchBooklynnSnapshot(cursor?: { account: string; kind: string; rid: string }): Promise<EdgeCallResult<BooklynnSnapshot>> {
  try {
    const token = await getAccessToken();
    if (!token || !supabaseUrl) return { ok: false, message: 'Sign in to check Booklynn connection.' };
    const res = await fetch(functionUrl('booklynn', 'v1/snapshot'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', ...(cursor ? { cursor } : {}) }),
    });
    const json = await res.json();
    if (!res.ok || json.error || !Array.isArray(json.records) || !('link' in json))
      return { ok: false, message: String(json.error ?? 'Could not retrieve Booklynn connection.') };
    return { ok: true, data: json as BooklynnSnapshot, message: 'Connection retrieved.' };
  } catch {
    return { ok: false, message: 'Could not retrieve Booklynn connection.' };
  }
}

export async function fetchAllBooklynnRecords(): Promise<EdgeCallResult<BooklynnSnapshot>> {
  const first = await fetchBooklynnSnapshot();
  if (!first.ok || !first.data) return first;
  const records = [...first.data.records];
  let page = first.data.records;
  const seenCursors = new Set<string>();
  while (page.length === 200) {
    if (records.length >= 20000) return { ok: false, message: 'Reading history exceeds the current display limit.' };
    const { account, kind, rid } = page[page.length - 1];
    const cursorKey = JSON.stringify([account, kind, rid]);
    if (seenCursors.has(cursorKey)) return { ok: false, message: 'Booklynn pagination did not advance. Please retry.' };
    seenCursors.add(cursorKey);
    const next = await fetchBooklynnSnapshot({ account, kind, rid });
    if (!next.ok || !next.data) return next;
    if (next.data.link?.id !== first.data.link?.id) return { ok: false, message: 'Connection changed during refresh.' };
    page = next.data.records;
    records.push(...page);
  }
  return { ...first, data: { ...first.data, records } };
}
