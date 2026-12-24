import type { PlannerState } from '../types/planner';
import { toLocalDateKey } from '../utils/dates';
import { validWorkouts } from './dailyWellness';

export function dueFitnessReminder(state: Pick<PlannerState,'fitnessSettings'|'fitnessPlan'|'workouts'>, now: Date): string | null {
  const reminder = state.fitnessSettings?.reminder;
  if (!reminder?.enabled || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time) || !Number.isFinite(now.getTime())) return null;
  const date = toLocalDateKey(now);
  const day = state.fitnessPlan?.find(d=>d.dayIndex === (now.getDay()+6)%7);
  if (!day || day.type === 'rest' || !(day.targetMinutes > 0)) return null;
  const [hour,minute] = reminder.time.split(':').map(Number);
  const elapsed = now.getHours()*60+now.getMinutes()-hour*60-minute;
  if (elapsed < 0 || elapsed >= 60) return null;
  if (validWorkouts(state.workouts ?? [],[date]).length) return null;
  return date;
}
