import type { MedicationRecord } from '../types/planner';

export function medicationDueAt(
  medication: MedicationRecord,
  now: Date,
  dateKey: string,
): boolean {
  if (!medication.active || medication.takenDates.includes(dateKey)) return false;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(medication.time)) return false;
  const [hours, minutes] = medication.time.split(':').map(Number);
  const scheduled = new Date(now);
  scheduled.setHours(hours, minutes, 0, 0);
  return now.getTime() >= scheduled.getTime();
}

export function medicationReminderKey(
  accountId: string,
  medicationId: string,
  dateKey: string,
): string {
  return `dearlife:medication-reminder:v1:${accountId}:${dateKey}:${medicationId}`;
}
