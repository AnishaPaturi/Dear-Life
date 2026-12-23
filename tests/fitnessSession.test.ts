import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreActiveWorkout, workoutElapsed, toggleWorkout, workoutCommitted } from '../src/lib/fitnessSession';

const running = { id: 'wo1', startedAt: 1000, elapsedMs: 2000 };
test('elapsed time includes background time', () => assert.equal(workoutElapsed(running, 61000), 62000));
test('pause preserves exact elapsed time', () => assert.deepEqual(toggleWorkout(running, 3500), { id: 'wo1', startedAt: null, elapsedMs: 4500 }));
test('resume excludes paused time', () => {
  const paused = toggleWorkout(running, 3500);
  assert.equal(workoutElapsed(paused, 10000), 4500);
  assert.equal(workoutElapsed(toggleWorkout(paused, 10000), 12000), 6500);
});
test('recovery retains stable identity', () => assert.deepEqual(restoreActiveWorkout(JSON.stringify(running), () => 'new'), running));
test('legacy session gets identity', () => assert.equal(restoreActiveWorkout('{"startedAt":null,"elapsedMs":10}', () => 'legacy')?.id, 'legacy'));
test('invalid storage is rejected', () => {
  for (const raw of [null, '{', '{}', '{"startedAt":null,"elapsedMs":-1}', '{"startedAt":"bad","elapsedMs":1}']) assert.equal(restoreActiveWorkout(raw, () => 'new'), null);
});
test('only matching committed identity clears timer', () => {
  assert.equal(workoutCommitted(running, new Set()), false);
  assert.equal(workoutCommitted(running, new Set(['other'])), false);
  assert.equal(workoutCommitted(running, new Set(['wo1'])), true);
});
test('clock moving backwards does not subtract accumulated time', () => assert.equal(workoutElapsed(running, 500), 2000));
