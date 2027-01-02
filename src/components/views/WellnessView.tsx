import { dailyHydration, dailyActivity } from '../../lib/dailyWellness';
import React, { useMemo, useState } from 'react';
import { Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { usePlanner } from '../../store/PlannerContext';
import { MoodLevel } from '../../types/planner';
import {
  computeSleepDurationMinutes,
  formatDuration,
  formatMinutesToClock,
  formatMinutesToHHMM,
  formatShortDate,
  formatWater,
  formatWeekdayShort,
  getLastNDates,
  parseHHMMToMinutes,
  toLocalDateKey,
} from '../../utils/dates';
import { MOOD_META, MoodFace } from '../illustrations/MoodFace';
import { SleepDial } from '../illustrations/SleepDial';
import { WaterGlass } from '../illustrations/WaterGlass';

export const WellnessView: React.FC = () => {
  const {
    state,
    addWater,
    undoLastWater,
    removeWaterEntry,
    saveSleep,
    deleteSleep,
    saveMood,
    updateSettings,
  } = usePlanner();

  const today = toLocalDateKey();
  const [section, setSection] = useState<'water' | 'sleep' | 'mood'>('water');

  // WATER
  const waterEntries = state.waterLogs[today] ?? [];
  const waterTotal = dailyHydration(waterEntries);
  const movement = dailyActivity(state.workouts ?? [], today);
  const waterPct = Math.round((waterTotal / Math.max(1, state.settings.waterGoalMl)) * 100);
  const [customWater, setCustomWater] = useState(String(state.settings.servingSizeMl));
  const last7 = useMemo(() => getLastNDates(7, today), [today]);

  // SLEEP
  const existingSleep = state.sleepLogs[today];
  const [sleepDate, setSleepDate] = useState(today);
  const activeSleep = state.sleepLogs[sleepDate];
  const [bedMins, setBedMins] = useState(activeSleep?.bedtimeMinutes ?? 23 * 60);
  const [wakeMins, setWakeMins] = useState(activeSleep?.wakeMinutes ?? 7 * 60);
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(activeSleep?.quality ?? 4);
  const [sleepNotes, setSleepNotes] = useState(activeSleep?.notes ?? '');

  const selectSleepDate = (dk: string) => {
    setSleepDate(dk);
    const rec = state.sleepLogs[dk];
    setBedMins(rec?.bedtimeMinutes ?? 23 * 60);
    setWakeMins(rec?.wakeMinutes ?? 7 * 60);
    setSleepQuality(rec?.quality ?? 4);
    setSleepNotes(rec?.notes ?? '');
  };

  // MOOD
  const todayMood = state.moodLogs[today];
  const [moodLevel, setMoodLevel] = useState<MoodLevel>(todayMood?.mood ?? 4);
  const [energy, setEnergy] = useState(todayMood?.energy ?? 7);
  const [moodNote, setMoodNote] = useState(todayMood?.note ?? '');
  const [selectedMoodDate, setSelectedMoodDate] = useState(today);
  const [moodMonth, setMoodMonth] = useState(today.slice(0, 7));
  const monthDays = useMemo(() => {
    const [year, month] = moodMonth.split('-').map(Number);
    const offset = new Date(year, month - 1, 1).getDay();
    const count = new Date(year, month, 0).getDate();
    return [...Array.from({length: offset}, () => null), ...Array.from({length: count}, (_, i) => moodMonth + '-' + String(i + 1).padStart(2, '0'))];
  }, [moodMonth]);
  const selectedMood = state.moodLogs[selectedMoodDate];

  const sleepRecords = Object.values(state.sleepLogs).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="dl-village-wellness space-y-6 anim-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">Wellness</h1>
          <p className="mt-0.5 text-sm text-[#6C565A]">Hydration, rest, and emotional check-ins.</p>
        </div>
        <div className="dl-wellness-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          {([
            ['water', 'Hydration'],
            ['sleep', 'Sleep Dial'],
            ['mood', 'Mood & Energy'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              aria-pressed={section === key}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                section === key ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="sheet-card p-4">
        <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Today's movement</h2>
        <p className="text-sm text-[#6C565A]">{movement.count} logged workouts · {movement.minutes} active minutes</p>
        <p className="text-xs text-[#6C565A]">From Fitness. Hydration, sleep and mood remain independently logged.</p>
      </section>

      {/* HYDRATION */}
      {section === 'water' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="sheet-card flex flex-col items-center p-6 lg:col-span-5">
            <WaterGlass
              currentMl={waterTotal}
              goalMl={state.settings.waterGoalMl}
              unit={state.settings.waterUnit}
              onQuickAdd={() => addWater(state.settings.servingSizeMl)}
              size="lg"
            />
            <p className="font-display mt-3 text-2xl font-semibold text-[#2B1B1E] tabular-nums">
              {formatWater(waterTotal, state.settings.waterUnit)}
            </p>
            <p className="text-xs text-[#6C565A] tabular-nums">
              Goal {formatWater(state.settings.waterGoalMl, state.settings.waterUnit)} · {waterPct}%
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {[150, 250, 350, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => addWater(amt)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#E8DDDE] bg-[#FBF8F7] px-3 text-xs font-medium text-[#2B1B1E] hover:border-[#A62435] hover:bg-[#FDF4F5] tabular-nums"
                >
                  <Plus className="h-3 w-3 text-[#A62435]" />
                  {formatWater(amt, state.settings.waterUnit)}
                </button>
              ))}
            </div>

            <div className="mt-3 flex w-full max-w-xs items-center gap-2">
              <input
                type="number"
                min={50}
                max={2000}
                step={50}
                value={customWater}
                onChange={(e) => setCustomWater(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums"
                aria-label="Custom water amount in ml"
              />
              <button
                type="button"
                disabled={Number(customWater) < 50 || Number(customWater) > 2000 || Number(customWater) % 50 !== 0}
                onClick={() => addWater(Number(customWater))}
                className="rounded-lg bg-[#A62435] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
              >
                Add ml
              </button>
              <button
                type="button"
                onClick={() => undoLastWater()}
                disabled={waterEntries.length === 0}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3D5D7] text-[#6C565A] hover:bg-[#F5EFEE] disabled:opacity-40"
                aria-label="Undo last water entry"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="sheet-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#2B1B1E]">7-day hydration trend</h2>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => updateSettings({ waterUnit: state.settings.waterUnit === 'ml' ? 'L' : 'ml' })}
                    className="rounded-md border border-[#E3D5D7] px-2.5 py-1 font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
                  >
                    Unit: {state.settings.waterUnit}
                  </button>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-7 items-end gap-2 h-40">
                {last7.map((dk) => {
                  const total = dailyHydration(state.waterLogs[dk] ?? []);
                  const pct = Math.min(100, Math.round((total / Math.max(1, state.settings.waterGoalMl)) * 100));
                  return (
                    <div key={dk} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="text-[11px] text-[#6C565A] tabular-nums">{pct}%</span>
                      <div className="relative flex w-full max-w-[36px] flex-1 items-end overflow-hidden rounded-lg bg-[#F2F6F8]">
                        <div
                          className="w-full rounded-t-md transition-all duration-500"
                          style={{
                            height: `${Math.max(pct, 3)}%`,
                            backgroundColor: pct >= 100 ? '#A62435' : '#5B97B8',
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
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Today&apos;s log</h2>
              {waterEntries.length === 0 ? (
                <p className="mt-3 text-sm text-[#6C565A]">No drinks logged yet today. Tap the glass whenever you hydrate.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#F0E6E7]">
                  {[...waterEntries].reverse().map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <span className="font-medium text-[#2B1B1E] tabular-nums">
                          {formatWater(e.amountMl, state.settings.waterUnit)}
                        </span>
                        <span className="ml-2 text-xs text-[#6C565A] tabular-nums">
                          {new Date(e.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeWaterEntry(e.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                        aria-label="Remove water entry"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SLEEP DIAL */}
      {section === 'sleep' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="sheet-card flex flex-col items-center p-6 lg:col-span-6">
            <div className="mb-3 flex w-full items-center justify-between">
              <label className="text-xs font-medium text-[#6C565A]" htmlFor="sleep-date-input">
                Wake date
              </label>
              <input
                id="sleep-date-input"
                type="date"
                value={sleepDate}
                onChange={(e) => selectSleepDate(e.target.value)}
                className="rounded-lg border border-[#E3D5D7] px-2.5 py-1.5 text-xs text-[#2B1B1E]"
              />
            </div>

            <SleepDial
              bedtimeMinutes={bedMins}
              wakeMinutes={wakeMins}
              goalHours={state.settings.sleepGoalHours}
              onChange={(b, w) => {
                setBedMins(b);
                setWakeMins(w);
              }}
            />

            <p className="mt-2 text-xs text-[#6C565A]">
              Drag the moon and sun handles, or enter times below.
            </p>

            {/* Accessible input fallback */}
            <div className="mt-4 grid w-full grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6C565A]" htmlFor="bedtime-input">
                  Bedtime
                </label>
                <input
                  id="bedtime-input"
                  type="time"
                  value={formatMinutesToHHMM(bedMins)}
                  onChange={(e) => setBedMins(parseHHMMToMinutes(e.target.value))}
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6C565A]" htmlFor="waketime-input">
                  Wake up
                </label>
                <input
                  id="waketime-input"
                  type="time"
                  value={formatMinutesToHHMM(wakeMins)}
                  onChange={(e) => setWakeMins(parseHHMMToMinutes(e.target.value))}
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4 w-full">
              <span className="mb-1.5 block text-xs font-medium text-[#6C565A]">Rest quality</span>
              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSleepQuality(q)}
                    className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                      sleepQuality === q
                        ? 'border-[#A62435] bg-[#A62435] text-white'
                        : 'border-[#E3D5D7] bg-white text-[#6C565A] hover:bg-[#F5EFEE]'
                    }`}
                  >
                    {q} / 5
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={sleepNotes}
              onChange={(e) => setSleepNotes(e.target.value)}
              rows={2}
              placeholder="Optional note on dreams, wind-down, or how you woke up..."
              className="mt-3 w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
            />

            <div className="mt-4 flex w-full items-center justify-between gap-2">
              <span className="text-xs text-[#6C565A] tabular-nums">
                Total: {formatDuration(computeSleepDurationMinutes(bedMins, wakeMins))}
              </span>
              <button
                type="button"
                onClick={() =>
                  saveSleep({
                    date: sleepDate,
                    bedtimeMinutes: bedMins,
                    wakeMinutes: wakeMins,
                    quality: sleepQuality,
                    notes: sleepNotes.trim(),
                  })
                }
                className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
              >
                {activeSleep ? 'Update sleep log' : 'Save sleep log'}
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="sheet-card p-5">
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Weekly sleep duration</h2>
              <p className="mt-0.5 text-xs text-[#6C565A] tabular-nums">
                Target: {state.settings.sleepGoalHours}h per night
              </p>
              <div className="mt-5 grid grid-cols-7 items-end gap-2 h-40">
                {last7.map((dk) => {
                  const rec = state.sleepLogs[dk];
                  const hrs = rec ? rec.durationMinutes / 60 : 0;
                  const pct = Math.min(100, Math.round((hrs / Math.max(10, state.settings.sleepGoalHours + 1)) * 100));
                  return (
                    <div key={dk} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="text-[11px] text-[#6C565A] tabular-nums">
                        {rec ? `${hrs.toFixed(1)}h` : '—'}
                      </span>
                      <div className="flex w-full max-w-[34px] flex-1 items-end overflow-hidden rounded-lg bg-[#F4ECEE]">
                        <div
                          className="w-full rounded-t-md transition-all"
                          style={{
                            height: `${hrs ? Math.max(pct, 8) : 0}%`,
                            backgroundColor: hrs >= state.settings.sleepGoalHours ? '#A62435' : '#96727A',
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
              <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Recent records</h2>
              {sleepRecords.length === 0 ? (
                <p className="mt-3 text-sm text-[#6C565A]">No sleep records saved yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#F0E6E7]">
                  {sleepRecords.slice(0, 7).map((r) => (
                    <li key={r.date} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                      <button
                        type="button"
                        onClick={() => selectSleepDate(r.date)}
                        className="flex-1 text-left hover:text-[#A62435]"
                      >
                        <div className="font-medium text-[#2B1B1E] tabular-nums">
                          {formatShortDate(r.date)} · {formatDuration(r.durationMinutes)}
                        </div>
                        <div className="text-xs text-[#6C565A] tabular-nums">
                          {formatMinutesToClock(r.bedtimeMinutes)} → {formatMinutesToClock(r.wakeMinutes)} · Quality {r.quality}/5
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSleep(r.date)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                        aria-label={`Delete sleep record ${r.date}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOOD & ENERGY */}
      {section === 'mood' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="sheet-card p-6 lg:col-span-6">
            <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">How are you arriving today?</h2>
            <p className="mt-0.5 text-xs text-[#6C565A]">A quiet check-in with no right or wrong answer.</p>

            <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
                const active = moodLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setMoodLevel(lvl)}
                    className={`dl-wellness-mood flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-all ${
                      active
                        ? 'border-[#A62435] bg-[#FDF4F5]'
                        : 'border-[#EDE2E4] bg-white hover:bg-[#FBF8F7]'
                    }`}
                    aria-pressed={active}
                  >
                    <MoodFace level={lvl} size={38} selected={active} />
                    <span className="text-[11px] font-medium text-[#2B1B1E]">{MOOD_META[lvl].label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#6C565A]">
                <label htmlFor="energy-slider">Energy level</label>
                <span className="tabular-nums text-[#A62435] font-semibold">{energy} / 10</span>
              </div>
              <input
                id="energy-slider"
                type="range"
                min={1}
                max={10}
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                className="dl-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#968184]">
                <span>Resting</span>
                <span>Balanced</span>
                <span>Vibrant</span>
              </div>
            </div>

            <textarea
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              rows={3}
              placeholder="What feels present in your mind or body right now?"
              className="mt-5 w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm"
            />

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  saveMood({
                    date: today,
                    mood: moodLevel,
                    energy,
                    note: moodNote.trim(),
                  })
                }
                className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
              >
                Save check-in
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="sheet-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Mood calendar</h2>
                <input type="month" aria-label="Mood calendar month" value={moodMonth} max={today.slice(0,7)} onChange={e => { if (e.target.value) { setMoodMonth(e.target.value); setSelectedMoodDate(e.target.value === today.slice(0,7) ? today : e.target.value + '-01'); } }} className="rounded-lg border border-[#E3D5D7] px-2 py-1 text-xs" />
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <span key={d} className="text-center text-[10px] text-[#6C565A]">{d}</span>)}
                {monthDays.map((dk,i) => {
                  if (!dk) return <div key={'blank-'+i} />;
                  const rec = state.moodLogs[dk];
                  return <button key={dk} type="button" disabled={dk > today} onClick={() => setSelectedMoodDate(dk)} aria-pressed={selectedMoodDate === dk} aria-label={formatShortDate(dk) + ': ' + (rec ? MOOD_META[rec.mood].label : 'No entry')} className="dl-mood-day flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg border border-[#EFE6E7] bg-[#FBF8F7] py-1 disabled:opacity-30">
                    <span className="text-[10px] text-[#6C565A]">{Number(dk.slice(8))}</span>
                    {rec ? <MoodFace level={rec.mood} size={24} selected={selectedMoodDate === dk}/> : <span className="h-6 w-6 rounded-full border border-dashed border-[#DFCFD1]"/>}
                  </button>;
                })}
              </div>
              <div className="dl-mood-detail mt-4 rounded-xl border border-[#EFE6E7] p-3">
                <p className="text-sm font-medium text-[#2B1B1E]">{formatShortDate(selectedMoodDate)}</p>
                <p className="mt-1 text-xs text-[#6C565A]">{selectedMood ? MOOD_META[selectedMood.mood].label + ' · Energy ' + selectedMood.energy + '/10' : 'No check-in recorded.'}</p>
                {selectedMood?.note && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#2B1B1E]">{selectedMood.note}</p>}
              </div>
            </div>

            {existingSleep && (
              <div className="sheet-card p-5">
                <h3 className="font-display text-sm font-semibold text-[#2B1B1E]">Today&apos;s rest context</h3>
                <p className="mt-1 text-xs text-[#6C565A] tabular-nums">
                  Slept {formatDuration(existingSleep.durationMinutes)} ({formatMinutesToClock(existingSleep.bedtimeMinutes)} → {formatMinutesToClock(existingSleep.wakeMinutes)}) · Quality {existingSleep.quality}/5
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
