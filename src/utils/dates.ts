import { TimeOfDay } from '../types/planner';

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toLocalDateKey(d);
}

export function getLastNDates(n: number, endDateKey: string = toLocalDateKey()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

export function getWeekDates(anchorDateKey: string = toLocalDateKey()): string[] {
  const d = parseDateKey(anchorDateKey);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day; // start Monday
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    return toLocalDateKey(cur);
  });
}

export function getMonthGrid(year: number, monthIndex: number): { dateKey: string; inMonth: boolean }[] {
  const first = new Date(year, monthIndex, 1);
  const startDay = first.getDay() === 0 ? 6 : first.getDay() - 1; // Mon start
  const startDate = new Date(year, monthIndex, 1 - startDay);
  const cells: { dateKey: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(startDate);
    cur.setDate(startDate.getDate() + i);
    cells.push({
      dateKey: toLocalDateKey(cur),
      inMonth: cur.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function getTimeOfDay(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getGreeting(period: TimeOfDay, name?: string): string {
  const suffix = name && name.trim() ? `, ${name.trim()}` : '';
  switch (period) {
    case 'morning':
      return `Good morning${suffix}`;
    case 'day':
      return `Good afternoon${suffix}`;
    case 'evening':
      return `Good evening${suffix}`;
    case 'night':
      return `Rest gently${suffix}`;
  }
}

export function formatReadableDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatMinutesToClock(minutes: number): string {
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatMinutesToHHMM(minutes: number): string {
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return ((h || 0) * 60 + (m || 0)) % 1440;
}

/** Correctly calculates duration even when bedtime is before midnight and wake is after. */
export function computeSleepDurationMinutes(bedtimeMinutes: number, wakeMinutes: number): number {
  const bed = ((bedtimeMinutes % 1440) + 1440) % 1440;
  const wake = ((wakeMinutes % 1440) + 1440) % 1440;
  let diff = wake - bed;
  if (diff <= 0) diff += 1440;
  return diff;
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatWater(amountMl: number, unit: 'ml' | 'L'): string {
  if (unit === 'L') {
    return `${(amountMl / 1000).toFixed(amountMl % 100 === 0 ? 1 : 2)} L`;
  }
  return `${Math.round(amountMl)} ml`;
}

export function occursOnDate(
  startDateKey: string,
  targetDateKey: string,
  recurring: 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly',
): boolean {
  if (targetDateKey < startDateKey) return false;
  if (startDateKey === targetDateKey) return true;
  if (recurring === 'daily') return true;
  const start = parseDateKey(startDateKey);
  const target = parseDateKey(targetDateKey);
  if (recurring === 'weekdays') {
    const dow = target.getDay();
    return dow >= 1 && dow <= 5;
  }
  if (recurring === 'weekly') return start.getDay() === target.getDay();
  if (recurring === 'monthly') return start.getDate() === target.getDate();
  return false;
}

export function isHabitDueOnDate(
  frequency: 'daily' | 'weekdays' | 'weekends' | 'custom',
  dateKey: string,
  customDays?: number[],
): boolean {
  const dow = parseDateKey(dateKey).getDay();
  if (frequency === 'daily') return true;
  if (frequency === 'weekdays') return dow >= 1 && dow <= 5;
  if (frequency === 'weekends') return dow === 0 || dow === 6;
  return (customDays ?? []).includes(dow);
}
