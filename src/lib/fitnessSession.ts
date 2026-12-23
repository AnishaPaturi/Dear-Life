export type ActiveWorkout = { id: string; startedAt: number | null; elapsedMs: number };

export function restoreActiveWorkout(raw: string | null, makeId: () => string): ActiveWorkout | null {
  try {
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || !Number.isFinite(value.elapsedMs) || value.elapsedMs < 0 ||
        !(value.startedAt === null || (Number.isFinite(value.startedAt) && value.startedAt > 0))) return null;
    return { id: typeof value.id === 'string' && value.id ? value.id : makeId(), startedAt: value.startedAt, elapsedMs: value.elapsedMs };
  } catch { return null; }
}

export function workoutElapsed(session: ActiveWorkout, now: number): number {
  return session.elapsedMs + (session.startedAt === null ? 0 : Math.max(0, now - session.startedAt));
}

export function toggleWorkout(session: ActiveWorkout, now: number): ActiveWorkout {
  return session.startedAt === null ? { ...session, startedAt: now } :
    { ...session, startedAt: null, elapsedMs: workoutElapsed(session, now) };
}

export function workoutCommitted(session: ActiveWorkout, ids: ReadonlySet<string>): boolean {
  return ids.has(session.id);
}
