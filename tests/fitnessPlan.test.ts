import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePlanDay, upsertPlanDay, suggestWeeklyPlan, approveWeeklyPlan } from '../src/lib/fitnessPlan';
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

const preferences = { experience: 'beginner', equipment: 'none', activities: ['walk','yoga'], trainingDays: [0,2,4], sessionMinutes: 45 } as const;
const generate = () => suggestWeeklyPlan({...preferences, activities: [...preferences.activities], trainingDays: [...preferences.trainingDays]});
test('suggestions respect days and beginner duration cap', () => {
  const plan = generate();
  assert.equal(plan.length,7);
  assert.deepEqual(plan.filter(d=>d.type!=='rest').map(d=>d.dayIndex),[0,2,4]);
  assert.ok(plan.every(d=>d.targetMinutes<=30));
});
test('approval replaces only a complete valid week', () => {
  const current = [day]; const proposed = generate();
  assert.equal(approveWeeklyPlan(current,current,proposed).length,7);
  assert.equal(approveWeeklyPlan(current,current,proposed.slice(1)),current);
  assert.equal(approveWeeklyPlan(current,current,[...proposed.slice(1),proposed[1]]),current);
});
test('stale approval preserves newer schedule', () => {
  const current = [{...day,targetMinutes:60}];
  assert.equal(approveWeeklyPlan(current,[day],generate()),current);
});

test('strength suggestions reflect available equipment', () => {
  for (const equipment of ['none','basic','gym'] as const) {
    const plan = suggestWeeklyPlan({...preferences, equipment, activities:['strength'], trainingDays:[0]});
    assert.equal(plan[0].focus, equipment === 'none' ? 'Bodyweight strength' : equipment === 'basic' ? 'Strength (available basic equipment)' : 'Strength (gym equipment)');
  }
});

import { suggestAdaptivePlan } from '../src/lib/fitnessPlan';
import type { WorkoutSession } from '../src/types/planner';
const adaptivePrefs = {experience:'beginner' as const,equipment:'none' as const,activities:['walk' as const],trainingDays:[0,2,4],sessionMinutes:30};
const historyWorkout = (id:string,date:string,durationMinutes:number):WorkoutSession => ({id,date,durationMinutes,title:'Walk',type:'walk',effort:3,notes:'',exercises:[],createdAt:date+'T12:00:00Z'});
test('adaptive plan shortens sessions using distinct recent records',()=>{
 const a=historyWorkout('a','2026-12-22',20);
 const plan=suggestAdaptivePlan(adaptivePrefs,[a,a,historyWorkout('b','2026-12-23',25),historyWorkout('c','2026-12-01',5)],'2026-12-24');
 assert.deepEqual(plan.map(d=>d.targetMinutes),[20,0,20,0,20,0,0]);
});
test('adaptive plan ignores invalid, future and duplicate-only history',()=>{
 const a=historyWorkout('a','2026-12-22',10);
 const plan=suggestAdaptivePlan(adaptivePrefs,[a,a,historyWorkout('b','2026-12-25',5),historyWorkout('c','2026-12-23',NaN)],'2026-12-24');
 assert.deepEqual(plan.map(d=>d.targetMinutes),[30,0,30,0,30,0,0]);
});
test('adaptive plan never raises preferred duration',()=>{
 const plan=suggestAdaptivePlan(adaptivePrefs,[historyWorkout('a','2026-12-22',60),historyWorkout('b','2026-12-23',90)],'2026-12-24');
 assert.deepEqual(plan.map(d=>d.targetMinutes),[30,0,30,0,30,0,0]);
});
