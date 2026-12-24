import type { Habit, WorkoutSession } from '../types/planner';
import { validWorkouts } from './dailyWellness';

export function fitnessHabitProgress(habit: Habit, workouts: WorkoutSession[], date: string): number | null {
  const rule = habit.fitnessRule;
  if (!rule || habit.integrationRule || !['sessions','minutes'].includes(rule.metric)) return null;
  const matching = validWorkouts(workouts,[date]).filter(w => !rule.activity || w.type === rule.activity);
  return rule.metric === 'sessions' ? matching.length : matching.reduce((sum,w)=>sum+w.durationMinutes,0);
}
