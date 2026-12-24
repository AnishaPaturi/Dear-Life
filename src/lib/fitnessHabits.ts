import type { Habit, WorkoutSession, PlannerState } from '../types/planner';
import { validWorkouts } from './dailyWellness';

export function fitnessHabitProgress(habit: Habit, workouts: WorkoutSession[], date: string): number | null {
  const rule = habit.fitnessRule;
  if (!rule || habit.integrationRule?.enabled || !['sessions','minutes'].includes(rule.metric)) return null;
  const matching = validWorkouts(workouts,[date]).filter(w => !rule.activity || w.type === rule.activity);
  return rule.metric === 'sessions' ? matching.length : matching.reduce((sum,w)=>sum+w.durationMinutes,0);
}

export function habitProgress(state: Pick<PlannerState, 'habits' | 'workouts' | 'habitLogs'>, habit: Habit, date: string): number {
  return fitnessHabitProgress(habit,state.workouts ?? [],date) ?? (state.habitLogs[date]?.[habit.id] ?? 0);
}
export function habitProgressLogs(state: Pick<PlannerState, 'habits' | 'workouts' | 'habitLogs'>, date: string): Record<string,number> {
  return Object.fromEntries(state.habits.map(h=>[h.id,habitProgress(state,h,date)]));
}
