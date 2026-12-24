import { habitProgressLogs } from '../../lib/fitnessHabits';
import { dailyHydration, dailyActivity, validWorkouts } from '../../lib/dailyWellness';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Coffee,
  Droplets,
  Dumbbell,
  Eye,
  EyeOff,
  Feather,
  Footprints,
  GraduationCap,
  Home,
  Laptop,
  Moon,
  Pill,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wallet,
  Wind,
} from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import { NavView, WidgetId } from '../../types/planner';
import {
  addDays,
  formatMinutesToClock,
  formatReadableDate,
  formatWater,
  getLastNDates,
  getTimeOfDay,
  getWeekDates,
  isHabitDueOnDate,
  occursOnDate,
  toLocalDateKey,
} from '../../utils/dates';
import { FocusTree } from '../illustrations/FocusTree';
import { LivingLandscape } from '../illustrations/LivingLandscape';
import { MovementRing } from '../illustrations/MovementRing';
import { SleepDial } from '../illustrations/SleepDial';
import { WaterGlass } from '../illustrations/WaterGlass';
import { BookCoverArt } from '../shared/BookCoverArt';
import { Modal } from '../shared/Modal';
import { BooklynnReadingWidget } from '../widgets/BooklynnReadingWidget';
import { BreatheWidget } from '../widgets/BreatheWidget';
import { CountdownWidget } from '../widgets/CountdownWidget';

interface TodayDashboardProps {
  onNavigate: (view: NavView, subTab?: string) => void;
}

function renderHabitIcon(icon: string, className = 'h-4 w-4') {
  switch (icon) {
    case 'droplets': return <Droplets className={className} />;
    case 'dumbbell': return <Dumbbell className={className} />;
    case 'moon': return <Moon className={className} />;
    case 'wind': return <Wind className={className} />;
    case 'book': return <BookOpen className={className} />;
    case 'laptop': return <Laptop className={className} />;
    case 'sun': return <Sun className={className} />;
    case 'apple': return <Apple className={className} />;
    case 'graduation': return <GraduationCap className={className} />;
    case 'home': return <Home className={className} />;
    case 'feather': return <Feather className={className} />;
    case 'footprints': return <Footprints className={className} />;
    case 'pill': return <Pill className={className} />;
    case 'coffee': return <Coffee className={className} />;
    default: return <Sparkles className={className} />;
  }
}

/** Soft pastel bento surface derived gently from habit color */
const PASTEL_BG: Record<string, string> = {
  '#4A89AA': '#E5F2F8',
  '#D96B43': '#FCEBE3',
  '#6E72B0': '#EAEBF7',
  '#5B9A76': '#E6F2EB',
  '#B88435': '#F8EFE0',
  '#A62435': '#F7E7E9',
  '#C87858': '#F9ECE6',
  '#BA6583': '#F7E8EE',
  '#4F8E6F': '#E4F1EA',
  '#7B67A8': '#EFEBF7',
  '#B8913A': '#F7F1E1',
  '#C25D6A': '#F8E8EA',
  '#4E7A61': '#E5EFE8',
  '#4E8FA8': '#E4F1F6',
};

function pastelBgFor(hex: string): string {
  return PASTEL_BG[hex] || `${hex}18`;
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const {
    state,
    toggleHabit,
    addWater,
    undoLastWater,
    addSteps,
    saveSleep,
    toggleTask,
    saveTask,
    updateDashboardLayout,
    updateLifeCategory,
    getTimerElapsedMs,
  } = usePlanner();

  const resolvedUserName = useMemo(() => {
    const custom = state.settings.displayName?.trim();
    if (custom) return custom;
    const meta = user?.user_metadata as Record<string, unknown> | undefined;
    const metaName = [meta?.name, meta?.full_name, meta?.display_name].find(
      (v): v is string => typeof v === 'string' && v.trim().length > 0,
    );
    if (metaName) return metaName.trim().split(/\s+/)[0];
    if (user?.email) {
      const local = user.email.split('@')[0]?.split(/[._+-]/)[0] || '';
      if (local) return local.charAt(0).toUpperCase() + local.slice(1);
    }
    return '';
  }, [state.settings.displayName, user]);

  const [now, setNow] = useState(new Date());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickTask, setQuickTask] = useState('');
  const [selectedBalanceId, setSelectedBalanceId] = useState<string | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), state.activeTimer?.isRunning ? 1000 : 30000);
    return () => window.clearInterval(id);
  }, [state.activeTimer?.isRunning]);

  const today = toLocalDateKey(now);
  const period = getTimeOfDay(now);

  const activeHabits = useMemo(() => state.habits.filter((h) => !h.archived), [state.habits]);
  const dueHabits = activeHabits.filter((h) => isHabitDueOnDate(h.frequency, today, h.customDays));
  const dayHabitLogs = habitProgressLogs(state, today);
  const habitsDone = dueHabits.filter((h) => (dayHabitLogs[h.id] ?? 0) >= h.targetCount).length;

  const waterTotal = dailyHydration(state.waterLogs[today] ?? []);
  const waterPct = Math.round((waterTotal / Math.max(1, state.settings.waterGoalMl)) * 100);

  const focusTodayMins = state.focusSessions
    .filter((s) => s.date === today && s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const fitnessWorkouts = state.workouts ?? [];
  const fitnessTodayPlan = (state.fitnessPlan ?? []).find(d => d.dayIndex === (new Date(today + 'T12:00:00').getDay() + 6) % 7);
  const fitnessWeekDates = useMemo(() => getWeekDates(today), [today]);
  const fitnessTodayMins = dailyActivity(fitnessWorkouts, today).minutes;
  const fitnessWeekCount = validWorkouts(fitnessWorkouts, fitnessWeekDates).length;
  const fitnessStepsToday = state.stepLogs?.[today] ?? 0;
  const fitnessGoals = state.fitnessSettings ?? {
    dailyActiveMinutesGoal: 45,
    dailyStepsGoal: 8000,
    weeklyWorkoutsGoal: 5,
    weightUnit: 'kg' as const,
    distanceUnit: 'km' as const,
  };

  const monthPrefix = today.slice(0, 7);
  const financeCurrency = state.financeSettings?.currency || 'INR';
  const financeMonthlyBudget = state.financeSettings?.monthlyBudget ?? 35000;
  const financeMonthTxs = (state.financeTransactions ?? []).filter((tx) =>
    tx.date.startsWith(monthPrefix),
  );
  const financeMonthSpent = financeMonthTxs
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const financeMonthIncome = financeMonthTxs
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const financeTotalSaved = (state.financeSavingsGoals ?? []).reduce(
    (sum, g) => sum + g.savedAmount,
    0,
  );
  const financeNetLeft = financeMonthIncome - financeMonthSpent;
  const financeBudgetPct =
    financeMonthlyBudget > 0 ? Math.min(100, (financeMonthSpent / financeMonthlyBudget) * 100) : 0;
  const formatFinanceMoney = (amount: number) => {
    try {
      const locale = financeCurrency === 'INR' ? 'en-IN' : undefined;
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: financeCurrency,
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${financeCurrency} ${amount.toFixed(0)}`;
    }
  };

  const todaySleep = state.sleepLogs[today];
  const todayTasks = state.tasks
    .filter((t) => !t.archived && t.dueDate === today)
    .sort((a, b) => a.order - b.order);

  const readingLayerEnabled =
    state.integrationState?.connections?.booklynn?.calendarLayerEnabled ?? false;

  const upcomingEvents = state.events
    .filter((e) => {
      if (e.source === 'integration' && !readingLayerEnabled) return false;
      return occursOnDate(e.date, today, e.recurring);
    })
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const readingBooks = state.books.filter((b) => b.status === 'reading');
  const finishedBooks = state.books.filter((b) => b.status === 'completed');

  const activeTimerProgress = state.activeTimer
    ? getTimerElapsedMs(state.activeTimer, now.getTime()) / Math.max(1, state.activeTimer.durationMs)
    : Math.min(1, focusTodayMins / Math.max(1, state.settings.focusDailyMinutes));

  // 30-week (210-day) botanical green consistency heatmap grid (7 rows × 30 cols)
  const heatmapWeeks = useMemo(() => {
    const days = getLastNDates(210, today);
    const cols: { dateKey: string; count: number }[][] = [];
    for (let c = 0; c < 30; c++) {
      const col: { dateKey: string; count: number }[] = [];
      for (let r = 0; r < 7; r++) {
        const dk = days[c * 7 + r] ?? addDays(today, -(209 - (c * 7 + r)));
        const count = Object.values(habitProgressLogs(state, dk)).filter((v) => v > 0).length;
        col.push({ dateKey: dk, count });
      }
      cols.push(col);
    }
    return cols;
  }, [state.habitLogs, state.habits, state.workouts, today]);

  // Life balance multi-segment radial donut ring calculation
  const balanceAvg = (
    state.lifeCategories.reduce((s, c) => s + c.satisfaction, 0) /
    Math.max(1, state.lifeCategories.length)
  ).toFixed(1);

  const ringSegments = useMemo(() => {
    const total = Math.max(
      1,
      state.lifeCategories.reduce((s, c) => s + c.satisfaction, 0),
    );
    const r = 46;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    return state.lifeCategories.map((c) => {
      const frac = c.satisfaction / total;
      const len = Math.max(2, frac * circ - 2.5);
      const seg = { ...c, dashArray: `${len} ${circ}`, dashOffset: -offset };
      offset += frac * circ;
      return seg;
    });
  }, [state.lifeCategories]);

  const isVisible = (id: WidgetId) =>
    state.dashboardLayout.find((w) => w.id === id)?.visible ?? true;

  const moveWidget = (id: WidgetId, dir: 'up' | 'down') => {
    const list = [...state.dashboardLayout];
    const idx = list.findIndex((w) => w.id === id);
    const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swap < 0 || swap >= list.length) return;
    [list[idx], list[swap]] = [list[swap], list[idx]];
    updateDashboardLayout(list);
  };

  const toggleWidget = (id: WidgetId) => {
    updateDashboardLayout(
      state.dashboardLayout.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    );
  };

  return (
    <div className="dl-village-dashboard space-y-5 anim-fade-up">
      {/* Scenic Hero Meadow Banner (Frames 00:01–00:03) */}
      <LivingLandscape
        period={period}
        seasonOverride={state.settings.seasonOverride}
        userName={resolvedUserName}
        habits={dueHabits}
        todayLogs={dayHabitLogs}
        habitsDone={habitsDone}
        habitsTotal={dueHabits.length}
        waterPct={waterPct}
        focusMinutesToday={focusTodayMins}
        dateLabel={formatReadableDate(today)}
        onNavigate={(v) => onNavigate(v)}
        onToggleHabit={(hid) => toggleHabit(hid, today)}
      />

      {/* Row 1: Habits (5-col pastel bento grid) + Drink water + Sleep circular dial (Frames 00:04–00:05) */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-1">
        {(isVisible('habits') || isVisible('garden')) && (
          <section className="sheet-card p-5 lg:col-span-7">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Habits</h2>
                <span className="text-xs text-[#6C565A] tabular-nums">
                  {habitsDone} of {dueHabits.length} done
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A62435] hover:underline"
              >
                All <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {dueHabits.slice(0, 15).map((h) => {
                const done = (dayHabitLogs[h.id] ?? 0) >= h.targetCount;
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!!h.fitnessRule || !!h.integrationRule?.enabled} onClick={() => toggleHabit(h.id, today)}
                    className="dl-village-habit bento-pastel-tile group relative flex min-h-[112px] flex-col justify-between rounded-[16px] border p-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                    style={{
                      backgroundColor: pastelBgFor(h.color),
                      ['--habit-accent' as string]: h.color,
                      borderColor: done ? `${h.color}55` : 'rgba(43,27,30,0.06)',
                    }}
                    aria-pressed={done}
                    aria-label={`${h.name}: ${done ? 'completed' : 'not done yet'}`}
                  >
                    <div className="flex w-full items-start justify-between">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75"
                        style={{ color: h.color }}
                      >
                        {renderHabitIcon(h.icon, 'h-6 w-6')}
                      </span>
                      <span
                        key={done ? 'checked' : 'unchecked'}
                        className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all ${done ? 'anim-pop-check' : ''}`}
                        style={{
                          borderColor: done ? h.color : 'rgba(43,27,30,0.2)',
                          backgroundColor: done ? h.color : 'rgba(255,255,255,0.65)',
                          color: '#FFFFFF',
                        }}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </div>
                    <div className="mt-2 min-w-0">
                      <p className="break-words text-xs font-semibold leading-tight text-[#2B1B1E]">
                        {h.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#6C565A] tabular-nums">
                        {done ? 'Done' : `${dayHabitLogs[h.id] ?? 0}/${h.targetCount} · ${h.category}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Drink water tall glass */}
        {isVisible('water') && (
          <section className="dl-village-water sheet-card flex flex-col items-center justify-between p-5 lg:col-span-2">
            <div className="w-full text-left">
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Drink water</h2>
              <p className="text-[11px] text-[#6C565A] tabular-nums">
                {formatWater(waterTotal, state.settings.waterUnit)} / {formatWater(state.settings.waterGoalMl, state.settings.waterUnit)}
              </p>
            </div>
            <div className="my-2">
              <WaterGlass
                currentMl={waterTotal}
                goalMl={state.settings.waterGoalMl}
                unit={state.settings.waterUnit}
                onQuickAdd={() => addWater(state.settings.servingSizeMl, today)}
                size="card"
              />
            </div>
            <div className="flex w-full items-center gap-1.5">
              <button
                type="button"
                onClick={() => addWater(state.settings.servingSizeMl, today)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#4A89AA] px-2 text-xs font-medium text-white transition-colors hover:bg-[#3B7290] tabular-nums"
              >
                <Plus className="h-3.5 w-3.5" />
                {formatWater(state.settings.servingSizeMl, state.settings.waterUnit)}
              </button>
              <button
                type="button"
                onClick={() => undoLastWater(today)}
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#E6DBDC] text-[#6C565A] hover:bg-[#F5EFEE]"
                aria-label="Undo last water serving"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* Sleep circular clock dial */}
        {isVisible('sleep') && (
          <section className="sheet-card flex flex-col items-center justify-between p-5 lg:col-span-3">
            <div className="flex w-full items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Sleep</h2>
              <button
                type="button"
                onClick={() => onNavigate('wellness')}
                className="text-[11px] font-medium text-[#A62435] hover:underline"
              >
                Details
              </button>
            </div>
            <SleepDial
              bedtimeMinutes={todaySleep?.bedtimeMinutes ?? 23 * 60}
              wakeMinutes={todaySleep?.wakeMinutes ?? 7 * 60}
              goalHours={state.settings.sleepGoalHours}
              size={188}
              compact
              onChange={(bed, wake) =>
                saveSleep({
                  date: today,
                  bedtimeMinutes: bed,
                  wakeMinutes: wake,
                  quality: todaySleep?.quality ?? 4,
                  notes: todaySleep?.notes ?? '',
                })
              }
            />
            <p className="text-[11px] text-[#6C565A] tabular-nums">
              {formatMinutesToClock(todaySleep?.bedtimeMinutes ?? 23 * 60)} – {formatMinutesToClock(todaySleep?.wakeMinutes ?? 7 * 60)}
            </p>
          </section>
        )}
      </div>

      {/* Fitness snapshot strip */}
      {isVisible('fitness') && (
        <section className="sheet-card flex flex-wrap items-center justify-between gap-5 px-5 py-4 anim-card-rise anim-stagger-2">
          <div className="flex items-center gap-4">
            <MovementRing
              activeMinutes={fitnessTodayMins}
              activeGoal={fitnessGoals.dailyActiveMinutesGoal}
              steps={fitnessStepsToday}
              stepsGoal={fitnessGoals.dailyStepsGoal}
              weeklyWorkouts={fitnessWeekCount}
              weeklyGoal={fitnessGoals.weeklyWorkoutsGoal}
              size={84}
              compact
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Fitness &amp; movement
              </h2>
              <p className="mt-0.5 text-xs text-[#6C565A] tabular-nums">
                {fitnessTodayMins} / {fitnessGoals.dailyActiveMinutesGoal} active min ·{' '}
                {fitnessStepsToday.toLocaleString()} / {fitnessGoals.dailyStepsGoal.toLocaleString()} steps ·{' '}
                {fitnessWeekCount} / {fitnessGoals.weeklyWorkoutsGoal} workouts this week
              </p>
              {fitnessTodayPlan && <p className="mt-1 text-xs text-[#6C565A]">Today's plan: {fitnessTodayPlan.focus}{fitnessTodayPlan.type !== 'rest' ? ' · ' + fitnessTodayPlan.targetMinutes + ' min planned' : ''}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addSteps(500, today)}
              className="bento-pastel-tile inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#D4E4DA] bg-[#EEF5F0] px-3 text-xs font-medium text-[#2E523D] transition-colors hover:bg-[#E1EFE6] tabular-nums whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              500 steps
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fitness')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap"
            >
              Open fitness
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Booklynn reading companion snapshot */}
      {isVisible('reading') && (
        <div className="anim-card-rise anim-stagger-2">
          <BooklynnReadingWidget
            onOpenConnectedApps={() => onNavigate('settings', 'connected_apps')}
            onOpenBookshelf={() => onNavigate('growth', 'bookshelf')}
          />
        </div>
      )}

      {/* Finance snapshot strip */}
      {isVisible('finance') && (
        <section className="sheet-card flex flex-wrap items-center justify-between gap-4 px-5 py-4 anim-card-rise anim-stagger-2">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7E7E9] text-[#A62435]">
              <Wallet className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                  Finance
                </h2>
                <span className="text-xs text-[#6C565A] tabular-nums">
                  {formatFinanceMoney(financeMonthIncome)} earned · {formatFinanceMoney(financeMonthSpent)} spent
                  {' · '}
                  {formatFinanceMoney(financeTotalSaved)} saved
                  {financeNetLeft < 0 ? ` · ${formatFinanceMoney(Math.abs(financeNetLeft))} over` : ''}
                </span>
              </div>
              {financeMonthlyBudget > 0 && (
                <div className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-[#F3E4E5]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${financeBudgetPct}%`,
                      backgroundColor: financeMonthSpent > financeMonthlyBudget ? '#C8323B' : '#A62435',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            Open finance
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Row 2: Top 3 today + Today's schedule (Frame 00:06) */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-2">
        {isVisible('tasks') && (
          <section className="sheet-card flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Top 3 today</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="text-xs font-medium text-[#A62435] hover:underline"
                >
                  All tasks
                </button>
              </div>
              <ol className="space-y-2.5">
                {todayTasks.slice(0, 3).map((t, idx) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                        t.completed
                          ? 'border-[#D5E6DC] bg-[#EEF6F1]'
                          : 'border-[#EFE5E4] bg-[#FBF9F7] hover:bg-[#F5EFEA]'
                      }`}
                    >
                      <span
                        key={t.completed ? 'done' : 'todo'}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors ${
                          t.completed ? 'anim-pop-check bg-[#4E7A61] text-white' : 'bg-white text-[#2B1B1E] border border-[#E2D5D6]'
                        }`}
                      >
                        {t.completed ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                      </span>
                      <span className={`flex-1 truncate text-sm font-medium ${t.completed ? 'text-[#5A7B67] line-through' : 'text-[#2B1B1E]'}`}>
                        {t.title}
                      </span>
                      {t.scheduledTime && (
                        <span className="text-[11px] text-[#8C767A] tabular-nums">{t.scheduledTime}</span>
                      )}
                    </button>
                  </li>
                ))}
                {todayTasks.length === 0 && (
                  <p className="py-4 text-xs text-[#6C565A]">Your day is calm and clear. Add up to three anchors.</p>
                )}
              </ol>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickTask.trim()) return;
                saveTask({
                  title: quickTask.trim(),
                  notes: '',
                  category: 'Personal',
                  priority: 'high',
                  dueDate: today,
                  recurring: 'none',
                  subtasks: [],
                  completed: false,
                });
                setQuickTask('');
              }}
              className="mt-3.5 flex gap-2"
            >
              <input
                type="text"
                value={quickTask}
                onChange={(e) => setQuickTask(e.target.value)}
                placeholder="Add a priority..."
                className="flex-1 rounded-xl border border-[#E8DCDD] bg-[#FBF9F7] px-3 py-2 text-xs text-[#2B1B1E] focus:border-[#A62435] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#A62435] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                Add
              </button>
            </form>
          </section>
        )}

        {isVisible('events') && (
          <section className="sheet-card p-5 lg:col-span-7">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Today&apos;s schedule</h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs font-medium text-[#A62435] hover:underline"
              >
                Open week
              </button>
            </div>
            <div className="rounded-2xl border border-[#D9E8F2] bg-[#EDF5FA] p-3.5">
              {upcomingEvents.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#4C6E85]">No events scheduled for today.</p>
              ) : (
                <div className="space-y-2">
                  {upcomingEvents.slice(0, 4).map((ev) => {
                    const nowMins = now.getHours() * 60 + now.getMinutes();
                    const isActiveNow = !ev.allDay && nowMins >= ev.startMinutes && nowMins < ev.endMinutes;
                    const isPast = !ev.allDay && nowMins >= ev.endMinutes;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onNavigate('planner')}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left shadow-[0_1px_3px_rgba(30,55,75,0.06)] transition-all hover:translate-x-0.5 ${
                          isActiveNow
                            ? 'bg-white ring-2 ring-[#4A89AA]/40'
                            : isPast
                              ? 'bg-white/60 opacity-75'
                              : 'bg-white/90'
                        }`}
                      >
                        <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: ev.color }} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-[#203342]">{ev.title}</p>
                            {isActiveNow && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F2F8] px-2 py-0.5 text-[10px] font-semibold text-[#2E6B8A]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#4A89AA] animate-pulse" />
                                Now
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#557085]">{ev.category}</p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-[#3F5D73] tabular-nums">
                          {ev.allDay
                            ? 'All day'
                            : `${formatMinutesToClock(ev.startMinutes)} – ${formatMinutesToClock(ev.endMinutes)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Row 3: Full-width Walnut Wooden Library Shelf (Frames 00:06–00:07) */}
      {isVisible('bookshelf') && (
        <section className="anim-card-rise anim-stagger-3 overflow-hidden rounded-[22px] border border-[#3E2417] bg-gradient-to-b from-[#4B2C1D] via-[#3A2116] to-[#2B170F] text-[#F9EFEA] shadow-sm">
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#FFF7EE]">Library</h2>
              <p className="text-xs text-[#D7BEA8] tabular-nums">
                {readingBooks.length} reading now · {finishedBooks.length} finished
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('growth', 'bookshelf')}
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-medium text-[#FCE9D5] hover:bg-white/20"
            >
              Open shelf <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Reading now upright covers */}
          <div className="flex items-end gap-4 overflow-x-auto px-6 pb-0 pt-2">
            {readingBooks.slice(0, 4).map((book, idx) => (
              <button
                key={book.id}
                type="button"
                onClick={() => onNavigate('growth', 'bookshelf')}
                className="group h-40 w-28 shrink-0 overflow-hidden rounded-t-[6px] rounded-r-[4px] border border-white/15 shadow-[4px_6px_14px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:-translate-y-2 sm:h-44 sm:w-32"
                title={`${book.title} by ${book.author}`}
              >
                <BookCoverArt book={book} index={idx} size="sm" />
              </button>
            ))}

            {/* Accent finished spines next to reading covers on the shelf */}
            <div className="ml-auto hidden items-end gap-1.5 md:flex">
              {finishedBooks.slice(0, 8).map((book, i) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onNavigate('growth', 'bookshelf')}
                  className="flex shrink-0 flex-col items-center justify-between overflow-hidden rounded-t-[4px] border border-black/25 px-1 py-2 text-white shadow-[2px_4px_10px_rgba(0,0,0,0.35)] transition-transform duration-200 hover:-translate-y-1.5"
                  style={{
                    backgroundColor: book.spineColor,
                    height: `${118 + ((i * 19) % 34)}px`,
                    width: `${28 + ((i * 7) % 10)}px`,
                  }}
                  title={`${book.title} by ${book.author}`}
                >
                  <span className="h-0.5 w-3 rounded-full bg-white/40" />
                  <span
                    className="line-clamp-1 text-[9px] font-medium tracking-wide opacity-90"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    {book.title}
                  </span>
                  <span className="h-1 w-3 rounded-full bg-[#F9DC8F]/60" />
                </button>
              ))}
            </div>
          </div>
          {/* Walnut wooden plank lip */}
          <div className="h-3.5 w-full border-t border-[#8B5E42] bg-gradient-to-b from-[#6B422B] to-[#4A2B1B]" />
          <div className="h-2.5 w-full bg-[#24130C]" />
        </section>
      )}

      {/* Row 4: Forest (cherry blossom) + Breathe (mint) + Life balance (radial ring) (Frames 00:07–00:08) */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-4">
        {isVisible('focus') && (
          <section className="sheet-card flex flex-col items-center justify-between p-5 lg:col-span-4">
            <div className="flex w-full items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Forest</h2>
                <p className="text-[11px] text-[#6C565A] tabular-nums">
                  {state.activeTimer
                    ? (() => {
                        const rem = Math.max(0, state.activeTimer.durationMs - getTimerElapsedMs(state.activeTimer, now.getTime()));
                        const s = Math.ceil(rem / 1000);
                        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} remaining`;
                      })()
                    : `${focusTodayMins} min focused today`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('focus')}
                className="text-xs font-medium text-[#A62435] hover:underline"
              >
                Open
              </button>
            </div>
            <FocusTree progress={Math.max(0.75, activeTimerProgress)} isRunning={!!state.activeTimer?.isRunning} size="sm" />
            <button
              type="button"
              onClick={() => onNavigate('focus')}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E7D8D9] bg-[#FBF8F7] text-xs font-medium text-[#2B1B1E] hover:border-[#A62435] hover:text-[#A62435]"
            >
              <Play className="h-3.5 w-3.5" />
              {state.activeTimer ? 'Return to running session' : 'Start focus session'}
            </button>
          </section>
        )}

        <div className="lg:col-span-4">
          <BreatheWidget />
        </div>

        {isVisible('balance') && (() => {
          const activePillar = state.lifeCategories.find((c) => c.id === selectedBalanceId) ?? null;
          return (
            <section className="sheet-card flex flex-col justify-between p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Life balance</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('growth', 'balance')}
                  className="text-xs font-medium text-[#A62435] hover:underline"
                >
                  Open wheel
                </button>
              </div>

              <div className="my-2 flex items-center justify-center gap-4">
                <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0" role="img" aria-label={`Average life balance ${balanceAvg} out of 10`}>
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#F4ECEB" strokeWidth="14" />
                  <g transform="rotate(-90 60 60)">
                    {ringSegments.map((seg) => {
                      const isSel = selectedBalanceId === seg.id;
                      return (
                        <circle
                          key={seg.id}
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={isSel ? 17 : 14}
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          strokeLinecap="butt"
                          opacity={selectedBalanceId && !isSel ? 0.42 : 1}
                          className="cursor-pointer transition-all duration-200"
                          onClick={() => setSelectedBalanceId(isSel ? null : seg.id)}
                          onPointerEnter={() => setSelectedBalanceId(seg.id)}
                        />
                      );
                    })}
                  </g>
                  <text x="60" y="57" textAnchor="middle" className="font-display font-semibold tabular-nums" fontSize="22" fill="#2B1B1E">
                    {activePillar ? activePillar.satisfaction : balanceAvg}
                  </text>
                  <text x="60" y="72" textAnchor="middle" fontSize="9.5" fill="#8C767A">
                    {activePillar ? activePillar.name.slice(0, 10) : 'of 10'}
                  </text>
                </svg>

                <ul className="space-y-0.5 text-[11px] min-w-0 flex-1">
                  {state.lifeCategories.slice(0, 6).map((c) => {
                    const isSel = selectedBalanceId === c.id;
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedBalanceId(isSel ? null : c.id)}
                          className={`flex w-full items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-left transition-colors ${
                            isSel ? 'bg-[#F6EEED] font-medium' : 'hover:bg-[#FAF5F4]'
                          }`}
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                          <span className="truncate text-[#5A4548]">{c.name}</span>
                          <span className="ml-auto font-semibold text-[#2B1B1E] tabular-nums">{c.satisfaction}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {activePillar ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF5F4] px-3 py-2 text-[11px]">
                  <span className="truncate text-[#5A4548]">{activePillar.goal || activePillar.name}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateLifeCategory({
                          ...activePillar,
                          satisfaction: Math.max(1, activePillar.satisfaction - 1),
                        })
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3D5D7] bg-white font-semibold text-[#2B1B1E] hover:bg-[#F3EAEB]"
                      aria-label={`Decrease ${activePillar.name} score`}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateLifeCategory({
                          ...activePillar,
                          satisfaction: Math.min(10, activePillar.satisfaction + 1),
                        })
                      }
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-[#E3D5D7] bg-white font-semibold text-[#2B1B1E] hover:bg-[#F3EAEB]"
                      aria-label={`Increase ${activePillar.name} score`}
                    >
                      +
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#6C565A]">
                  Tap any slice to adjust score · {Object.keys(state.achievementsUnlocked).length} milestones unlocked
                </p>
              )}
            </section>
          );
        })()}
      </div>

      {/* Row 5: Consistency, last 30 weeks green heatmap + New Year split-flap countdown (Frame 00:08) */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-5">
        {isVisible('consistency') && (
          <section className="sheet-card flex flex-col justify-between p-5 lg:col-span-9">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Consistency, last 30 weeks</h2>
                <p className="text-xs text-[#6C565A]">Daily habit completions shaded softly in meadow green.</p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-[#6C565A]">
                <span>Less</span>
                {['#F0ECE8', '#CDE5D3', '#8CC59E', '#4F9D69', '#2E7044'].map((hex) => (
                  <span key={hex} className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: hex }} />
                ))}
                <span>More</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="inline-grid grid-flow-col gap-[4px]" style={{ gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}>
                {heatmapWeeks.flatMap((col) =>
                  col.map(({ dateKey, count }) => {
                    const bg =
                      count === 0
                        ? '#F0ECE8'
                        : count <= 3
                          ? '#CDE5D3'
                          : count <= 6
                            ? '#8CC59E'
                            : count <= 9
                              ? '#4F9D69'
                              : '#2E7044';
                    const isSel = selectedDayKey === dateKey;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => setSelectedDayKey(isSel ? null : dateKey)}
                        onPointerEnter={() => setSelectedDayKey(dateKey)}
                        className={`h-3.5 w-3.5 rounded-[3.5px] transition-all duration-150 hover:scale-125 sm:h-4 sm:w-4 ${
                          isSel ? 'ring-2 ring-[#2E7044] scale-125' : ''
                        }`}
                        style={{ backgroundColor: bg }}
                        title={`${dateKey}: ${count} habits`}
                        aria-label={`${dateKey}: ${count} habits completed`}
                      />
                    );
                  }),
                )}
              </div>
            </div>

            <p className="mt-2.5 text-[11px] text-[#6C565A] tabular-nums">
              {selectedDayKey
                ? (() => {
                    const logs = habitProgressLogs(state, selectedDayKey);
                    const doneNames = activeHabits
                      .filter((h) => (logs[h.id] ?? 0) > 0)
                      .map((h) => h.name);
                    return `${formatReadableDate(selectedDayKey)} · ${doneNames.length} of ${activeHabits.length} done${
                      doneNames.length ? ` (${doneNames.slice(0, 4).join(', ')}${doneNames.length > 4 ? ` +${doneNames.length - 4}` : ''})` : ''
                    }`;
                  })()
                : 'Hover or tap any square to inspect that day’s completed habits.'}
            </p>
          </section>
        )}

        <div className="lg:col-span-3">
          <CountdownWidget />
        </div>
      </div>

      {/* Quiet Customize Layout Footer Button */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8DDDE] bg-white px-3.5 py-2 text-xs font-medium text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#A62435]" />
          Customize dashboard
        </button>
      </div>

      {/* Customize Widgets Modal */}
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize dashboard widgets">
        <p className="mb-3 text-xs text-[#6C565A]">Show, hide, or reorder widgets. Your layout saves automatically.</p>
        <ul className="divide-y divide-[#F0E6E7]">
          {state.dashboardLayout.map((w, idx) => (
            <li key={w.id} className="flex items-center justify-between gap-2 py-2.5">
              <span className={`text-sm font-medium ${w.visible ? 'text-[#2B1B1E]' : 'text-[#968184]'}`}>
                {w.label}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveWidget(w.id, 'up')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE] disabled:opacity-30"
                  aria-label={`Move ${w.label} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === state.dashboardLayout.length - 1}
                  onClick={() => moveWidget(w.id, 'down')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE] disabled:opacity-30"
                  aria-label={`Move ${w.label} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleWidget(w.id)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    w.visible ? 'text-[#A62435] hover:bg-[#FDF4F5]' : 'text-[#968184] hover:bg-[#F5EFEE]'
                  }`}
                  aria-label={w.visible ? `Hide ${w.label}` : `Show ${w.label}`}
                >
                  {w.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
};
