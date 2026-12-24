import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Pause, Play, Square } from 'lucide-react';
import { usePlanner } from '../../store/PlannerContext';
import { FocusMode } from '../../types/planner';
import { formatShortDate, formatWeekdayShort, getLastNDates, toLocalDateKey } from '../../utils/dates';
import { FocusTree } from '../illustrations/FocusTree';

const CATEGORIES = ['Deep Work', 'Writing', 'Study', 'Planning', 'Creative', 'Reading'];

export const FocusView: React.FC = () => {
  const {
    state,
    startFocus,
    pauseFocus,
    resumeFocus,
    cancelFocus,
    completeFocus,
    getTimerElapsedMs,
  } = usePlanner();

  const [mode, setMode] = useState<FocusMode>(state.activeTimer?.mode ?? 'focus');
  const [category, setCategory] = useState(state.activeTimer?.category ?? 'Deep Work');
  const [customMinutes, setCustomMinutes] = useState(state.settings.focusDefaultMinutes);
  const [tick, setTick] = useState(Date.now());

  const active = state.activeTimer;

  // Accurate elapsed-time reconciliation (survives tab switches, minimize, reload)
  useEffect(() => {
    const syncNow = () => setTick(Date.now());
    document.addEventListener('visibilitychange', syncNow);
    window.addEventListener('focus', syncNow);
    if (!active?.isRunning) {
      return () => {
        document.removeEventListener('visibilitychange', syncNow);
        window.removeEventListener('focus', syncNow);
      };
    }
    const id = window.setInterval(syncNow, 250);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncNow);
      window.removeEventListener('focus', syncNow);
    };
  }, [active?.isRunning]);

  const elapsedMs = getTimerElapsedMs(active, tick);
  const totalMs = active ? active.durationMs : customMinutes * 60 * 1000;
  const remainingMs = Math.max(0, totalMs - elapsedMs);
  const progress = active ? Math.min(1, elapsedMs / Math.max(1, totalMs)) : 0;

  // Automatically finalize if elapsed caught up after returning to tab
  useEffect(() => {
    if (active?.isRunning && elapsedMs >= active.durationMs) {
      completeFocus(active.durationMs);
    }
  }, [active, elapsedMs, completeFocus]);

  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, '0');
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  const today = toLocalDateKey();
  const focusTodayMins = state.focusSessions
    .filter((s) => s.date === today && s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const last7 = useMemo(() => getLastNDates(7, today), [today]);

  const handleModeSelect = (m: FocusMode) => {
    if (active) return;
    setMode(m);
    if (m === 'focus') setCustomMinutes(state.settings.focusDefaultMinutes);
    if (m === 'short-break') setCustomMinutes(state.settings.shortBreakMinutes);
    if (m === 'long-break') setCustomMinutes(state.settings.longBreakMinutes);
  };

  return (
    <div className="dl-village-focus space-y-6 anim-fade-up">
      <div className="dl-focus-header flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">Focus Grove</h1>
          <p className="mt-0.5 text-sm text-[#6C565A] tabular-nums">
            {focusTodayMins} of {state.settings.focusDailyMinutes} min focused today
          </p>
        </div>

        <div className="dl-focus-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          {([
            ['focus', 'Focus'],
            ['short-break', 'Short break'],
            ['long-break', 'Long break'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              disabled={!!active}
              onClick={() => handleModeSelect(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-60 ${
                (active?.mode ?? mode) === key
                  ? 'bg-white text-[#2B1B1E] shadow-xs'
                  : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Timer & Growing Tree Card */}
        <div className="dl-focus-grove sheet-card flex flex-col items-center p-4 sm:p-8 lg:col-span-7">
          <FocusTree progress={progress} isRunning={!!active?.isRunning} size="lg" />

          <div
            className="dl-focus-clock mt-3 font-mono text-5xl font-semibold tracking-tight text-[#2B1B1E] tabular-nums"
            aria-live="polite"
          >
            {mm}:{ss}
          </div>
          <p className="mt-1 text-xs text-[#6C565A]">
            {active
              ? `${active.category} · ${active.isRunning ? 'Growing quietly' : 'Paused'}`
              : `${category} · Ready to plant`}
          </p>

          {!active && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <div className="flex items-center gap-1.5">
                {[15, 25, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setCustomMinutes(mins)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums ${
                      customMinutes === mins
                        ? 'border-[#A62435] bg-[#FDF4F5] text-[#A62435]'
                        : 'border-[#E3D5D7] bg-white text-[#6C565A] hover:bg-[#F5EFEE]'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-[#E3D5D7] bg-white px-3 py-1.5 text-xs font-medium text-[#2B1B1E]"
                aria-label="Focus category"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}

          {/* Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {!active ? (
              <button
                type="button"
                onClick={() => startFocus(mode, customMinutes, category)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A62435] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#8B1C2B]"
              >
                <Play className="h-4 w-4 fill-current" />
                Start session
              </button>
            ) : (
              <>
                {active.isRunning ? (
                  <button
                    type="button"
                    onClick={pauseFocus}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A62435] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#8B1C2B]"
                  >
                    <Pause className="h-4 w-4" />
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resumeFocus}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#A62435] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#8B1C2B]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Resume
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => completeFocus()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E3D5D7] bg-white px-4 py-2 text-sm font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#4E7A61]" />
                  Complete
                </button>
                <button
                  type="button"
                  onClick={cancelFocus}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E8C6CA] bg-white px-4 py-2 text-sm font-medium text-[#A62435] hover:bg-[#FDF4F5]"
                >
                  <Square className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </>
            )}
          </div>

          <p className="mt-5 max-w-md text-center text-[11px] leading-relaxed text-[#8C767A]">
            Elapsed time is anchored to persisted timestamps so returning from another tab or reopening the app keeps your countdown accurate. On iOS, background audio or OS suspension may pause active alerts until you reopen the app.
          </p>
        </div>

        {/* Stats & Session History */}
        <div className="space-y-6 lg:col-span-5">
          <div className="sheet-card p-5">
            <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Weekly focus minutes</h2>
            <div className="mt-5 grid grid-cols-7 items-end gap-2 h-36">
              {last7.map((dk) => {
                const mins = state.focusSessions
                  .filter((s) => s.date === dk && s.mode === 'focus')
                  .reduce((sum, s) => sum + s.durationMinutes, 0);
                const pct = Math.min(100, Math.round((mins / Math.max(60, state.settings.focusDailyMinutes)) * 100));
                return (
                  <div key={dk} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[11px] text-[#6C565A] tabular-nums">{mins}m</span>
                    <div className="flex w-full max-w-[30px] flex-1 items-end overflow-hidden rounded-lg bg-[#F5EFEE]">
                      <div
                        className="w-full rounded-t-md transition-all"
                        style={{
                          height: `${mins > 0 ? Math.max(pct, 10) : 0}%`,
                          backgroundColor: mins >= state.settings.focusDailyMinutes ? '#4E7A61' : '#A62435',
                        }}
                      />
                    </div>
                    <span className={`text-[11px] ${dk === today ? 'font-semibold text-[#A62435]' : 'text-[#6C565A]'}`}>
                      {formatWeekdayShort(dk)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sheet-card p-5">
            <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Recent sessions</h2>
            {state.focusSessions.length === 0 ? (
              <p className="mt-3 text-sm text-[#6C565A]">Your completed focus sessions will grow here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#F0E6E7]">
                {state.focusSessions.slice(0, 7).map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-[#2B1B1E]">{s.category}</p>
                      <p className="text-xs text-[#6C565A]">
                        {formatShortDate(s.date)} · {s.mode === 'focus' ? 'Focus' : 'Break'}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#A62435] tabular-nums">
                      {s.durationMinutes} min
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
