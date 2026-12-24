import { dailyActivity } from '../../../lib/dailyWellness';
import { habitProgressLogs } from '../../../lib/fitnessHabits';
import React, { useMemo } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Droplets, Feather, Flame, Flower2, Moon, Trees } from 'lucide-react';
import { usePlanner } from '../../../store/PlannerContext';
import { ACHIEVEMENTS, computeHabitStreak } from '../../../utils/achievements';
import { formatShortDate, getLastNDates, toLocalDateKey } from '../../../utils/dates';

const ICON_MAP: Record<string, React.ReactNode> = {
  flower: <Flower2 className="h-5 w-5" />,
  flame: <Flame className="h-5 w-5" />,
  droplet: <Droplets className="h-5 w-5" />,
  moon: <Moon className="h-5 w-5" />,
  tree: <Trees className="h-5 w-5" />,
  clock: <Clock className="h-5 w-5" />,
  book: <BookOpen className="h-5 w-5" />,
  feather: <Feather className="h-5 w-5" />,
  check: <CheckCircle2 className="h-5 w-5" />,
  award: <Award className="h-5 w-5" />,
};

export const AchievementsPanel: React.FC = () => {
  const { state } = usePlanner();
  const today = toLocalDateKey();
  const last28 = useMemo(() => getLastNDates(28, today), [today]);

  const heatmap = useMemo(() => {
    return last28.map((dk) => {
      const hCount = Object.values(habitProgressLogs(state, dk)).filter((v) => v > 0).length;
      const tCount = state.tasks.filter((t) => t.completedAt?.startsWith(dk)).length;
      const fCount = state.focusSessions.filter((f) => f.date === dk && f.mode === 'focus').length;
      const jCount = state.journalEntries.filter((j) => j.date === dk).length;
      const movement = dailyActivity(state.workouts ?? [], dk).count > 0 ? 1 : 0;
      return { dk, score: hCount + tCount + fCount + jCount + movement };
    });
  }, [last28, state.habits, state.habitLogs, state.tasks, state.focusSessions, state.journalEntries, state.workouts]);

  const unlockedCount = Object.keys(state.achievementsUnlocked).length;
  const bestStreak = state.habits.reduce((best, h) => Math.max(best, computeHabitStreak(state, h.id)), 0);
  const totalFocusMins = state.focusSessions
    .filter((s) => s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="dl-growth-stat sheet-card p-5">
          <p className="text-xs text-[#6C565A]">Longest current habit streak</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#2B1B1E] tabular-nums">{bestStreak} days</p>
        </div>
        <div className="dl-growth-stat sheet-card p-5">
          <p className="text-xs text-[#6C565A]">Total focus time</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#2B1B1E] tabular-nums">{totalFocusMins} min</p>
        </div>
        <div className="dl-growth-stat sheet-card p-5">
          <p className="text-xs text-[#6C565A]">Badges unlocked</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#A62435] tabular-nums">
            {unlockedCount} / {ACHIEVEMENTS.length}
          </p>
        </div>
      </div>

      {/* 28-day consistency map */}
      <div className="dl-growth-stat sheet-card p-5">
        <h3 className="font-display text-base font-semibold text-[#2B1B1E]">28-day gentle consistency</h3>
        <p className="mt-0.5 text-xs text-[#6C565A]">Every small habit, task, reflection, focus session, and day of logged movement leaves a mark.</p>
        <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-14">
          {heatmap.map(({ dk, score }) => {
            const bg =
              score === 0
                ? '#F5EFEE'
                : score <= 2
                  ? '#F2D5D9'
                  : score <= 4
                    ? '#D98F9A'
                    : '#A62435';
            return (
              <div
                key={dk}
                title={`${formatShortDate(dk)}: ${score} recorded actions`}
                className="dl-growth-day flex aspect-square flex-col items-center justify-center rounded-lg border border-[#E8DDDE]/60 text-[10px] font-medium tabular-nums"
                style={{
                  backgroundColor: bg,
                  color: score >= 3 ? '#FFFFFF' : '#6C565A',
                }}
              >
                {Number(dk.slice(8))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Badges collection */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((badge) => {
          const unlockedAt = state.achievementsUnlocked[badge.id];
          return (
            <div
              key={badge.id}
              className={`dl-growth-badge sheet-card flex items-start gap-3.5 p-4 transition-opacity ${
                unlockedAt ? '' : 'opacity-60'
              }`}
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                  unlockedAt
                    ? 'bg-[#FDF4F5] text-[#A62435]'
                    : 'bg-[#F5EFEE] text-[#968184]'
                }`}
              >
                {ICON_MAP[badge.icon] ?? <Award className="h-5 w-5" />}
              </div>
              <div>
                <h4 className="font-display text-sm font-semibold text-[#2B1B1E]">{badge.title}</h4>
                <p className="mt-0.5 text-xs text-[#6C565A]">{badge.description}</p>
                <p className="mt-1.5 text-[11px] font-medium text-[#8C767A]">
                  {unlockedAt ? `Unlocked ${formatShortDate(unlockedAt.slice(0, 10))}` : 'In progress'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
