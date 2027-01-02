import React, { useEffect, useState } from 'react';
import { useNutrition } from './NutritionContext';
import { getFastingElapsedMs } from './nutritionEngine';
import {
  MAX_FASTING_TARGET_HOURS, fastingProtocol, fastingPlannedEndMs,
  isOpenFast, localDateTimeValue, localDateTimeToIso, validateFastingDraft,
  type FastingDraft,
} from './fastingSchedule';
import type { FastingSession } from '../../types/nutrition';

const field = 'mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)]';
const secondary = 'min-h-11 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)]';
const primary = 'min-h-11 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-[#35283E]';

function displayDate(value: string | number) {
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Not recorded';
}

function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60].map(n => String(n).padStart(2,'0')).join(':');
}

function ScheduleForm({ existing, lastTarget, onSave, onCancel }: {
  existing?: FastingSession;
  lastTarget?: number;
  onSave: (draft: FastingDraft) => void;
  onCancel?: () => void;
}) {
  const [hours, setHours] = useState(String(existing?.targetHours ?? lastTarget ?? ''));
  const [start, setStart] = useState(() => localDateTimeValue(existing?.startedAt ?? Date.now()));
  const [end, setEnd] = useState(() => existing?.endedAt ? localDateTimeValue(existing.endedAt) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState('');
  const history = Boolean(existing && !isOpenFast(existing));
  const draft: FastingDraft = {
    targetHours: Number(hours), startedAt: localDateTimeToIso(start, existing?.startedAt),
    ...(history ? { endedAt: localDateTimeToIso(end, existing?.endedAt) } : {}),
    notes,
  };
  const planned = Date.parse(draft.startedAt) + draft.targetHours * 3600000 + (existing?.accumulatedPausedMs ?? 0);
  const targetValid = hours.trim() !== '' && Number.isFinite(draft.targetHours) && draft.targetHours > 0 &&
    (draft.targetHours <= MAX_FASTING_TARGET_HOURS || draft.targetHours === existing?.targetHours);

  return <form className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4" onSubmit={e => {
    e.preventDefault();
    const problem = validateFastingDraft(draft, Date.now(), existing);
    if (problem) { setError(problem); return; }
    setError('');
    onSave(draft);
  }}>
    <h3 className="font-display text-base font-semibold">{existing ? (history ? 'Edit recorded session' : 'Edit current session') : 'Set your timing'}</h3>
    <div className="flex flex-wrap gap-2" aria-label="Existing schedule presets">
      {[14,16,18].map(h => <button type="button" key={h} aria-pressed={Number(hours) === h} className={Number(hours) === h ? primary : secondary} onClick={() => setHours(String(h))}>{h}:{24-h}</button>)}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="min-w-0 text-sm font-medium">Fasting duration (hours)
        <input className={field} type="number" inputMode="decimal" min="0.01" max={Math.max(MAX_FASTING_TARGET_HOURS, existing?.targetHours ?? 0)} step="any" required value={hours} onChange={e => setHours(e.target.value)} placeholder="Enter duration" />
      </label>
      <div className="min-w-0 rounded-xl bg-[var(--bg-tint)] p-3">
        <p className="text-sm text-[var(--text-muted)]">Eating window (24-hour cycle)</p>
        <p className="mt-1 text-lg font-semibold tabular-nums">{targetValid && draft.targetHours <= 24 ? Number((24-draft.targetHours).toFixed(2)) + ' h' : '—'}</p>
      </div>
      <label className="min-w-0 text-sm font-medium">Start date and time
        <input className={field} type="datetime-local" required value={start} max={localDateTimeValue(Date.now())} onChange={e => setStart(e.target.value)} />
      </label>
      {history ? <label className="min-w-0 text-sm font-medium">Recorded end date and time
        <input className={field} type="datetime-local" required value={end} min={start} max={localDateTimeValue(Date.now())} onChange={e => setEnd(e.target.value)} />
      </label> : <div className="min-w-0 rounded-xl bg-[var(--bg-tint)] p-3">
        <p className="text-sm text-[var(--text-muted)]">Planned end</p>
        <p className="mt-1 font-semibold">{existing?.status === 'paused' ? 'Recalculated when resumed' : targetValid && Number.isFinite(planned) ? displayDate(planned) : '—'}</p>
      </div>}
    </div>
    <label className="block text-sm font-medium">Notes (optional)
      <textarea className={field} rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
    </label>
    {error && <p role="alert" className="text-sm font-medium text-[var(--text-primary)]">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button type="submit" className={primary}>{existing ? 'Save changes' : 'Start timer'}</button>
      {onCancel && <button type="button" className={secondary} onClick={onCancel}>Cancel edit</button>}
    </div>
  </form>;
}

export function FastingTracker() {
  const { activeFasting, fastingSessions, startFasting, updateFasting, deleteFasting, pauseFasting, resumeFasting, endFasting } = useNutrition();
  const [now, setNow] = useState(Date.now);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  useEffect(() => {
    setNow(Date.now());
    if (activeFasting?.status !== 'active') return;
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); window.removeEventListener('focus', refresh); };
  }, [activeFasting]);

  const history = fastingSessions.filter(s => !isOpenFast(s)).sort((a,b) => Date.parse(b.startedAt)-Date.parse(a.startedAt));
  const elapsed = activeFasting ? getFastingElapsedMs(activeFasting, now) : 0;
  const targetMs = (activeFasting?.targetHours ?? 0) * 3600000;
  const remaining = Math.max(0, targetMs-elapsed);
  const progress = targetMs > 0 ? Math.min(1, elapsed/targetMs) : 0;
  const plannedEnd = activeFasting ? fastingPlannedEndMs(activeFasting) : null;
  const latestTarget = fastingSessions[0]?.targetHours;
  const save = (session: FastingSession, draft: FastingDraft) => {
    updateFasting(session.id, draft);
    setEditingId(null);
  };

  return <section aria-label="Intermittent Fasting" className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-[var(--text-primary)] sm:p-6">
    <div>
      <h2 className="font-display text-xl font-semibold">Intermittent Fasting</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">Record your own timing and edit it whenever needed. You can end a session at any time.</p>
    </div>
    {activeFasting ? <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--bg-tint)] p-4 text-center">
        <div className="flex flex-wrap items-center justify-between gap-2 text-left">
          <p className="text-sm font-semibold">{activeFasting.status === 'paused' ? 'Paused' : 'In progress'} · {activeFasting.targetHours} h recorded target</p>
          <button type="button" className={secondary} onClick={() => setEditingId(activeFasting.id)}>Edit timing</button>
        </div>
        <div className="relative mx-auto mt-3 grid aspect-square w-full max-w-48 place-items-center">
          <svg aria-hidden="true" viewBox="0 0 160 160" className="absolute inset-0 h-full w-full">
            <circle cx="80" cy="80" r="66" fill="none" stroke="var(--border-subtle)" strokeWidth="9" />
            <circle cx="80" cy="80" r="66" fill="none" stroke="var(--brand-deep)" strokeWidth="9" pathLength="1" strokeDasharray={`${progress} 1`} strokeLinecap="round" transform="rotate(-90 80 80)" />
          </svg>
          <div className="relative">
            <p className="font-mono text-2xl font-semibold tabular-nums">{duration(elapsed)}</p>
            <p className="text-xs text-[var(--text-muted)]">Elapsed</p>
          </div>
        </div>
        <p className="mt-2 text-sm tabular-nums">{remaining > 0 ? `Scheduled time left: ${duration(remaining)}` : 'Recorded target time reached'}</p>
        <dl className="mt-3 grid gap-2 text-left text-sm sm:grid-cols-2">
          <div><dt className="text-[var(--text-muted)]">Started</dt><dd>{displayDate(activeFasting.startedAt)}</dd></div>
          <div><dt className="text-[var(--text-muted)]">Planned end</dt><dd>{plannedEnd === null ? 'Paused' : displayDate(plannedEnd)}</dd></div>
        </dl>
        {activeFasting.notes && <p className="mt-3 break-words text-left text-sm">{activeFasting.notes}</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className={secondary} onClick={activeFasting.status === 'active' ? pauseFasting : resumeFasting}>{activeFasting.status === 'active' ? 'Pause timer' : 'Resume timer'}</button>
          <button type="button" className={primary} onClick={() => { endFasting(true); setEditingId(null); }}>End & save</button>
          <button type="button" className={secondary} onClick={() => { endFasting(false); setEditingId(null); }}>Cancel session</button>
        </div>
      </div>
      {editingId === activeFasting.id && <ScheduleForm key={activeFasting.id} existing={activeFasting} onSave={draft => save(activeFasting, draft)} onCancel={() => setEditingId(null)} />}
    </div> : <ScheduleForm lastTarget={latestTarget && latestTarget <= MAX_FASTING_TARGET_HOURS ? latestTarget : undefined} onSave={draft => {
      startFasting(fastingProtocol(draft.targetHours), draft.targetHours, draft.startedAt, draft.notes);
      setEditingId(null);
    }} />}
    <div className="space-y-3">
      <h3 className="font-display text-lg font-semibold">Fasting history</h3>
      {history.length === 0 && <p className="text-sm text-[var(--text-muted)]">No recorded sessions yet.</p>}
      {history.map(session => <div key={session.id} className="space-y-3 rounded-2xl border border-[var(--border-subtle)] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold">{displayDate(session.startedAt)}</p>
            <p className="text-sm text-[var(--text-muted)]">{session.status === 'cancelled' ? 'Cancelled' : 'Ended'} · {duration(getFastingElapsedMs(session, now))} recorded</p>
            {session.endedAt && <p className="text-sm text-[var(--text-muted)]">Ended: {displayDate(session.endedAt)}</p>}
            {session.notes && <p className="break-words text-sm">{session.notes}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => { setEditingId(session.id); setDeleteId(null); }}>Edit</button>
            <button type="button" className={secondary} onClick={() => setDeleteId(session.id)}>Delete</button>
          </div>
        </div>
        {editingId === session.id && <ScheduleForm key={session.id} existing={session} onSave={draft => save(session, draft)} onCancel={() => setEditingId(null)} />}
        {deleteId === session.id && <div className="space-y-2" role="group" aria-label="Confirm deletion">
          <p className="text-sm">Delete this recorded session?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => { deleteFasting(session.id); setDeleteId(null); if (editingId === session.id) setEditingId(null); }}>Confirm delete</button>
            <button type="button" className={secondary} onClick={() => setDeleteId(null)}>Keep session</button>
          </div>
        </div>}
      </div>)}
    </div>
  </section>;
}
