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
export type GuidedSession = { version: 1; workoutId: string; sets: GuidedSet[] };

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
