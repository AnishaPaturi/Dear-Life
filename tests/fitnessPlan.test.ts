import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePlanDay, upsertPlanDay } from '../src/lib/fitnessPlan';
import type { FitnessPlanDay } from '../src/types/planner';
const day: FitnessPlanDay = { dayIndex: 0, label: 'Mon', focus: ' Walk ', type: 'walk', targetMinutes: 30 };
test('invalid day indices rejected', () => {
  for (const dayIndex of [-1, 7, 1.5, NaN]) assert.equal(normalizePlanDay({...day, dayIndex}), null);
});
test('invalid active durations rejected', () => {
  for (const targetMinutes of [0, -1, NaN, Infinity, 1441]) assert.equal(normalizePlanDay({...day,targetMinutes}), null);
});
test('rest has zero target minutes', () => assert.equal(normalizePlanDay({...day,type:'rest'})?.targetMinutes,0));
test('editing a day preserves other days and removes duplicate entries for that day', () => {
  const other = {...day,dayIndex:2};
  const result = upsertPlanDay([other,day,day],{...day,targetMinutes:45});
  assert.deepEqual(result.map(d=>d.dayIndex),[0,2]);
  assert.equal(result[0].targetMinutes,45);
  assert.deepEqual(result[1],other);
});
test('invalid edit leaves original plan untouched', () => {
  const plan = [day];
  assert.equal(upsertPlanDay(plan,{...day,dayIndex:8}),plan);
});
