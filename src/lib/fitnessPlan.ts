import type { FitnessPlanDay, FitnessPreferences, WorkoutSession } from '../types/planner';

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

export function activityFocus(type: FitnessPlanDay['type'], equipment: FitnessPreferences['equipment']): string {
  if (type === 'strength') return equipment === 'gym' ? 'Strength (gym equipment)' : equipment === 'basic' ? 'Strength (available basic equipment)' : 'Bodyweight strength';
  if (type === 'cycling') return 'Cycling (bike access required)';
  if (type === 'swim') return 'Swimming (pool access required)';
  return type === 'rest' ? 'Rest & recovery' : type;
}

export function suggestWeeklyPlan(p: FitnessPreferences): FitnessPlanDay[] {
  const activities = [...new Set(p.activities)].filter(t => types.includes(t) && (p.experience !== 'beginner' || t !== 'hiit'));
  if (!activities.length || !p.trainingDays.length || !Number.isFinite(p.sessionMinutes)) return [];
  let index = 0;
  let previousHard = false;
  return labels.map((label, dayIndex) => {
    const selected = p.trainingDays.includes(dayIndex);
    const type = selected && index < 6 && !previousHard ? activities[index++ % activities.length] : 'rest';
    previousHard = type === 'hiit' || type === 'strength';
    return { dayIndex, label, type, focus: activityFocus(type, p.equipment), targetMinutes: type === 'rest' ? 0 : Math.max(5, Math.min(p.experience === 'beginner' ? 30 : 60, Math.round(p.sessionMinutes))) };
  });
}

export function approveWeeklyPlan(current: FitnessPlanDay[], expected: FitnessPlanDay[], proposed: FitnessPlanDay[]): FitnessPlanDay[] {
  if (JSON.stringify(current) !== JSON.stringify(expected) || proposed.length !== 7) return current;
  const normalized = proposed.map(normalizePlanDay);
  if (normalized.some(d => d === null)) return current;
  const valid = normalized as FitnessPlanDay[];
  if (new Set(valid.map(d => d.dayIndex)).size !== 7) return current;
  return valid.sort((a,b) => a.dayIndex-b.dayIndex);
}

/** Conservative, local adaptation: recent recorded sessions can shorten, never increase, suggestions. */
export function suggestAdaptivePlan(p: FitnessPreferences, history: WorkoutSession[], today: string): FitnessPlanDay[] {
  const end = new Date(today + 'T12:00:00Z');
  if (!Number.isFinite(end.getTime())) return suggestWeeklyPlan(p);
  const start = new Date(end.getTime() - 14 * 86400000).toISOString().slice(0,10);
  const recent = [...new Map(history.filter(w => w.date >= start && w.date < today && Number.isFinite(w.durationMinutes) && w.durationMinutes > 0).map(w => [w.id,w])).values()];
  return suggestWeeklyPlan(p).map(day => {
    if (day.type === 'rest') return day;
    const durations = recent.filter(w => w.type === day.type).map(w => w.durationMinutes).sort((a,b)=>a-b);
    if (durations.length < 2) return day;
    const typical = durations[Math.floor((durations.length-1)/2)];
    return {...day,targetMinutes: Math.min(day.targetMinutes,Math.max(5,Math.floor(typical)))};
  });
}
