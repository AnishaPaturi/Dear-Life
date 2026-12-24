import type { WorkoutSession, WaterEntry } from '../types/planner';

export function validWorkouts(records: WorkoutSession[], dates: string[]) {
  return [...new Map(records.filter(w => dates.includes(w.date) && Number.isFinite(w.durationMinutes) && w.durationMinutes > 0).map(w => [w.id,w])).values()];
}
export function dailyActivity(records: WorkoutSession[], date: string) {
  const workouts = validWorkouts(records, [date]);
  const energy = workouts.filter(w => typeof w.calories === 'number' && Number.isFinite(w.calories) && w.calories >= 0);
  return { count: workouts.length, minutes: workouts.reduce((n,w)=>n+w.durationMinutes,0), calories: energy.length ? energy.reduce((n,w)=>n+(w.calories ?? 0),0) : null, energyCount: energy.length };
}
export function dailyHydration(entries: WaterEntry[]) {
  return [...new Map(entries.filter(e => Number.isFinite(e.amountMl) && e.amountMl > 0).map(e => [e.id,e])).values()].reduce((n,e)=>n+e.amountMl,0);
}
