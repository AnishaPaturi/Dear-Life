import type { FitnessPlanDay } from '../types/planner';

/** AI may only shorten an existing locally generated plan, never change activities or rest days. */
export function validateAIPlan(baseline: FitnessPlanDay[], response: unknown): FitnessPlanDay[] | null {
  if (baseline.length !== 7 || !Array.isArray(response) || response.length !== 7) return null;
  const durations = new Map<number, number>();
  for (const item of response) {
    if (!item || typeof item !== 'object' || !Number.isInteger(item.dayIndex) || !Number.isInteger(item.targetMinutes) || durations.has(item.dayIndex)) return null;
    const day = baseline.find(d => d.dayIndex === item.dayIndex);
    if (!day || (day.type === 'rest' ? item.targetMinutes !== 0 : item.targetMinutes < 5 || item.targetMinutes > day.targetMinutes)) return null;
    durations.set(item.dayIndex, item.targetMinutes);
  }
  return baseline.map(day => ({...day, targetMinutes: durations.get(day.dayIndex)!}));
}
