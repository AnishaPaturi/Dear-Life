import { useCallback, useEffect, useRef, useState } from 'react';
import { pullRecord, queueRecordWrite, subscribeRemoteChanges } from '../lib/sync';
import { useAuth } from '../store/AuthContext';

/**
 * Account-scoped IndexedDB + real two-way Supabase record hook.
 * Reads & writes exact original Dear, Life record_keys in public.journal_records
 * so all existing user data is preserved intact.
 */
export function useCloudRecord<T>(recordKey: string, initialValue: T, year = 2027) {
  const { accountScope, user } = useAuth();
  const userId = user?.id;
  const scopedKey = year === 2027 ? recordKey : `year:${year}:${recordKey}`;
  const [value, setValue] = useState<T>(initialValue);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRef = useRef<T>(initialValue);
  const initialRef = useRef<T>(initialValue);

  useEffect(() => {
    let active = true;
    setReady(false);
    setError(null);
    latestRef.current = initialRef.current;
    setValue(initialRef.current);

    pullRecord<T>(accountScope, scopedKey).then(({ payload, error: pullErr }) => {
      if (!active) return;
      if (payload !== null && payload !== undefined) {
        latestRef.current = payload;
        setValue(payload);
      }
      if (pullErr) setError(pullErr);
      setReady(true);
    });

    const unsub = userId
      ? subscribeRemoteChanges(userId, (changedKey, payload) => {
          if (changedKey === scopedKey && active) {
            latestRef.current = payload as T;
            setValue(payload as T);
          }
        })
      : () => undefined;

    return () => {
      active = false;
      unsub();
    };
  }, [accountScope, scopedKey, userId]);

  const update = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const next =
        typeof updater === 'function'
          ? (updater as (prev: T) => T)(latestRef.current)
          : updater;
      latestRef.current = next;
      setValue(next);
      void queueRecordWrite(accountScope, scopedKey, next, 'upsert').catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to save changes locally.');
      });
    },
    [accountScope, scopedKey],
  );

  return { value, update, ready, error, recordKey: scopedKey };
}
