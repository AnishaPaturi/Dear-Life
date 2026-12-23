import { mergeSnapshots } from './mergeSnapshots';
import {
  persistRecordMutation,
  rebaseReviewedMutation,
  getCachedRecord,
  listQueuedMutations,
  markMutationFailed,
  OutboxMutation,
  putCachedRecord,
  removeQueuedMutationIfMatching,
} from '../store/idb';
import { PlannerState } from '../types/planner';
import { isSupabaseConfigured, supabase } from './supabase';

export const REDESIGN_RECORD_KEY = 'dearlife:redesign:v1';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'pending' | 'error' | 'local-only';

export interface SyncSnapshot {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

const listeners = new Set<(snap: SyncSnapshot) => void>();
let currentSnapshot: SyncSnapshot = {
  status: isSupabaseConfigured ? 'idle' : 'local-only',
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null,
};

const flushes = new Map<string, Promise<boolean>>();
let channelId = 0;
let lastStamp = 0;
let backoffTimer: number | null = null;
let currentAttempt = 0;

function syncErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message || fallback;
  }
  return fallback;
}

function emit(patch: Partial<SyncSnapshot>) {
  currentSnapshot = { ...currentSnapshot, ...patch };
  listeners.forEach((fn) => fn(currentSnapshot));
}

export function subscribeSyncStatus(listener: (snap: SyncSnapshot) => void): () => void {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
  };
}

export function getSyncSnapshot(): SyncSnapshot {
  return currentSnapshot;
}

function scheduleRetry(userId: string) {
  if (backoffTimer) window.clearTimeout(backoffTimer);
  const delayMs = Math.min(60000, 2000 * Math.pow(2, Math.min(currentAttempt, 5)));
  backoffTimer = window.setTimeout(() => {
    backoffTimer = null;
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void flushOutbox(userId);
    }
  }, delayMs);
}

/** Queues a real record mutation locally and attempts cloud sync if signed in and online. */
export async function queueRecordWrite(
  userId: string,
  recordKey: string,
  payload: unknown,
  action: 'upsert' | 'delete' = 'upsert',
): Promise<void> {
  const clientUpdatedAt = new Date(lastStamp = Math.max(Date.now(), lastStamp + 1)).toISOString();
  const id = `${userId}::${recordKey}`;

  await persistRecordMutation({
    id,
    userId,
    recordKey,
    action,
    payload,
    clientUpdatedAt,
    attempts: 0,
  });

  const queued = await listQueuedMutations(userId);
  if (!supabase || !isSupabaseConfigured || userId === 'local-preview') {
    emit({ status: 'local-only', pendingCount: queued.length });
    return;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    emit({ status: 'offline', pendingCount: queued.length });
    return;
  }
  emit({ status: 'pending', pendingCount: queued.length });
  void flushOutbox(userId);
}

/**
 * Flushes all pending outbox mutations for a specific authenticated user.
 * NEVER marks a record as synced unless Supabase confirms success.
 */
export async function flushOutbox(userId: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured || !userId || userId === 'local-preview') {
    emit({ status: 'local-only' });
    return false;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queued = await listQueuedMutations(userId);
    emit({ status: 'offline', pendingCount: queued.length });
    return false;
  }

  const active = flushes.get(userId);
  if (active) return active;

  const flushInFlight = (async () => {
    const { data: sessionData, error: sessionErr } = await supabase!.auth.getSession();
    if (sessionErr || !sessionData.session || sessionData.session.user.id !== userId) {
      const queued = await listQueuedMutations(userId);
      emit({
        status: 'error',
        pendingCount: queued.length,
        lastError: 'Session expired. Sign in again to sync pending changes.',
      });
      return false;
    }

    const mutations = await listQueuedMutations(userId);
    if (mutations.length === 0) {
      emit({ status: 'synced', pendingCount: 0, lastError: null });
      return true;
    }

    emit({ status: 'syncing', pendingCount: mutations.length, lastError: null });
    let allOk = true;

    for (const mut of mutations) {
      try {
        const { data: remote, error: readError } = await supabase!
          .from('journal_records').select('payload')
          .eq('user_id', userId).eq('record_key', mut.recordKey).maybeSingle();
        if (readError) throw readError;
        let payload = mut.payload;
        if (remote) {
          if (mut.basePayload === undefined) {
            // Legacy or unknown base: only accept an already identical upload.
            if (mut.action === 'delete' || JSON.stringify(remote.payload) !== JSON.stringify(payload)) {
              throw new Error('Sync conflict: original cloud version unavailable; local changes retained.');
            }
          } else if (mut.action === 'delete') {
            const check = mergeSnapshots(mut.basePayload, null, remote.payload);
            if (check.conflicts.length || check.value !== null) throw new Error('Sync conflict: record changed before deletion.');
          } else {
            const merged = mergeSnapshots(mut.basePayload, payload, remote.payload);
            if (merged.conflicts.length) throw new Error('Sync conflict: concurrent edits; local changes retained.');
            payload = merged.value;
          }
        } else if (mut.basePayload !== undefined && mut.action !== 'delete') {
          throw new Error('Sync conflict: cloud record missing; local changes retained.');
        }
        const { data: written, error: writeError } = await supabase!.rpc('dearlife_compare_write', {
          p_key: mut.recordKey, p_exists: !!remote, p_expected: remote?.payload ?? null,
          p_payload: mut.action === 'delete' ? null : payload,
          p_stamp: mut.clientUpdatedAt, p_delete: mut.action === 'delete',
        });
        if (writeError) throw writeError;
        if (written !== true) throw new Error('Sync conflict: cloud changed during upload; retry required.');
        if (mut.action !== 'delete' && (await listQueuedMutations(userId)).some(m => m.id === mut.id && m.clientUpdatedAt === mut.clientUpdatedAt)) {
          await putCachedRecord({
            id: mut.id, userId, recordKey: mut.recordKey, payload,
            clientUpdatedAt: mut.clientUpdatedAt, syncedAt: new Date().toISOString(),
          });
        }

        await removeQueuedMutationIfMatching(mut.id, mut.clientUpdatedAt);
      } catch (err) {
        allOk = false;
        const msg = syncErrorMessage(err, 'Network error during sync');
        await markMutationFailed(mut, msg);
        emit({ status: 'error', lastError: msg });
      }
    }

    const remaining = await listQueuedMutations(userId);
    if (allOk && remaining.length === 0) {
      currentAttempt = 0;
      const nowIso = new Date().toISOString();
      emit({ status: 'synced', pendingCount: 0, lastSyncedAt: nowIso, lastError: null });
      return true;
    }

    currentAttempt++;
    emit({
      status: remaining.length > 0 ? (allOk ? 'pending' : 'error') : 'synced',
      pendingCount: remaining.length,
    });
    if (remaining.length > 0) scheduleRetry(userId);
    return false;
  })().catch((err: unknown) => {
    emit({ status: 'error', lastError: syncErrorMessage(err, 'Unable to read or update the local synchronization queue') });
    return false;
  }).finally(() => {
    flushes.delete(userId);
  });

  flushes.set(userId, flushInFlight);
  return flushInFlight;
}

/** Pulls a single record_key from Supabase journal_records with conflict awareness. */
export async function pullRecord<T = unknown>(
  userId: string,
  recordKey: string,
): Promise<{ payload: T | null; fromCloud: boolean; error: string | null }> {
  const local = await getCachedRecord<T>(userId, recordKey);
  if (!supabase || !isSupabaseConfigured || !userId) {
    return { payload: (local?.payload as T) ?? null, fromCloud: false, error: null };
  }

  const queued = await listQueuedMutations(userId);
  const hasPendingForKey = queued.some((m) => m.recordKey === recordKey);

  try {
    const { data, error } = await supabase
      .from('journal_records')
      .select('payload')
      .eq('user_id', userId)
      .eq('record_key', recordKey)
      .maybeSingle();

    if (error) throw error;

    // Never overwrite unsynced local edits with older cloud state
    if (hasPendingForKey || (await listQueuedMutations(userId)).some(m => m.recordKey === recordKey)) {
      return { payload: ((await getCachedRecord<T>(userId, recordKey))?.payload as T) ?? null, fromCloud: false, error: null };
    }

    if (data && data.payload !== undefined) {
      const nowIso = new Date().toISOString();
      await putCachedRecord({
        id: `${userId}::${recordKey}`,
        userId,
        recordKey,
        payload: data.payload,
        clientUpdatedAt: nowIso,
        syncedAt: nowIso,
      });
      return { payload: data.payload as T, fromCloud: true, error: null };
    }

    return { payload: (local?.payload as T) ?? null, fromCloud: false, error: null };
  } catch (err) {
    const msg = syncErrorMessage(err, 'Unable to reach Supabase');
    return { payload: (local?.payload as T) ?? null, fromCloud: false, error: msg };
  }
}

/** Loads all existing original Dear, Life records for the signed-in user (read-only audit/import). */
export async function listRemoteRecordKeys(userId: string): Promise<string[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('journal_records')
    .select('record_key')
    .eq('user_id', userId);
  if (error || !data) return [];
  return data.map((row) => String(row.record_key));
}

/** Syncs user profile/preferences to public.profiles (fails gracefully if additive table not migrated yet). */
export async function syncProfileToCloud(
  userId: string,
  state: PlannerState,
): Promise<void> {
  if (!supabase || !isSupabaseConfigured || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
  try {
    const theme = document.documentElement.getAttribute('data-theme') === 'night' ? 'night' : 'day';
    await supabase.from('profiles').upsert(
      {
        id: userId,
        display_name: state.settings.displayName,
        theme,
        environment_override: state.settings.environmentOverride,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        water_goal_ml: state.settings.waterGoalMl,
        serving_size_ml: state.settings.servingSizeMl,
        water_unit: state.settings.waterUnit,
        sleep_goal_hours: state.settings.sleepGoalHours,
        focus_daily_minutes: state.settings.focusDailyMinutes,
        reading_goal_books: state.settings.readingGoalBooks,
        reminders: state.settings.reminders,
      },
      { onConflict: 'id' },
    );
  } catch {
    // Graceful no-op before additive migration is applied
  }
}

/** Subscribes to cross-device changes on public.journal_records for the signed-in user. */
export function subscribeRemoteChanges(
  userId: string,
  onRemoteUpdate: (recordKey: string, payload: unknown) => void,
): () => void {
  if (!supabase || !isSupabaseConfigured || !userId) return () => undefined;

  const channel = supabase
    .channel(`dear-life-sync-${userId}-${++channelId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'journal_records',
        filter: `user_id=eq.${userId}`,
      },
      (change) => {
        const rec = (change.new || {}) as { record_key?: string; payload?: unknown };
        if (change.new && (change.new as { user_id?: string }).user_id === userId && rec.record_key && rec.payload !== undefined) {
          onRemoteUpdate(rec.record_key, rec.payload);
        }
      },
    )
    .subscribe();

  return () => {
    void supabase!.removeChannel(channel);
  };
}

/** Reconciles pending mutations when browser comes online. */
export function isPendingMutation(mut: OutboxMutation): boolean {
  return mut.attempts >= 0;
}

/** Read-only conflict inspection. Never changes the queue or cloud records. */
export async function inspectSyncConflicts(userId: string) {
  if (!supabase || !isSupabaseConfigured) throw new Error('Cloud synchronization unavailable');
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== userId) throw new Error('Sign in again to inspect conflicts');
  const pending = (await listQueuedMutations(userId)).filter(m => m.lastError?.startsWith('Sync conflict:'));
  return Promise.all(pending.map(async mutation => {
    const { data: remote, error: readError } = await supabase!
      .from('journal_records').select('payload')
      .eq('user_id', userId).eq('record_key', mutation.recordKey).maybeSingle();
    if (readError) throw readError;
    const comparison = mutation.basePayload !== undefined && remote && mutation.action === 'upsert'
      ? mergeSnapshots(mutation.basePayload, mutation.payload, remote.payload) : null;
    return {
      recordKey: mutation.recordKey,
      clientUpdatedAt: mutation.clientUpdatedAt,
      action: mutation.action,
      baseKnown: mutation.basePayload !== undefined,
      base: mutation.basePayload,
      local: mutation.payload,
      cloudExists: remote !== null,
      cloud: remote?.payload,
      conflictingPaths: comparison?.conflicts ?? [],
      reason: mutation.lastError,
    };
  }));
}

/** Keep reviewed local changes; subsequent upload still uses conditional writes. */
export async function keepReviewedLocal(userId: string, reviewed: Awaited<ReturnType<typeof inspectSyncConflicts>>[number]): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) throw new Error('Cloud synchronization unavailable');
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== userId) throw new Error('Sign in again to resolve conflicts');
  if (!reviewed.cloudExists) throw new Error('Missing cloud records require separate recovery.');
  const active = flushes.get(userId);
  if (active) await active;
  const { data: remote, error: readError } = await supabase.from('journal_records').select('payload')
    .eq('user_id', userId).eq('record_key', reviewed.recordKey).maybeSingle();
  if (readError) throw readError;
  if (!remote || JSON.stringify(remote.payload) !== JSON.stringify(reviewed.cloud)) throw new Error('Cloud version changed. Refresh comparison.');
  const changed = await rebaseReviewedMutation(`${userId}::${reviewed.recordKey}`, reviewed.clientUpdatedAt, reviewed.cloud);
  if (!changed) throw new Error('Local version changed. Refresh comparison.');
  return flushOutbox(userId);
}
