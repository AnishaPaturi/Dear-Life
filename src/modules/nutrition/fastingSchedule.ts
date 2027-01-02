import type { FastingSession } from '../../types/nutrition';

// This tracker records user-selected timings, not a recommended fasting schedule.
// Keep new target values within the range of the previously available presets.
export const MAX_FASTING_TARGET_HOURS = 18;

export interface FastingDraft {
  targetHours: number;
  startedAt: string;
  endedAt?: string;
  notes?: string;
}

export function isOpenFast(session: FastingSession): boolean {
  return session.status === 'active' || session.status === 'paused';
}

export function fastingProtocol(hours: number): string {
  return [14, 16, 18].includes(hours) ? `${hours}:${24-hours}` : 'custom';
}

export function validateFastingDraft(draft: FastingDraft, nowMs = Date.now(), existing?: FastingSession): string | null {
  if (!Number.isFinite(draft.targetHours) || draft.targetHours <= 0 ||
      (draft.targetHours > MAX_FASTING_TARGET_HOURS && draft.targetHours !== existing?.targetHours)) {
    return 'Enter a valid duration within the supported range.';
  }
  const start = Date.parse(draft.startedAt);
  if (!Number.isFinite(start) || start > nowMs) return 'Choose a valid start time that is not in the future.';
  const terminal = existing && !isOpenFast(existing);
  const end = terminal ? Date.parse(draft.endedAt ?? existing.endedAt ?? '') : nowMs;
  if (!Number.isFinite(end) || end > nowMs || end < start) return 'End time must be at or after the start and not in the future.';
  const pausedAt = existing?.pausedAt ? Date.parse(existing.pausedAt) : null;
  const paused = existing?.accumulatedPausedMs ?? 0;
  if (pausedAt !== null && (!Number.isFinite(pausedAt) || pausedAt < start || pausedAt > end)) {
    return 'The corrected times must include the recorded pause.';
  }
  if (!Number.isFinite(paused) || paused < 0 || (pausedAt ?? end) - start < paused) {
    return 'The corrected times must include the recorded pause duration.';
  }
  return null;
}

export function createFastingSession(id: string, draft: FastingDraft, nowMs = Date.now()): FastingSession | null {
  if (validateFastingDraft(draft, nowMs)) return null;
  return {
    id, protocol: fastingProtocol(draft.targetHours), targetHours: draft.targetHours,
    startedAt: new Date(draft.startedAt).toISOString(), accumulatedPausedMs: 0,
    status: 'active', notes: draft.notes?.trim() || undefined,
  };
}

export function addFastingSession(sessions: FastingSession[], session: FastingSession): FastingSession[] {
  return sessions.some(s => isOpenFast(s) || s.id === session.id) ? sessions : [session, ...sessions];
}

export function applyFastingEdit(session: FastingSession, draft: FastingDraft, nowMs = Date.now()): FastingSession | null {
  if (validateFastingDraft(draft, nowMs, session)) return null;
  return {
    ...session,
    targetHours: draft.targetHours,
    protocol: draft.targetHours === session.targetHours ? session.protocol : fastingProtocol(draft.targetHours),
    startedAt: new Date(draft.startedAt).toISOString(),
    endedAt: isOpenFast(session) ? session.endedAt : new Date(draft.endedAt ?? session.endedAt!).toISOString(),
    notes: draft.notes?.trim() || undefined,
  };
}

/** The planned end is an estimate, never an automatic completion. */
export function fastingPlannedEndMs(session: FastingSession): number | null {
  if (session.status !== 'active') return null;
  const end = Date.parse(session.startedAt) + session.targetHours * 3600000 + session.accumulatedPausedMs;
  return Number.isFinite(end) ? end : null;
}

/** Convert ISO into local datetime input format, without shifting to UTC. */
export function localDateTimeValue(value: string | number): string {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function localDateTimeToIso(value: string, original?: string | null): string {
  if (original && value && localDateTimeValue(original) === value) return original;
  const d = new Date(value);
  return Number.isFinite(d.getTime()) && localDateTimeValue(d.getTime()) === value ? d.toISOString() : '';
}
