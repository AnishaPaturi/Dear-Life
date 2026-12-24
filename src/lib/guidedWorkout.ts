import type { FitnessPreferences } from '../types/planner';

export type ExerciseTemplate = { id: string; name: string; equipment: 'none' | 'basic' | 'gym' };
export const EXERCISE_LIBRARY: readonly ExerciseTemplate[] = [
  { id: 'chair-squat', name: 'Chair squat', equipment: 'none' },
  { id: 'wall-pushup', name: 'Wall push-up', equipment: 'none' },
  { id: 'glute-bridge', name: 'Glute bridge', equipment: 'none' },
  { id: 'bird-dog', name: 'Bird dog', equipment: 'none' },
  { id: 'band-row', name: 'Resistance band row', equipment: 'basic' },
  { id: 'dumbbell-curl', name: 'Dumbbell curl', equipment: 'basic' },
  { id: 'leg-press', name: 'Leg press', equipment: 'gym' },
  { id: 'seated-row', name: 'Seated machine row', equipment: 'gym' },
];

export function availableExercises(equipment: FitnessPreferences['equipment']): ExerciseTemplate[] {
  return EXERCISE_LIBRARY.filter(e => e.equipment === 'none' || e.equipment === equipment);
}

export type GuidedSet = { id: string; exerciseId: string; targetReps: number; status: 'pending' | 'completed' | 'skipped'; actualReps?: number; weight?: number };
export type GuidedSession = { version: 1; workoutId: string; sets: GuidedSet[]; restSeconds?: number; restUntil?: number };

export function createGuidedSession(workoutId: string, sets: { exerciseId: string; targetReps: number }[]): GuidedSession | null {
  if (!workoutId || !sets.length || sets.length > 100 || sets.some(s => !EXERCISE_LIBRARY.some(e => e.id === s.exerciseId) || !Number.isInteger(s.targetReps) || s.targetReps < 1 || s.targetReps > 100)) return null;
  return { version: 1, workoutId, sets: sets.map((s,i) => ({ ...s, id: workoutId + ':' + i, status: 'pending' })) };
}

export function nextGuidedSet(session: GuidedSession): GuidedSet | undefined {
  return session.sets.find(s => s.status === 'pending');
}

export function recordGuidedSet(session: GuidedSession, id: string, result: { status: 'skipped' } | { status: 'completed'; actualReps: number; weight: number }): GuidedSession {
  if (nextGuidedSet(session)?.id !== id) return session;
  if (result.status === 'completed' && (!Number.isInteger(result.actualReps) || result.actualReps < 1 || !Number.isFinite(result.weight) || result.weight < 0)) return session;
  return { ...session, sets: session.sets.map(s => s.id === id ? { ...s, ...result } : s) };
}

export function guidedStorageKey(scope: string): string {
  return 'dearlife:guided-workout:v1:' + encodeURIComponent(scope);
}

export function restoreGuidedSession(raw: string | null, workoutId: string): GuidedSession | null {
  try {
    if (!raw || !workoutId) return null;
    const value = JSON.parse(raw);
    if (value?.version !== 1 || value.workoutId !== workoutId || !Array.isArray(value.sets) || !value.sets.length || value.sets.length > 100) return null;
    let pending = false;
    const sets: GuidedSet[] = [];
    for (const [i, s] of value.sets.entries()) {
      if (!s || s.id !== workoutId + ':' + i || !EXERCISE_LIBRARY.some(e => e.id === s.exerciseId) || !Number.isInteger(s.targetReps) || s.targetReps < 1 || s.targetReps > 100 || !['pending','completed','skipped'].includes(s.status)) return null;
      if (pending && s.status !== 'pending') return null;
      const base = { id: s.id, exerciseId: s.exerciseId, targetReps: s.targetReps };
      if (s.status === 'completed') {
        if (!Number.isInteger(s.actualReps) || s.actualReps < 1 || !Number.isFinite(s.weight) || s.weight < 0) return null;
        sets.push({...base, status:'completed', actualReps:s.actualReps, weight:s.weight});
      } else {
        if (s.status === 'pending') pending = true;
        sets.push({...base, status:s.status});
      }
    }
    if (value.restSeconds !== undefined && (!Number.isInteger(value.restSeconds) || value.restSeconds < 0 || value.restSeconds > 300)) return null;
    if (value.restUntil !== undefined && (!Number.isSafeInteger(value.restUntil) || value.restUntil < 0)) return null;
    return {version:1, workoutId, sets, ...(value.restSeconds === undefined ? {} : {restSeconds:value.restSeconds}), ...(value.restUntil === undefined ? {} : {restUntil:value.restUntil})};
  } catch { return null; }
}

export function loadGuidedSession(storage: Pick<Storage,'getItem'>, scope: string, workoutId: string): GuidedSession | null {
  return restoreGuidedSession(storage.getItem(guidedStorageKey(scope)), workoutId);
}

export function persistGuidedSession(storage: Pick<Storage,'setItem'|'removeItem'>, scope: string, session: GuidedSession | null): void {
  const key = guidedStorageKey(scope);
  if (session) {
    const raw = JSON.stringify(session);
    if (!restoreGuidedSession(raw, session.workoutId)) throw new Error('Invalid guided session');
    storage.setItem(key, raw);
  } else storage.removeItem(key);
}

export function completedGuidedExercises(session: GuidedSession, makeId: () => string) {
  const completed = session.sets.filter(s => s.status === 'completed');
  return [...new Set(completed.map(s => s.exerciseId))].map(id => ({
    id: makeId(),
    name: EXERCISE_LIBRARY.find(e => e.id === id)?.name ?? id,
    sets: completed.filter(s => s.exerciseId === id).map(s => ({id:s.id, reps:s.actualReps!, weight:s.weight!})),
  }));
}
