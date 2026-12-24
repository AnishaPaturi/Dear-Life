import { PlannerState } from '../types/planner';

const DB_NAME = 'dear-life-planner-db';
const DB_VERSION = 3;
const STATE_STORE = 'state';
const RECORD_STORE = 'records';
const QUEUE_STORE = 'sync_queue';
const RECOVERY_STORE = 'sync_recovery';

export interface OutboxMutation {
  /** Strictly account-scoped key: `${userId}::${recordKey}` */
  id: string;
  userId: string;
  recordKey: string;
  action: 'upsert' | 'delete';
  payload: unknown;
  clientUpdatedAt: string;
  attempts: number;
  lastError?: string;
  /** Last known synchronized payload, retained across offline edits. Undefined means unknown. */
  basePayload?: unknown;
}

export interface CachedRecord {
  /** Strictly account-scoped key: `${userId}::${recordKey}` */
  id: string;
  userId: string;
  recordKey: string;
  payload: unknown;
  clientUpdatedAt: string;
  syncedAt: string | null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
      if (!db.objectStoreNames.contains(RECORD_STORE)) {
        db.createObjectStore(RECORD_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(RECOVERY_STORE)) db.createObjectStore(RECOVERY_STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // Allow another tab or a newer app version to upgrade the schema.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onblocked = () => reject(new Error('Database upgrade blocked. Close other Dear, Life tabs and reopen the app.'));
    request.onerror = () => reject(request.error ?? new Error('Failed to open database'));
  });
}

const stateKeyFor = (accountScope: string) => `account:${accountScope}:primary_state`;
const fallbackKeyFor = (accountScope: string) => `dear_life_state_v2:${accountScope}`;

export async function loadPlannerState(accountScope = 'local-preview'): Promise<PlannerState | null> {
  try {
    const db = await openDatabase();
    const res = await new Promise<PlannerState | null>((resolve, reject) => {
      const tx = db.transaction(STATE_STORE, 'readonly');
      const req = tx.objectStore(STATE_STORE).get(stateKeyFor(accountScope));
      req.onsuccess = () => resolve((req.result as PlannerState) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (res) return res;
  } catch {
    // Fallback below
  }
  try {
    const raw = localStorage.getItem(fallbackKeyFor(accountScope));
    return raw ? (JSON.parse(raw) as PlannerState) : null;
  } catch {
    return null;
  }
}

export async function savePlannerState(state: PlannerState, accountScope = 'local-preview'): Promise<boolean> {
  let committed = false;
  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STATE_STORE, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
        tx.objectStore(STATE_STORE).put(state, stateKeyFor(accountScope));
      });
      committed = true;
    } finally { db.close(); }
  } catch { /* Fallback below. */ }
  try {
    localStorage.setItem(fallbackKeyFor(accountScope), JSON.stringify(state));
  } catch { /* IndexedDB may still have committed. */ }
  return committed;
}

export async function clearAccountLocalData(accountScope: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STATE_STORE, RECORD_STORE, QUEUE_STORE, RECOVERY_STORE], 'readwrite');
      tx.objectStore(STATE_STORE).delete(stateKeyFor(accountScope));

      const records = tx.objectStore(RECORD_STORE);
      const recCursor = records.openCursor();
      recCursor.onsuccess = () => {
        const c = recCursor.result;
        if (c) {
          if (String(c.key).startsWith(`${accountScope}::`)) c.delete();
          c.continue();
        }
      };

      const archiveCursor = tx.objectStore(RECOVERY_STORE).openCursor();
      archiveCursor.onsuccess = () => {
        const c = archiveCursor.result;
        if (c) {
          if (c.value.userId === accountScope) c.delete();
          c.continue();
        }
      };
      const queue = tx.objectStore(QUEUE_STORE);
      const qCursor = queue.openCursor();
      qCursor.onsuccess = () => {
        const c = qCursor.result;
        if (c) {
          if (String(c.key).startsWith(`${accountScope}::`)) c.delete();
          c.continue();
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(fallbackKeyFor(accountScope));
  } catch {
    // ignore
  }
}

export async function clearPlannerDatabase(): Promise<void> {
  await clearAccountLocalData('local-preview');
}

// ---------- Per-record account-scoped cache (matches public.journal_records) ----------

export async function getCachedRecord<T = unknown>(userId: string, recordKey: string): Promise<CachedRecord | null> {
  try {
    const db = await openDatabase();
    return await new Promise<CachedRecord | null>((resolve, reject) => {
      const tx = db.transaction(RECORD_STORE, 'readonly');
      const req = tx.objectStore(RECORD_STORE).get(`${userId}::${recordKey}`);
      req.onsuccess = () => resolve((req.result as CachedRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function putCachedRecord(record: CachedRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORD_STORE, 'readwrite');
      const req = tx.objectStore(RECORD_STORE).put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore quota
  }
}

export async function deleteCachedRecord(userId: string, recordKey: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORD_STORE, 'readwrite');
      tx.objectStore(RECORD_STORE).delete(`${userId}::${recordKey}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

// ---------- Persistent deduplicated offline mutation outbox ----------

export async function enqueueMutation(mutation: OutboxMutation): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    // Putting by `${userId}::${recordKey}` deduplicates rapid edits safely
    tx.objectStore(QUEUE_STORE).put(mutation);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listQueuedMutations(userId: string): Promise<OutboxMutation[]> {
  const db = await openDatabase();
  try {
    const all = await new Promise<OutboxMutation[]>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const req = tx.objectStore(QUEUE_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OutboxMutation[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    return all
      .filter((m) => m.userId === userId)
      .sort((a, b) => a.clientUpdatedAt.localeCompare(b.clientUpdatedAt));
  } finally {
    db.close();
  }
}

export async function removeQueuedMutationIfMatching(
  id: string,
  clientUpdatedAt: string,
): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.get(id);
    req.onsuccess = () => {
      const current = req.result as OutboxMutation | undefined;
      if (current && current.clientUpdatedAt === clientUpdatedAt) {
        store.delete(id);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function markMutationFailed(
  mutation: OutboxMutation,
  errorMessage: string,
): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.get(mutation.id);
    req.onsuccess = () => {
      const cur = req.result as OutboxMutation | undefined;
      if (cur && cur.clientUpdatedAt === mutation.clientUpdatedAt) {
        store.put({
          ...cur,
          attempts: cur.attempts + 1,
          lastError: errorMessage,
        });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Persist the local record and its outbox mutation in one durable transaction. */
export async function persistRecordMutation(mutation: OutboxMutation, plannerState?: PlannerState): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(plannerState ? [STATE_STORE, RECORD_STORE, QUEUE_STORE] : [RECORD_STORE, QUEUE_STORE], 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('Local save transaction aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Local save transaction failed'));
      const records = tx.objectStore(RECORD_STORE);
      const queue = tx.objectStore(QUEUE_STORE);
      const existing = queue.get(mutation.id);
      existing.onsuccess = () => {
        const previous = existing.result as OutboxMutation | undefined;
        if (previous && previous.clientUpdatedAt > mutation.clientUpdatedAt) return;
        const cached = records.get(mutation.id);
        cached.onsuccess = () => {
          const record = cached.result as CachedRecord | undefined;
          const basePayload = previous ? previous.basePayload : record?.syncedAt ? record.payload : undefined;
          if (mutation.action === 'delete') records.delete(mutation.id);
          else records.put({
            id: mutation.id, userId: mutation.userId, recordKey: mutation.recordKey,
            payload: mutation.payload, clientUpdatedAt: mutation.clientUpdatedAt, syncedAt: null,
          } satisfies CachedRecord);
          queue.put({ ...mutation, basePayload });
          if (plannerState) tx.objectStore(STATE_STORE).put(plannerState, stateKeyFor(mutation.userId));
        };
      };
    });
  } finally {
    db.close();
  }
}

/** Explicitly rebase a reviewed pending mutation without losing newer edits. */
export async function rebaseReviewedMutation(id: string, stamp: string, cloudPayload: unknown): Promise<boolean> {
  const db = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      const store = tx.objectStore(QUEUE_STORE);
      let changed = false;
      const req = store.get(id);
      req.onsuccess = () => {
        const current = req.result as OutboxMutation | undefined;
        if (!current || current.clientUpdatedAt !== stamp || !current.lastError?.startsWith('Sync conflict:')) return;
        store.put({ ...current, basePayload: cloudPayload, attempts: 0, lastError: undefined });
        changed = true;
      };
      tx.oncomplete = () => resolve(changed);
      tx.onabort = () => reject(tx.error ?? new Error('Recovery aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Recovery failed'));
    });
  } finally { db.close(); }
}

/** Atomically archive a reviewed edit before accepting an existing cloud record. */
export async function archiveAndAcceptCloud(id: string, stamp: string, payload: unknown): Promise<boolean> {
  const db = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction([QUEUE_STORE, RECORD_STORE, RECOVERY_STORE], 'readwrite');
      const queue = tx.objectStore(QUEUE_STORE);
      let changed = false;
      const req = queue.get(id);
      req.onsuccess = () => {
        const current = req.result as OutboxMutation | undefined;
        if (!current || current.clientUpdatedAt !== stamp || !current.lastError?.startsWith('Sync conflict:')) return;
        tx.objectStore(RECOVERY_STORE).put({ ...current, id: JSON.stringify([id, stamp]), archivedAt: new Date().toISOString() });
        tx.objectStore(RECORD_STORE).put({
          id, userId: current.userId, recordKey: current.recordKey, payload,
          clientUpdatedAt: stamp, syncedAt: new Date().toISOString(),
        } satisfies CachedRecord);
        queue.delete(id);
        changed = true;
      };
      tx.oncomplete = () => resolve(changed);
      tx.onabort = () => reject(tx.error ?? new Error('Recovery aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Recovery failed'));
    });
  } finally { db.close(); }
}

export interface ArchivedMutation extends OutboxMutation {
  archivedAt: string;
}

/** Read recovery copies for one account without modifying pending edits. */
export async function listRecoveryCopies(userId: string): Promise<ArchivedMutation[]> {
  const db = await openDatabase();
  try {
    return await new Promise<ArchivedMutation[]>((resolve, reject) => {
      const tx = db.transaction(RECOVERY_STORE, 'readonly');
      const request = tx.objectStore(RECOVERY_STORE).getAll();
      request.onsuccess = () => resolve((request.result as ArchivedMutation[])
        .filter(record => record.userId === userId)
        .sort((a,b) => b.archivedAt.localeCompare(a.archivedAt)));
      request.onerror = () => reject(request.error);
      tx.onabort = () => reject(tx.error ?? new Error('Recovery archive read aborted'));
    });
  } finally { db.close(); }
}

/** Acknowledge only the uploaded mutation; never replace a newer local edit. */
export async function acknowledgeUploadedMutation(mutation: OutboxMutation, payload: unknown): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([QUEUE_STORE, RECORD_STORE], 'readwrite');
      const queue = tx.objectStore(QUEUE_STORE);
      const records = tx.objectStore(RECORD_STORE);
      const req = queue.get(mutation.id);
      req.onsuccess = () => {
        const current = req.result as OutboxMutation | undefined;
        if (!current) return;
        if (current.clientUpdatedAt !== mutation.clientUpdatedAt) {
          // A newer edit may have been based on a different device snapshot.
          // Only advance its baseline when the uploaded snapshot is unchanged
          // by the server-side merge; otherwise retain the original baseline.
          if (mutation.action === 'upsert' && current.action === 'upsert' &&
              current.clientUpdatedAt > mutation.clientUpdatedAt &&
              JSON.stringify(current.basePayload) === JSON.stringify(mutation.basePayload) &&
              JSON.stringify(payload) === JSON.stringify(mutation.payload)) {
            queue.put({ ...current, basePayload: payload });
          }
          return;
        }
        if (mutation.action === 'delete') records.delete(mutation.id);
        else records.put({
          id: mutation.id, userId: mutation.userId, recordKey: mutation.recordKey,
          payload, clientUpdatedAt: mutation.clientUpdatedAt, syncedAt: new Date().toISOString(),
        } satisfies CachedRecord);
        queue.delete(mutation.id);
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('Upload acknowledgement aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Upload acknowledgement failed'));
    });
  } finally { db.close(); }
}

/** Cache a cloud snapshot only when no local mutation is pending. */
export async function cacheCloudIfIdle(record: CachedRecord): Promise<boolean> {
  const db = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction([QUEUE_STORE, RECORD_STORE], 'readwrite');
      let saved = false;
      const req = tx.objectStore(QUEUE_STORE).get(record.id);
      req.onsuccess = () => {
        if (req.result) return;
        tx.objectStore(RECORD_STORE).put(record);
        saved = true;
      };
      tx.oncomplete = () => resolve(saved);
      tx.onabort = () => reject(tx.error ?? new Error('Cloud cache transaction aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Cloud cache transaction failed'));
    });
  } finally { db.close(); }
}
