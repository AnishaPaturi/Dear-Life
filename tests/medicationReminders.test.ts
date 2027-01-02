import assert from 'node:assert/strict';
import test from 'node:test';
import { medicationDueAt, medicationReminderKey } from '../src/lib/medicationReminders';
import type { MedicationRecord } from '../src/types/planner';

test('medication reminder is due only after scheduled time and before confirmation', () => {
  const medication: MedicationRecord = {
    id: 'med-1',
    name: 'Vitamin',
    dose: '1 tablet',
    time: '08:30',
    active: true,
    takenDates: [],
  };
  assert.equal(medicationDueAt(medication, new Date('2027-01-01T08:29:59'), '2027-01-01'), false);
  assert.equal(medicationDueAt(medication, new Date('2027-01-01T08:30:00'), '2027-01-01'), true);
  assert.equal(medicationDueAt({ ...medication, takenDates: ['2027-01-01'] }, new Date('2027-01-01T09:00:00'), '2027-01-01'), false);
  assert.equal(medicationDueAt({ ...medication, active: false }, new Date('2027-01-01T09:00:00'), '2027-01-01'), false);
});

test('medication reminder key isolates account, date and medication', () => {
  assert.equal(
    medicationReminderKey('account-1', 'med-1', '2027-01-01'),
    'dearlife:medication-reminder:v1:account-1:2027-01-01:med-1',
  );
});
