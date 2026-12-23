import type { FitnessPlanDay } from '../types/planner';

const labels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const types = ['strength', 'run', 'walk', 'yoga', 'cycling', 'hiit', 'stretch', 'swim', 'rest'];

export function normalizePlanDay(day: FitnessPlanDay): FitnessPlanDay | null {
  if (!Number.isInteger(day.dayIndex) || day.dayIndex < 0 || day.dayIndex > 6 || !types.includes(day.type)) return null;
  if (day.type !== 'rest' && (!Number.isFinite(day.targetMinutes) || day.targetMinutes < 1 || day.targetMinutes > 1440)) return null;
  return {
    ...day,
    label: labels[day.dayIndex],
    focus: typeof day.focus === 'string' && day.focus.trim() ? day.focus.trim() : day.type === 'rest' ? 'Rest & recovery' : day.type,
    targetMinutes: day.type === 'rest' ? 0 : Math.round(day.targetMinutes),
  };
}

export function upsertPlanDay(plan: FitnessPlanDay[], day: FitnessPlanDay): FitnessPlanDay[] {
  const valid = normalizePlanDay(day);
  if (!valid) return plan;
  return [...plan.filter(d => d.dayIndex !== valid.dayIndex), valid].sort((a,b) => a.dayIndex - b.dayIndex);
}
