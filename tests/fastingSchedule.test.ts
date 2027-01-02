import test from 'node:test';
import assert from 'node:assert/strict';
import { addFastingSession, applyFastingEdit, createFastingSession, fastingPlannedEndMs, localDateTimeToIso, localDateTimeValue, validateFastingDraft } from '../src/modules/nutrition/fastingSchedule';
import { getFastingElapsedMs } from '../src/modules/nutrition/nutritionEngine';
import type { FastingSession } from '../src/types/nutrition';

const now = Date.parse('2027-01-02T03:00:00Z');
const start = '2027-01-01T22:15:00.000Z';
const draft = { targetHours: 7.5, startedAt: start, notes: 'Personal log' };

test('custom timing is backdated and keeps a stable session id', () => {
  const session = createFastingSession('one', draft, now)!;
  assert.equal(session.id, 'one');
  assert.equal(session.protocol, 'custom');
  assert.equal(session.targetHours, 7.5);
  assert.equal(session.startedAt, start);
  assert.equal(session.notes, 'Personal log');
  assert.equal(getFastingElapsedMs(session, now), 4.75 * 3600000);
  assert.equal(fastingPlannedEndMs(session), Date.parse('2027-01-02T05:45:00Z'));
});

test('invalid duration and dates never create sessions', () => {
  for (const targetHours of [0, -1, NaN, Infinity, 19]) {
    assert.equal(createFastingSession('one', { ...draft, targetHours }, now), null);
  }
  for (const startedAt of ['', 'not a date', '2027-01-03T00:00:00Z']) {
    assert.equal(createFastingSession('one', { ...draft, startedAt }, now), null);
  }
});

test('duplicate starts are blocked for both running and paused timers', () => {
  const a = createFastingSession('one', draft, now)!;
  const b = createFastingSession('two', draft, now)!;
  for (const status of ['active', 'paused'] as const) {
    const entries = [{ ...a, status }];
    assert.strictEqual(addFastingSession(entries, b), entries);
  }
  assert.deepEqual(addFastingSession([], a), [a]);
  assert.deepEqual(addFastingSession([{ ...a, status: 'completed' }], b).map(s => s.id), ['two','one']);
});

test('editing a running session changes timing in place and preserves pause accounting', () => {
  const session = { ...createFastingSession('one', draft, now)!, accumulatedPausedMs: 600000 };
  const adjusted = applyFastingEdit(session, { ...draft, targetHours: 8, startedAt: '2027-01-01T22:30:00Z' }, now)!;
  assert.equal(adjusted.id, session.id);
  assert.equal(adjusted.status, 'active');
  assert.equal(adjusted.accumulatedPausedMs, 600000);
  assert.equal(adjusted.targetHours, 8);
  assert.equal(fastingPlannedEndMs(adjusted), Date.parse('2027-01-02T06:40:00Z'));
  assert.equal(getFastingElapsedMs(adjusted, now), 4.5*3600000-600000);
});

test('paused sessions keep the pause and reject impossible timestamp changes', () => {
  const paused: FastingSession = { ...createFastingSession('one', draft, now)!, status: 'paused', pausedAt: '2027-01-02T01:00:00Z' };
  const edited = applyFastingEdit(paused, { ...draft, targetHours: 6 }, now)!;
  assert.equal(edited.status, 'paused');
  assert.equal(fastingPlannedEndMs(edited), null);
  assert.equal(getFastingElapsedMs(edited, now), 2.75*3600000);
  assert.ok(validateFastingDraft({ ...draft, startedAt: '2027-01-02T02:00:00Z' }, now, paused));
});

test('historical edits preserve the record id and status and validate the end', () => {
  const old: FastingSession = { ...createFastingSession('one', draft, now)!, status: 'completed', endedAt: '2027-01-02T02:00:00Z' };
  const edited = applyFastingEdit(old, { ...draft, endedAt: '2027-01-02T02:30:00Z' }, now)!;
  assert.equal(edited.id, 'one');
  assert.equal(edited.status, 'completed');
  assert.equal(edited.endedAt, '2027-01-02T02:30:00.000Z');
  assert.equal(getFastingElapsedMs(edited, now), 4.25*3600000);
  assert.equal(applyFastingEdit(old, { ...draft, endedAt: '2027-01-01T21:00:00Z' }, now), null);
  assert.equal(applyFastingEdit(old, { ...draft, endedAt: '2027-01-03T21:00:00Z' }, now), null);
});

test('local date editing round trips and preserves seconds when unchanged', () => {
  const original = '2027-01-02T01:23:45.123Z';
  const value = localDateTimeValue(original);
  assert.equal(localDateTimeToIso(value, original), original);
  assert.equal(localDateTimeValue(localDateTimeToIso(value)), value);
  assert.equal(localDateTimeToIso('invalid'), '');
});

test('a stored session can be reloaded to calculate its elapsed time', () => {
  const session = createFastingSession('one', draft, now)!;
  const reloaded = JSON.parse(JSON.stringify(session)) as FastingSession;
  assert.equal(getFastingElapsedMs(reloaded, now+7200000), getFastingElapsedMs(session, now)+7200000);
});
