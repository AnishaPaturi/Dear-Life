import { dailyActivity } from '../../lib/dailyWellness';
import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../../store/PlannerContext';
import { CalendarEvent, Task, TaskPriority } from '../../types/planner';
import {
  addDays,
  formatMinutesToClock,
  formatMinutesToHHMM,
  formatShortDate,
  formatWeekdayShort,
  getMonthGrid,
  getWeekDates,
  occursOnDate,
  parseDateKey,
  parseHHMMToMinutes,
  toLocalDateKey,
  uid,
} from '../../utils/dates';
import { Modal } from '../shared/Modal';

const EVENT_COLORS = ['#A62435', '#4E7A61', '#C27B48', '#4A89AA', '#6E5A7E'];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 6:00 AM .. 9:00 PM

export const PlannerView: React.FC<{tasksOnly?:boolean}> = ({tasksOnly=false}) => {
  const {
    state,
    saveEvent,
    deleteEvent,
    saveTask,
    toggleTask,
    toggleSubtask,
    reorderTask,
    archiveTask,
    deleteTask,
    updateIntegrationPrefs,
  } = usePlanner();

  const readingLayerEnabled =
    state.integrationState?.connections?.booklynn?.calendarLayerEnabled ?? false;

  const today = toLocalDateKey();
  const [view, setView] = useState<'day' | 'week' | 'month' | 'tasks'>(() => tasksOnly ? 'tasks' : window.matchMedia('(max-width: 767px)').matches ? 'day' : 'week');
  const [anchorDate, setAnchorDate] = useState(today);
  const [editingEvent, setEditingEvent] = useState<Partial<CalendarEvent> | null>(null);
  const [editingTask, setEditingTask] = useState<Partial<Task> | null>(null);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [taskFilter, setTaskFilter] = useState<'today' | 'upcoming' | 'overdue' | 'completed'>('today');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);
  const anchorParsed = parseDateKey(anchorDate);
  const monthGrid = useMemo(
    () => getMonthGrid(anchorParsed.getFullYear(), anchorParsed.getMonth()),
    [anchorParsed],
  );

  const getEventsForDate = (dk: string) =>
    state.events
      .filter((e) => {
        if (e.source === 'integration' && !readingLayerEnabled) return false;
        return occursOnDate(e.date, dk, e.recurring);
      })
      .sort((a, b) => (a.allDay === b.allDay ? a.startMinutes - b.startMinutes : a.allDay ? -1 : 1));

  const openNewEvent = (date = anchorDate, startMinutes = 10 * 60) => {
    setEditingEvent({
      title: '',
      date,
      startMinutes,
      endMinutes: Math.min(1440, startMinutes + 60),
      allDay: false,
      category: 'Personal',
      color: '#A62435',
      recurring: 'none',
      notes: '',
    });
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent?.title?.trim()) return;
    const start = editingEvent.startMinutes ?? 540;
    const end = Math.max(start + 15, editingEvent.endMinutes ?? start + 60);
    saveEvent({
      id: editingEvent.id,
      title: editingEvent.title.trim(),
      date: editingEvent.date || anchorDate,
      startMinutes: start,
      endMinutes: Math.min(1440, end),
      allDay: !!editingEvent.allDay,
      category: editingEvent.category || 'Personal',
      color: editingEvent.color || '#A62435',
      recurring: editingEvent.recurring || 'none',
      notes: editingEvent.notes || '',
    });
    setEditingEvent(null);
  };

  const handleDropOnSlot = (targetDate: string, hour: number) => {
    if (!dragEventId) return;
    const ev = state.events.find((x) => x.id === dragEventId);
    if (!ev) return;
    const duration = Math.max(30, ev.endMinutes - ev.startMinutes);
    const newStart = hour * 60;
    saveEvent({
      ...ev,
      date: targetDate,
      allDay: false,
      startMinutes: newStart,
      endMinutes: Math.min(1440, newStart + duration),
    });
    setDragEventId(null);
  };

  const resizeEvent = (ev: CalendarEvent, deltaMinutes: number) => {
    const nextEnd = Math.max(ev.startMinutes + 30, Math.min(1440, ev.endMinutes + deltaMinutes));
    saveEvent({ ...ev, endMinutes: nextEnd });
  };

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    saveTask({
      title: quickTaskTitle.trim(),
      notes: '',
      category: 'Personal',
      priority: 'medium',
      dueDate: anchorDate,
      recurring: 'none',
      subtasks: [],
      completed: false,
    });
    setQuickTaskTitle('');
  };

  const handleSaveTaskModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask?.title?.trim()) return;
    saveTask({
      id: editingTask.id,
      title: editingTask.title.trim(),
      notes: editingTask.notes || '',
      category: editingTask.category || 'Personal',
      priority: editingTask.priority || 'medium',
      dueDate: editingTask.dueDate || today,
      scheduledTime: editingTask.scheduledTime || undefined,
      durationMinutes: editingTask.durationMinutes,
      recurring: editingTask.recurring || 'none',
      subtasks: editingTask.subtasks || [],
      completed: !!editingTask.completed,
      archived: editingTask.archived,
      order: editingTask.order,
    });
    setEditingTask(null);
  };

  const shiftPeriod = (dir: -1 | 1) => {
    if (view === 'day') setAnchorDate((d) => addDays(d, dir));
    else if (view === 'week') setAnchorDate((d) => addDays(d, dir * 7));
    else {
      const next = new Date(anchorParsed.getFullYear(), anchorParsed.getMonth() + dir, 1);
      setAnchorDate(toLocalDateKey(next));
    }
  };

  const filteredTasks = useMemo(() => {
    const active = state.tasks.filter((t) => !t.archived).sort((a, b) => a.order - b.order);
    if (taskFilter === 'today') return active.filter((t) => !t.completed && t.dueDate === today);
    if (taskFilter === 'upcoming') return active.filter((t) => !t.completed && t.dueDate > today);
    if (taskFilter === 'overdue') return active.filter((t) => !t.completed && t.dueDate < today);
    return active.filter((t) => t.completed);
  }, [state.tasks, taskFilter, today]);

  const monthHeading = anchorParsed.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <div className="dl-village-planner space-y-6 anim-fade-up">
      {/* Header */}
      <div className="dl-planner-header flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">{tasksOnly ? 'To-Do List' : 'Calendar & Tasks'}</h1>
          <p className="mt-0.5 text-sm text-[#6C565A]">
            {tasksOnly ? 'Organize your day, one task at a time.' : view === 'month' ? monthHeading : `${formatShortDate(weekDates[0])} – ${formatShortDate(weekDates[6])}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!tasksOnly && <button
            type="button"
            onClick={() => openNewEvent(anchorDate, 10 * 60)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#A62435] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
          >
            <Plus className="h-3.5 w-3.5" />
            New event
          </button>}
          <button
            type="button"
            onClick={() =>
              setEditingTask({
                title: '',
                notes: '',
                category: 'Personal',
                priority: 'medium',
                dueDate: anchorDate,
                recurring: 'none',
                subtasks: [],
                completed: false,
              })
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E3D5D7] bg-white px-3.5 py-2 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
          >
            <Plus className="h-3.5 w-3.5 text-[#A62435]" />
            New task
          </button>
        </div>
      </div>

      {/* View Switcher & Date Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!tasksOnly && <div className="dl-planner-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          {([
            ['day', 'Day'],
            ['week', 'Week'],
            ['month', 'Month'],
            ['tasks', 'Tasks'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                view === key ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>}

        {view !== 'tasks' && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E8DDDE] bg-white px-2.5 text-xs text-[#6C565A] whitespace-nowrap">
              <input
                type="checkbox"
                checked={readingLayerEnabled}
                onChange={(e) =>
                  updateIntegrationPrefs('booklynn', { calendarLayerEnabled: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-[#A62435]"
              />
              Reading layer
            </label>
            <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DDDE] bg-white text-[#6C565A] hover:bg-[#F5EFEE]"
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(today)}
              className="h-9 rounded-lg border border-[#E8DDDE] bg-white px-3 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DDDE] bg-white text-[#6C565A] hover:bg-[#F5EFEE]"
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            </div>
          </div>
        )}
      </div>

      {view !== 'tasks' && (state.fitnessPlan ?? []).length > 0 && (
        <section className="sheet-card space-y-3 p-4">
          <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Fitness schedule</h2>
          <p className="text-xs text-[#6C565A]">Recurring weekly targets from Fitness. Planned activities are separate from logged workouts and timed calendar events.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(view === 'day' ? [anchorDate] : view === 'week' ? weekDates : [anchorDate]).map(date => {
              const dayIndex = (parseDateKey(date).getDay() + 6) % 7;
              const plan = (state.fitnessPlan ?? []).find(d => d.dayIndex === dayIndex);
              if (!plan) return null;
              const activity = dailyActivity(state.workouts ?? [], date);
              return <div key={date} className="rounded-lg border border-[#E8DDDE] p-3">
                <p className="text-xs text-[#6C565A]">{formatShortDate(date)} · {plan.label}</p>
                <p className="text-sm font-medium text-[#2B1B1E]">{plan.focus}</p>
                <p className="text-xs text-[#6C565A]">{plan.type === 'rest' ? 'Rest day' : plan.targetMinutes + ' min planned'}</p>
                <p className="text-xs text-[#6C565A]">{activity.count ? `${activity.count} logged · ${activity.minutes} min actual` : 'No workouts logged'}</p>
              </div>;
            })}
          </div>
          {view === 'month' && <p className="text-xs text-[#6C565A]">Showing the selected date only. Switch to Week to see the full weekly schedule.</p>}
        </section>
      )}

      {/* DAY TIME-BLOCKING VIEW */}
      {view === 'day' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="sheet-card overflow-hidden p-4 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">
                {formatShortDate(anchorDate)} agenda
              </h2>
              <span className="text-xs text-[#6C565A]">Drag events between hours or tap +30m to resize</span>
            </div>
            {/* All-day events */}
            {getEventsForDate(anchorDate).filter((e) => e.allDay).length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2 border-b border-[#F0E6E7] pb-3">
                {getEventsForDate(anchorDate)
                  .filter((e) => e.allDay)
                  .map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-white"
                      style={{ backgroundColor: ev.color }}
                    >
                      {ev.title} (All day)
                    </button>
                  ))}
              </div>
            )}

            <div className="divide-y divide-[#F4ECEC]">
              {HOURS.map((hr) => {
                const slotEvents = getEventsForDate(anchorDate).filter(
                  (e) => !e.allDay && Math.floor(e.startMinutes / 60) === hr,
                );
                return (
                  <div
                    key={hr}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnSlot(anchorDate, hr)}
                    className="group flex min-h-[54px] items-start gap-3 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => openNewEvent(anchorDate, hr * 60)}
                      className="w-16 shrink-0 pt-1 text-left text-[11px] font-medium text-[#8C767A] hover:text-[#A62435] tabular-nums"
                    >
                      {formatMinutesToClock(hr * 60)}
                    </button>
                    <div className="flex flex-1 flex-col gap-1.5">
                      {slotEvents.map((ev) => (
                        <div
                          key={ev.id}
                          draggable
                          onDragStart={() => setDragEventId(ev.id)}
                          className="flex cursor-grab flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-white active:cursor-grabbing"
                          style={{ backgroundColor: ev.color }}
                        >
                          <button
                            type="button"
                            onClick={() => setEditingEvent(ev)}
                            className="text-left"
                          >
                            <div className="text-xs font-semibold">{ev.title}</div>
                            <div className="text-[11px] opacity-85 tabular-nums">
                              {formatMinutesToClock(ev.startMinutes)} – {formatMinutesToClock(ev.endMinutes)}
                            </div>
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => resizeEvent(ev, -30)}
                              className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] hover:bg-white/30"
                              aria-label="Shorten event by 30 minutes"
                            >
                              −30m
                            </button>
                            <button
                              type="button"
                              onClick={() => resizeEvent(ev, 30)}
                              className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] hover:bg-white/30"
                              aria-label="Extend event by 30 minutes"
                            >
                              +30m
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tasks sidebar */}
          <div className="sheet-card p-5 lg:col-span-4">
            <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Tasks for {formatShortDate(anchorDate)}</h2>
            <form onSubmit={handleQuickAddTask} className="mt-3 flex gap-2">
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Quick add task..."
                className="min-w-0 flex-1 rounded-lg border border-[#E3D5D7] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#A62435] px-3 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                Add
              </button>
            </form>
            <ul className="mt-4 divide-y divide-[#F0E6E7]">
              {state.tasks
                .filter((t) => !t.archived && t.dueDate === anchorDate)
                .map((t) => (
                  <li key={t.id} className="flex items-center gap-2.5 py-2.5 text-sm">
                    <button
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        t.completed
                          ? 'border-[#A62435] bg-[#A62435] text-white'
                          : 'border-[#CBBBC0] bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    <span className={`flex-1 truncate ${t.completed ? 'text-[#968184] line-through' : 'text-[#2B1B1E]'}`}>
                      {t.title}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {/* WEEK TIME-BLOCKING CALENDAR GRID (Frame 00:10) */}
      {view === 'week' && (
        <div className="sheet-card overflow-x-auto p-4 sm:p-5">
          <div className="min-w-[780px]">
            {/* Sticky day header row */}
            <div className="grid grid-cols-[58px_repeat(7,minmax(0,1fr))] border-b border-[#EDE2E4] pb-2.5">
              <div />
              {weekDates.map((dk) => {
                const isToday = dk === today;
                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => {
                      setAnchorDate(dk);
                      setView('day');
                    }}
                    className="flex flex-col items-center gap-0.5 rounded-lg py-1 transition-colors hover:bg-[#F8F2F1]"
                  >
                    <span className="text-[11px] font-medium text-[#8C767A]">{formatWeekdayShort(dk)}</span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday ? 'bg-[#A62435] text-white' : 'text-[#2B1B1E]'
                      }`}
                    >
                      {Number(dk.slice(8))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Hourly proportional grid: 6 AM .. 10 PM (16 hours * 48px = 768px) */}
            <div className="relative mt-1 grid grid-cols-[58px_repeat(7,minmax(0,1fr))]">
              {/* Left time axis */}
              <div className="flex flex-col">
                {HOURS.map((hr) => (
                  <div key={hr} className="flex h-12 items-start justify-end pr-2.5 -mt-2 text-[10px] font-medium text-[#9A8588] tabular-nums">
                    {hr === 12 ? '12 PM' : hr > 12 ? `${hr - 12} PM` : `${hr} AM`}
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDates.map((dk) => {
                const evs = getEventsForDate(dk).filter((e) => !e.allDay);
                const allDayEvs = getEventsForDate(dk).filter((e) => e.allDay);
                const isToday = dk === today;
                return (
                  <div
                    key={dk}
                    className={`relative border-l border-[#F2E9EA] ${isToday ? 'bg-[#FDF7F7]/55' : ''}`}
                    style={{ height: `${HOURS.length * 48}px` }}
                  >
                    {/* Hour slots for clicking to create or dropping dragged events */}
                    {HOURS.map((hr) => (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => openNewEvent(dk, hr * 60)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropOnSlot(dk, hr)}
                        className="block h-12 w-full border-b border-[#F4ECEC] text-left transition-colors hover:bg-[#F7EFEF]/60"
                        aria-label={`Add event on ${dk} at ${formatMinutesToClock(hr * 60)}`}
                      />
                    ))}

                    {/* All-day pill strip at top of column */}
                    {allDayEvs.map((ev, i) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setEditingEvent(ev)}
                        className="absolute inset-x-1 z-20 truncate rounded-md px-2 py-0.5 text-left text-[10px] font-semibold text-white shadow-xs"
                        style={{ top: `${2 + i * 20}px`, backgroundColor: ev.color }}
                      >
                        {ev.title}
                      </button>
                    ))}

                    {/* Proportional event blocks */}
                    {evs.map((ev) => {
                      const clampedStart = Math.max(6 * 60, ev.startMinutes);
                      const clampedEnd = Math.min(22 * 60, Math.max(clampedStart + 30, ev.endMinutes));
                      const topPx = ((clampedStart - 6 * 60) / 60) * 48;
                      const heightPx = Math.max(28, ((clampedEnd - clampedStart) / 60) * 48 - 2);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          draggable
                          onDragStart={() => setDragEventId(ev.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingEvent(ev);
                          }}
                          className={`absolute inset-x-1 z-10 flex flex-col overflow-hidden rounded-xl px-2 py-1.5 text-left text-white shadow-[0_2px_6px_rgba(43,27,30,0.14)] transition-transform hover:z-30 hover:scale-[1.02] ${
                            ev.source === 'integration' ? 'border border-dashed border-white/75 opacity-92' : ''
                          }`}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                            backgroundColor: ev.color,
                          }}
                        >
                          <span className="truncate text-[11px] font-semibold leading-tight">
                            {ev.source === 'integration' ? 'Booklynn · ' : ''}
                            {ev.title}
                          </span>
                          {heightPx >= 40 && (
                            <span className="mt-0.5 truncate text-[10px] opacity-85 tabular-nums">
                              {formatMinutesToClock(ev.startMinutes)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MONTH VIEW */}
      {view === 'month' && (
        <div className="sheet-card overflow-hidden p-2 sm:p-4">
          <div className="mb-2 grid grid-cols-7 text-center text-xs font-medium text-[#6C565A]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthGrid.map(({ dateKey, inMonth }) => {
              const evs = getEventsForDate(dateKey);
              const isToday = dateKey === today;
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => {
                    setAnchorDate(dateKey);
                    setView('day');
                  }}
                  aria-current={isToday ? "date" : undefined}
                  className={`dl-planner-day flex min-w-0 min-h-[76px] flex-col items-start rounded-lg border p-1.5 text-left transition-colors hover:bg-[#FDF4F5] ${
                    isToday
                      ? 'border-[#A62435] bg-[#FDF4F5]'
                      : inMonth
                        ? 'border-[#F0E6E7] bg-white'
                        : 'border-transparent bg-[#FBF8F7] opacity-45'
                  }`}
                >
                  <span className={`text-xs tabular-nums ${isToday ? 'font-semibold text-[#A62435]' : 'text-[#2B1B1E]'}`}>
                    {Number(dateKey.slice(8))}
                  </span>
                  <div className="mt-1 flex w-full flex-col gap-0.5 overflow-hidden">
                    {evs.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className="truncate rounded px-1 py-0.5 text-[10px] font-medium text-white"
                        style={{ backgroundColor: ev.color }}
                      >
                        {ev.title}
                      </div>
                    ))}
                    {evs.length > 2 && (
                      <span className="text-[10px] text-[#6C565A]">+{evs.length - 2} more</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TASKS MANAGEMENT VIEW */}
      {view === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="dl-planner-tabs flex flex-wrap gap-1 rounded-lg bg-[#F3EAEB] p-1">
              {([
                ['today', 'Today'],
                ['upcoming', 'Upcoming'],
                ['overdue', 'Overdue'],
                ['completed', 'Completed'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTaskFilter(key)}
                  aria-pressed={taskFilter === key}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    taskFilter === key ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleQuickAddTask} className="flex flex-1 min-w-0 max-w-md gap-2">
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Add a quick task..."
                className="flex-1 rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                Add
              </button>
            </form>
          </div>

          <div className="sheet-card divide-y divide-[#F0E6E7]">
            {filteredTasks.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#6C565A]">No tasks in this view.</p>
            ) : (
              filteredTasks.map((task) => (
                <div key={task.id} className="p-4 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                          task.completed
                            ? 'border-[#A62435] bg-[#A62435] text-white'
                            : 'border-[#CBBBC0] bg-white text-transparent hover:border-[#A62435]'
                        }`}
                        aria-label={`Toggle task ${task.title}`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium ${task.completed ? 'text-[#968184] line-through' : 'text-[#2B1B1E]'}`}>
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6C565A]">
                          {formatShortDate(task.dueDate)}
                          {task.scheduledTime && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="inline-flex items-center gap-0.5 tabular-nums">
                                <Clock className="h-3 w-3" /> {task.scheduledTime}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true"> · </span>
                          {task.category}
                          <span aria-hidden="true"> · </span>
                          <span className="dl-task-priority capitalize" data-priority={task.priority}>{task.priority} priority</span>
                        </p>
                        {task.subtasks.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {task.subtasks.map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => toggleSubtask(task.id, st.id)}
                                className="flex items-center gap-2 text-xs text-[#6C565A] hover:text-[#2B1B1E]"
                              >
                                <span
                                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                                    st.completed
                                      ? 'border-[#4E7A61] bg-[#4E7A61] text-white'
                                      : 'border-[#D5C5C7] bg-white text-transparent'
                                  }`}
                                >
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                                <span className={st.completed ? 'line-through opacity-60' : ''}>{st.title}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => reorderTask(task.id, 'up')}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                        aria-label="Move task up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderTask(task.id, 'down')}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                        aria-label="Move task down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTask(task)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                        aria-label={`Edit ${task.title}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveTask(task.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                        aria-label={`Archive ${task.title}`}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Event Modal */}
      <Modal
        open={editingEvent !== null}
        onClose={() => setEditingEvent(null)}
        title={editingEvent?.id ? 'Edit event' : 'New calendar event'}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <input
            type="text"
            value={editingEvent?.title ?? ''}
            onChange={(e) => setEditingEvent((p) => ({ ...p, title: e.target.value }))}
            placeholder="Event title"
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm"
            autoFocus
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Date</label>
              <input
                type="date"
                value={editingEvent?.date ?? anchorDate}
                onChange={(e) => setEditingEvent((p) => ({ ...p, date: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Recurring</label>
              <select
                value={editingEvent?.recurring ?? 'none'}
                onChange={(e) =>
                  setEditingEvent((p) => ({
                    ...p,
                    recurring: e.target.value as CalendarEvent['recurring'],
                  }))
                }
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#2B1B1E]">
            <input
              type="checkbox"
              checked={!!editingEvent?.allDay}
              onChange={(e) => setEditingEvent((p) => ({ ...p, allDay: e.target.checked }))}
              className="accent-[#A62435]"
            />
            All-day event
          </label>

          {!editingEvent?.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[#6C565A]">Start</label>
                <input
                  type="time"
                  value={formatMinutesToHHMM(editingEvent?.startMinutes ?? 540)}
                  onChange={(e) =>
                    setEditingEvent((p) => ({ ...p, startMinutes: parseHHMMToMinutes(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6C565A]">End</label>
                <input
                  type="time"
                  value={formatMinutesToHHMM(editingEvent?.endMinutes ?? 600)}
                  onChange={(e) =>
                    setEditingEvent((p) => ({ ...p, endMinutes: parseHHMMToMinutes(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs text-[#6C565A]">Color</label>
            <div className="flex gap-2">
              {EVENT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setEditingEvent((p) => ({ ...p, color: hex }))}
                  className={`h-7 w-7 rounded-full border-2 ${
                    editingEvent?.color === hex ? 'border-[#2B1B1E]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <textarea
            value={editingEvent?.notes ?? ''}
            onChange={(e) => setEditingEvent((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
            placeholder="Notes..."
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
          />

          <div className="flex items-center justify-between pt-2">
            {editingEvent?.id ? (
              <button
                type="button"
                onClick={() => {
                  deleteEvent(editingEvent.id!);
                  setEditingEvent(null);
                }}
                className="text-xs font-medium text-[#A62435] hover:underline"
              >
                Delete event
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm text-[#6C565A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
              >
                Save event
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Task Modal */}
      <Modal
        open={editingTask !== null}
        onClose={() => setEditingTask(null)}
        title={editingTask?.id ? 'Edit task' : 'New task'}
      >
        <form onSubmit={handleSaveTaskModal} className="space-y-4">
          <input
            type="text"
            value={editingTask?.title ?? ''}
            onChange={(e) => setEditingTask((p) => ({ ...p, title: e.target.value }))}
            placeholder="Task title"
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm"
            autoFocus
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Due date</label>
              <input
                type="date"
                value={editingTask?.dueDate ?? today}
                onChange={(e) => setEditingTask((p) => ({ ...p, dueDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Priority</label>
              <select
                value={editingTask?.priority ?? 'medium'}
                onChange={(e) => setEditingTask((p) => ({ ...p, priority: e.target.value as TaskPriority }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Scheduled time</label>
              <input
                type="time"
                value={editingTask?.scheduledTime ?? ''}
                onChange={(e) => setEditingTask((p) => ({ ...p, scheduledTime: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Category</label>
              <input
                type="text"
                value={editingTask?.category ?? 'Personal'}
                onChange={(e) => setEditingTask((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <label className="mb-1.5 block text-xs text-[#6C565A]">Subtasks</label>
            <div className="space-y-1.5">
              {(editingTask?.subtasks ?? []).map((st) => (
                <div key={st.id} className="flex items-center justify-between rounded-lg bg-[#FBF8F7] px-3 py-1.5 text-xs">
                  <span>{st.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTask((p) => ({
                        ...p,
                        subtasks: (p?.subtasks ?? []).filter((x) => x.id !== st.id),
                      }))
                    }
                    className="text-[#A62435]"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add subtask..."
                  className="flex-1 rounded-lg border border-[#E3D5D7] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubtaskTitle.trim()) return;
                    setEditingTask((p) => ({
                      ...p,
                      subtasks: [...(p?.subtasks ?? []), { id: uid('st'), title: newSubtaskTitle.trim(), completed: false }],
                    }));
                    setNewSubtaskTitle('');
                  }}
                  className="rounded-lg border border-[#E3D5D7] px-3 py-1.5 text-xs font-medium text-[#2B1B1E]"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <textarea
            value={editingTask?.notes ?? ''}
            onChange={(e) => setEditingTask((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
            placeholder="Notes..."
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingTask(null)}
              className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm text-[#6C565A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
            >
              Save task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
