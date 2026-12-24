import { fitnessHabitProgress } from '../../lib/fitnessHabits';
import React, { useMemo, useState } from 'react';
import { Archive, Check, ChevronLeft, ChevronRight, Edit2, Flame, Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../../store/PlannerContext';
import { Habit, HabitFrequency } from '../../types/planner';
import type { ReadingHabitConditionType } from '../../lib/integrations/types';
import { computeHabitStreak } from '../../utils/achievements';
import {
  addDays,
  formatShortDate,
  formatWeekdayShort,
  getLastNDates,
  isHabitDueOnDate,
  toLocalDateKey,
} from '../../utils/dates';
import { HabitGarden } from '../illustrations/HabitGarden';
import { Modal } from '../shared/Modal';

const HABIT_COLORS = ['#A62435', '#4E7A61', '#C27B48', '#4A89AA', '#6E5A7E', '#B83A4B', '#8B5A3C'];
const CATEGORIES = ['Body', 'Mind', 'Calm', 'Soul', 'Home', 'Focus', 'Relationships'];

export const HabitsView: React.FC = () => {
  const { state, toggleHabit, incrementHabit, saveHabit, deleteHabit, archiveHabit } = usePlanner();
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey());
  const [tab, setTab] = useState<'today' | 'week' | 'month' | 'archived'>('today');
  const [editing, setEditing] = useState<Partial<Habit> | null>(null);
  const [formError, setFormError] = useState('');

  const activeHabits = useMemo(() => state.habits.filter((h) => !h.archived), [state.habits]);
  const archivedHabits = useMemo(() => state.habits.filter((h) => h.archived), [state.habits]);

  const weekDates = useMemo(() => getLastNDates(7, selectedDate), [selectedDate]);
  const monthDates = useMemo(() => getLastNDates(28, toLocalDateKey()), []);

  const progress = (h: Habit, date: string) => fitnessHabitProgress(h, state.workouts ?? [], date) ?? (state.habitLogs[date]?.[h.id] ?? 0);
  const dayLogs = Object.fromEntries(activeHabits.map(h => [h.id, progress(h, selectedDate)]));
  const dueToday = activeHabits.filter((h) => isHabitDueOnDate(h.frequency, selectedDate, h.customDays));
  const completedToday = dueToday.filter((h) => (dayLogs[h.id] ?? 0) >= h.targetCount).length;

  const openNew = () => {
    setFormError('');
    setEditing({
      name: '',
      category: 'Body',
      icon: 'sparkles',
      color: '#A62435',
      frequency: 'daily',
      targetCount: 1,
      reminderTime: '',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) {
      setFormError('Please enter a habit name.');
      return;
    }
    saveHabit({
      id: editing.id,
      name: editing.name.trim(),
      category: editing.category || 'Body',
      icon: editing.icon || 'sparkles',
      color: editing.color || '#A62435',
      frequency: (editing.frequency as HabitFrequency) || 'daily',
      customDays: editing.customDays,
      targetCount: Math.max(1, Number(editing.targetCount) || 1),
      reminderTime: editing.reminderTime || undefined,
      archived: editing.archived,
      integrationRule: editing.fitnessRule ? undefined : editing.integrationRule,
      fitnessRule: editing.integrationRule?.enabled ? undefined : editing.fitnessRule,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-6 anim-fade-up">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">Habit Garden</h1>
          <p className="mt-0.5 text-sm text-[#6C565A] tabular-nums">
            {completedToday} of {dueToday.length} due habits blooming on {formatShortDate(selectedDate)}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          New habit
        </button>
      </div>

      {/* Live Interactive Garden */}
      <HabitGarden
        habits={activeHabits}
        todayLogs={dayLogs}
        onToggle={(id) => { if (!activeHabits.find(h=>h.id===id)?.fitnessRule) toggleHabit(id, selectedDate); }}
      />

      {/* Controls: Date Navigation + Segmented View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          {(['today', 'week', 'month', 'archived'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTab(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === mode ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {mode === 'today' ? 'Daily' : mode === 'week' ? 'Weekly' : mode === 'month' ? 'Monthly' : `Archived (${archivedHabits.length})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DDDE] bg-white text-[#6C565A] hover:bg-[#F5EFEE]"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(toLocalDateKey())}
            className="h-9 rounded-lg border border-[#E8DDDE] bg-white px-3 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE] tabular-nums"
          >
            {selectedDate === toLocalDateKey() ? 'Today' : formatShortDate(selectedDate)}
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DDDE] bg-white text-[#6C565A] hover:bg-[#F5EFEE]"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Daily Checklist */}
      {tab === 'today' && (
        <div className="sheet-card divide-y divide-[#F0E6E7]">
          {activeHabits.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#6C565A]">No habits yet. Start with one small daily ritual.</p>
              <button
                type="button"
                onClick={openNew}
                className="mt-3 rounded-lg bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                Create first habit
              </button>
            </div>
          ) : (
            activeHabits.map((habit) => {
              const count = dayLogs[habit.id] ?? 0;
              const done = count >= habit.targetCount;
              const streak = computeHabitStreak(state, habit.id);
              const due = isHabitDueOnDate(habit.frequency, selectedDate, habit.customDays);

              return (
                <div
                  key={habit.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${
                    !due ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <button
                      type="button"
                      disabled={!!habit.fitnessRule} onClick={() => toggleHabit(habit.id, selectedDate)}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                        done ? 'scale-105 text-white' : 'bg-white text-transparent hover:bg-[#FBF8F7]'
                      }`}
                      style={{
                        borderColor: habit.color,
                        backgroundColor: done ? habit.color : undefined,
                      }}
                      aria-label={`Toggle ${habit.name}`}
                      aria-pressed={done}
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          done ? 'text-[#6C565A] line-through' : 'text-[#2B1B1E]'
                        }`}
                      >
                        {habit.name}
                      </p>
                      <p className="text-xs text-[#6C565A]">
                        {habit.category}
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">{habit.frequency}</span>
                        {habit.reminderTime && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{habit.reminderTime}</span>
                          </>
                        )}
                        {done && state.habitCompletionSources?.[selectedDate]?.[habit.id]?.source === 'integration' && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#4A89AA] font-medium">via Booklynn</span>
                          </>
                        )}
                        {habit.integrationRule?.enabled && !done && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="opacity-75 tabular-nums">
                              Auto: {habit.integrationRule.threshold} {habit.integrationRule.condition.replace('_', ' ')}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {habit.targetCount > 1 && (
                      <div className="flex items-center gap-1 rounded-lg border border-[#E8DDDE] px-1.5 py-1 text-xs tabular-nums">
                        <button
                          type="button"
                          disabled={!!habit.fitnessRule} onClick={() => incrementHabit(habit.id, -1, selectedDate)}
                          className="h-6 w-6 rounded hover:bg-[#F5EFEE]"
                          aria-label="Decrease count"
                        >
                          −
                        </button>
                        <span className="px-1 font-medium text-[#2B1B1E]">
                          {count}/{habit.targetCount}
                        </span>
                        <button
                          type="button"
                          disabled={!!habit.fitnessRule} onClick={() => incrementHabit(habit.id, 1, selectedDate)}
                          className="h-6 w-6 rounded hover:bg-[#F5EFEE]"
                          aria-label="Increase count"
                        >
                          +
                        </button>
                      </div>
                    )}

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6C565A] tabular-nums">
                      <Flame className={`h-3.5 w-3.5 ${streak > 0 ? 'text-[#C27B48]' : 'text-[#CBBBC0]'}`} />
                      {streak}d
                    </span>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setEditing(habit)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                        aria-label={`Edit ${habit.name}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveHabit(habit.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                        aria-label={`Archive ${habit.name}`}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                        aria-label={`Delete ${habit.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Weekly Matrix */}
      {tab === 'week' && (
        <div className="sheet-card overflow-x-auto p-4 sm:p-5">
          <table className="w-full min-w-[540px] text-left">
            <thead>
              <tr className="border-b border-[#EFE6E7] text-xs font-medium text-[#6C565A]">
                <th className="pb-3 pr-4">Habit</th>
                {weekDates.map((dk) => (
                  <th key={dk} className="pb-3 text-center tabular-nums">
                    <div>{formatWeekdayShort(dk)}</div>
                    <div className={dk === toLocalDateKey() ? 'font-semibold text-[#A62435]' : 'font-normal'}>
                      {Number(dk.slice(8))}
                    </div>
                  </th>
                ))}
                <th className="pb-3 pl-3 text-right">Streak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4ECEC]">
              {activeHabits.map((h) => {
                const streak = computeHabitStreak(state, h.id);
                return (
                  <tr key={h.id}>
                    <td className="py-3 pr-4 text-sm font-medium text-[#2B1B1E]">{h.name}</td>
                    {weekDates.map((dk) => {
                      const done = progress(h, dk) >= h.targetCount;
                      return (
                        <td key={dk} className="py-3 text-center">
                          <button
                            type="button"
                            disabled={!!h.fitnessRule} onClick={() => toggleHabit(h.id, dk)}
                            className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border transition-all"
                            style={{
                              borderColor: done ? h.color : '#E3D5D7',
                              backgroundColor: done ? h.color : '#FBF8F7',
                              color: done ? '#FFFFFF' : 'transparent',
                            }}
                            aria-label={`${h.name} on ${dk}: ${done ? 'done' : 'not done'}`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 pl-3 text-right text-xs font-medium text-[#6C565A] tabular-nums">
                      {streak} days
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Monthly Overview */}
      {tab === 'month' && (
        <div className="sheet-card space-y-5 p-4 sm:p-5">
          {activeHabits.map((h) => {
            const doneCount = monthDates.filter((dk) => progress(h, dk) >= h.targetCount).length;
            const pct = Math.round((doneCount / monthDates.length) * 100);
            return (
              <div key={h.id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#2B1B1E]">{h.name}</span>
                  <span className="text-xs text-[#6C565A] tabular-nums">
                    {doneCount}/28 days · {pct}%
                  </span>
                </div>
                <div className="grid grid-cols-14 gap-1 sm:grid-cols-28">
                  {monthDates.map((dk) => {
                    const done = progress(h, dk) >= h.targetCount;
                    return (
                      <button
                        key={dk}
                        type="button"
                        disabled={!!h.fitnessRule} onClick={() => toggleHabit(h.id, dk)}
                        title={`${formatShortDate(dk)}${done ? ' — Completed' : ''}`}
                        className="aspect-square w-full rounded-[4px] border transition-colors"
                        style={{
                          backgroundColor: done ? h.color : '#F5EFEE',
                          borderColor: done ? h.color : '#E8DDDE',
                        }}
                        aria-label={`${h.name} on ${dk}`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Archived */}
      {tab === 'archived' && (
        <div className="sheet-card divide-y divide-[#F0E6E7]">
          {archivedHabits.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6C565A]">No archived habits.</p>
          ) : (
            archivedHabits.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-sm font-medium text-[#2B1B1E]">{h.name}</p>
                  <p className="text-xs text-[#6C565A]">{h.category} · {h.frequency}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => archiveHabit(h.id)}
                    className="rounded-lg border border-[#E8DDDE] px-3 py-1.5 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHabit(h.id)}
                    className="rounded-lg border border-[#E8C6CA] px-3 py-1.5 text-xs font-medium text-[#A62435] hover:bg-[#FDF4F5]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add / Edit Habit Modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit habit' : 'New habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C565A]">Habit name</label>
            <input
              type="text"
              value={editing?.name ?? ''}
              onChange={(e) => setEditing((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Evening tea, 20-minute walk"
              className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm text-[#2B1B1E] focus:border-[#A62435] focus:outline-none"
              autoFocus
            />
            {formError && <p className="mt-1 text-xs text-[#A62435]">{formError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C565A]">Category</label>
              <select
                value={editing?.category ?? 'Body'}
                onChange={(e) => setEditing((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2.5 text-sm text-[#2B1B1E]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C565A]">Frequency</label>
              <select
                value={editing?.frequency ?? 'daily'}
                onChange={(e) => setEditing((prev) => ({ ...prev, frequency: e.target.value as HabitFrequency }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2.5 text-sm text-[#2B1B1E]"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekends">Weekends</option>
                <option value="custom">Custom days</option>
              </select>
            </div>
          </div>

          {editing?.frequency === 'custom' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#6C565A]">Active days</label>
              <div className="flex flex-wrap gap-1.5">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, idx) => {
                  const selected = (editing.customDays ?? []).includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        const cur = editing.customDays ?? [];
                        const next = selected ? cur.filter((d) => d !== idx) : [...cur, idx];
                        setEditing((prev) => ({ ...prev, customDays: next }));
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                        selected
                          ? 'border-[#A62435] bg-[#A62435] text-white'
                          : 'border-[#E3D5D7] bg-white text-[#6C565A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C565A]">Daily target</label>
              <input
                type="number"
                min={1}
                max={editing?.fitnessRule?.metric === 'minutes' ? 1440 : 20}
                value={editing?.targetCount ?? 1}
                onChange={(e) => setEditing((prev) => ({ ...prev, targetCount: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm text-[#2B1B1E] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C565A]">Reminder time (optional)</label>
              <input
                type="time"
                value={editing?.reminderTime ?? ''}
                onChange={(e) => setEditing((prev) => ({ ...prev, reminderTime: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm text-[#2B1B1E]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6C565A]">Bloom color</label>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setEditing((prev) => ({ ...prev, color: hex }))}
                  className={`h-8 w-8 rounded-full border-2 transition-transform ${
                    editing?.color === hex ? 'scale-110 border-[#2B1B1E]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border p-3">
            <label className="block text-xs font-medium">Fitness automatic progress</label>
            <select className="w-full rounded-lg border p-2 text-sm" value={editing?.fitnessRule?.metric ?? ''} onChange={e=>{const metric=e.target.value;setEditing(prev=>({...prev,fitnessRule:metric==='minutes'||metric==='sessions'?{metric,activity:prev?.fitnessRule?.activity}:undefined,integrationRule:metric?undefined:prev?.integrationRule}));}}>
              <option value="">Manual / Booklynn</option><option value="sessions">Workout sessions</option><option value="minutes">Active minutes</option>
            </select>
            {editing?.fitnessRule && <><select className="w-full rounded-lg border p-2 text-sm" value={editing.fitnessRule.activity ?? ''} onChange={e=>setEditing(prev=>({...prev,fitnessRule:{...prev!.fitnessRule!,activity:(e.target.value || undefined) as NonNullable<Habit['fitnessRule']>['activity']}}))}><option value="">All activities</option>{['strength','run','walk','yoga','cycling','hiit','stretch','swim'].map(t=><option key={t} value={t}>{t}</option>)}</select><p className="text-xs">Progress comes from recorded workouts. Set the daily target above in sessions or minutes.</p></>}
          </div>
          {/* Optional Booklynn automatic completion rule */}
          <div className="space-y-2.5 rounded-xl border border-[#EFE5E4] bg-[#FBF8F7] p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[#2B1B1E]">
              <span>Auto-complete from Booklynn</span>
              <input
                type="checkbox"
                disabled={!!editing?.fitnessRule} checked={editing?.integrationRule?.enabled === true}
                onChange={(e) =>
                  setEditing((prev) => ({
                    ...prev,
                    integrationRule: {
                      providerId: 'booklynn',
                      enabled: e.target.checked,
                      condition: prev?.integrationRule?.condition ?? 'minutes',
                      threshold: prev?.integrationRule?.threshold ?? 20,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#A62435]"
              />
            </label>
            {editing?.integrationRule?.enabled && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="mb-1 block text-[11px] text-[#6C565A]">Metric</label>
                  <select
                    value={editing.integrationRule.condition}
                    onChange={(e) =>
                      setEditing((prev) => ({
                        ...prev,
                        integrationRule: {
                          ...prev!.integrationRule!,
                          condition: e.target.value as ReadingHabitConditionType,
                        },
                      }))
                    }
                    className="w-full rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="minutes">Reading minutes</option>
                    <option value="pages">Pages read</option>
                    <option value="sessions">Sessions completed</option>
                    <option value="audiobook_minutes">Audiobook minutes</option>
                    <option value="chapters">Chapters completed</option>
                    <option value="books">Books finished</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6C565A]">Daily threshold</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={editing.integrationRule.threshold}
                    onChange={(e) =>
                      setEditing((prev) => ({
                        ...prev,
                        integrationRule: {
                          ...prev!.integrationRule!,
                          threshold: Math.max(1, Number(e.target.value) || 1),
                        },
                      }))
                    }
                    className="w-full rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm font-medium text-[#6C565A] hover:bg-[#F5EFEE]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
            >
              Save habit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
