import { habitProgress, habitProgressLogs } from '../lib/fitnessHabits';
import { computeReadingGoalProgress } from '../lib/integrations/processor';
import { AchievementDef, Goal, PlannerState } from '../types/planner';
import { addDays, isHabitDueOnDate, toLocalDateKey } from './dates';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'fitness-first-workout', title: 'First Steps', description: 'Log your first workout.', category: 'wellness', icon: 'check' },
  { id: 'fitness-five-days', title: 'Growing Strong', description: 'Log workouts on five different days.', category: 'wellness', icon: 'flower' },
  { id: 'fitness-ten-days', title: 'Steady Movement', description: 'Log workouts on ten different days.', category: 'wellness', icon: 'award' },
  {
    id: 'first-bloom',
    title: 'First Bloom',
    description: 'Complete your first daily habit in the garden.',
    category: 'habits',
    icon: 'flower',
  },
  {
    id: 'steady-week',
    title: 'Gentle Rhythm',
    description: 'Reach a 5-day streak on any active habit.',
    category: 'habits',
    icon: 'flame',
  },
  {
    id: 'hydrated-day',
    title: 'Full Glass',
    description: 'Reach 100% of your daily hydration target.',
    category: 'wellness',
    icon: 'droplet',
  },
  {
    id: 'restful-night',
    title: 'Well Rested',
    description: 'Log a full night of sleep meeting your sleep goal.',
    category: 'wellness',
    icon: 'moon',
  },
  {
    id: 'deep-roots',
    title: 'Deep Roots',
    description: 'Complete your first focus session with the growing tree.',
    category: 'focus',
    icon: 'tree',
  },
  {
    id: 'focus-grove',
    title: 'Quiet Grove',
    description: 'Accumulate 120 minutes of focused time.',
    category: 'focus',
    icon: 'clock',
  },
  {
    id: 'first-chapter',
    title: 'Turned a Page',
    description: 'Finish reading a book on your bookshelf.',
    category: 'reading',
    icon: 'book',
  },
  {
    id: 'dear-diary',
    title: 'Dear, Life',
    description: 'Write 3 journal or gratitude reflections.',
    category: 'journal',
    icon: 'feather',
  },
  {
    id: 'clear-path',
    title: 'Clear Path',
    description: 'Complete 5 tasks on your planner.',
    category: 'goals',
    icon: 'check',
  },
  {
    id: 'milestone-reached',
    title: 'Milestone Reached',
    description: 'Complete a goal or reach 100% progress on one.',
    category: 'goals',
    icon: 'award',
  },
];

export function computeHabitStreak(state: PlannerState, habitId: string): number {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return 0;
  let streak = 0;
  let cursor = toLocalDateKey();
  for (let i = 0; i < 365; i++) {
    const due = isHabitDueOnDate(habit.frequency, cursor, habit.customDays);
    const done = habitProgress(state, habit, cursor) >= habit.targetCount;
    if (done) {
      streak++;
    } else if (due) {
      // Allow today to still be open without breaking yesterday's streak
      if (i === 0) {
        cursor = addDays(cursor, -1);
        continue;
      }
      break;
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeGoalProgress(state: PlannerState, goal: Goal): number {
  if (goal.completed) return 100;
  if (goal.progressMode === 'reading') {
    return computeReadingGoalProgress(state, goal) ?? 0;
  }
  if (goal.progressMode === 'manual') return Math.max(0, Math.min(100, goal.manualProgress));
  if (goal.progressMode === 'milestones') {
    if (goal.milestones.length === 0) return goal.manualProgress;
    const done = goal.milestones.filter((m) => m.completed).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  if (goal.progressMode === 'tasks') {
    const linked = state.tasks.filter((t) => goal.linkedTaskIds.includes(t.id) && !t.archived);
    if (linked.length === 0) return 0;
    const done = linked.filter((t) => t.completed).length;
    return Math.round((done / linked.length) * 100);
  }
  if (goal.progressMode === 'habits') {
    if (goal.linkedHabitIds.length === 0) return 0;
    const last7 = Array.from({ length: 7 }, (_, i) => addDays(toLocalDateKey(), -i));
    let totalDue = 0;
    let totalDone = 0;
    for (const hId of goal.linkedHabitIds) {
      const h = state.habits.find((x) => x.id === hId);
      if (!h) continue;
      for (const dk of last7) {
        if (isHabitDueOnDate(h.frequency, dk, h.customDays)) {
          totalDue++;
          if (habitProgress(state, h, dk) >= h.targetCount) totalDone++;
        }
      }
    }
    return totalDue === 0 ? 0 : Math.round((totalDone / totalDue) * 100);
  }
  return 0;
}

/** Returns newly unlocked achievement IDs that weren't previously unlocked. */
export function evaluateNewAchievements(state: PlannerState): string[] {
  const already = state.achievementsUnlocked;
  const newly: string[] = [];
  const check = (id: string, condition: boolean) => {
    if (condition && !already[id]) newly.push(id);
  };

  const totalHabitChecks = [...new Set([...Object.keys(state.habitLogs), ...(state.workouts ?? []).map(w=>w.date)])].map(date=>habitProgressLogs(state,date)).reduce(
    (sum, day) => sum + Object.values(day).filter((v) => v > 0).length,
    0,
  );
  check('first-bloom', totalHabitChecks >= 1);

  const maxStreak = state.habits.reduce((best, h) => Math.max(best, computeHabitStreak(state, h.id)), 0);
  check('steady-week', maxStreak >= 5);

  const hitWaterGoal = Object.values(state.waterLogs).some((entries) => {
    const total = entries.reduce((s, e) => s + e.amountMl, 0);
    return total >= state.settings.waterGoalMl;
  });
  check('hydrated-day', hitWaterGoal);

  const hitSleepGoal = Object.values(state.sleepLogs).some(
    (s) => s.durationMinutes >= state.settings.sleepGoalHours * 60,
  );
  check('restful-night', hitSleepGoal);

  const focusSessions = state.focusSessions.filter((s) => s.mode === 'focus');
  const totalFocusMins = focusSessions.reduce((s, f) => s + f.durationMinutes, 0);
  check('deep-roots', focusSessions.length >= 1);
  check('focus-grove', totalFocusMins >= 120);

  check('first-chapter', state.books.some((b) => b.status === 'completed'));
  check('dear-diary', state.journalEntries.length >= 3);
  check('clear-path', state.tasks.filter((t) => t.completed).length >= 5);
  check(
    'milestone-reached',
    state.goals.some((g) => g.completed || computeGoalProgress(state, g) >= 100),
  );

  const workoutDays = new Set((state.workouts ?? []).filter(w => Number.isFinite(w.durationMinutes) && w.durationMinutes > 0).map(w => w.date));
  check('fitness-first-workout', workoutDays.size >= 1);
  check('fitness-five-days', workoutDays.size >= 5);
  check('fitness-ten-days', workoutDays.size >= 10);
  return newly;
}
