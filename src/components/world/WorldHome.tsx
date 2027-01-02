import React, { useMemo } from 'react';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import { habitProgressLogs } from '../../lib/fitnessHabits';
import { isHabitDueOnDate, formatReadableDate, toLocalDateKey } from '../../utils/dates';
import type { NavView } from '../../types/planner';
import { MyLittleWorld } from './MyLittleWorld';

export const WorldHome: React.FC<{ onNavigate: (view: NavView) => void }> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { state } = usePlanner();
  const today = toLocalDateKey(new Date());
  const dueHabits = state.habits.filter((habit) => !habit.archived && isHabitDueOnDate(habit.frequency, today, habit.customDays));
  const completed = useMemo(() => {
    const logs = habitProgressLogs(state, today);
    return dueHabits.filter((habit) => (logs[habit.id] ?? 0) >= habit.targetCount).length;
  }, [state, today]);
  const customName = state.settings.displayName?.trim();
  const metadata = user?.user_metadata as Record<string, unknown> | undefined;
  const metadataName = [metadata?.name, metadata?.full_name, metadata?.display_name]
    .find((value): value is string => typeof value === 'string' && value.trim().length > 0);
  const userName = customName || metadataName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || '';

  return (
    <MyLittleWorld
      userName={userName}
      dateLabel={formatReadableDate(today)}
      onNavigate={onNavigate}
      todayProgress={completed}
      todayGoal={dueHabits.length}
    />
  );
};
