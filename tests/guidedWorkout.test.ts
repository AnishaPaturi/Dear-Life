import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableExercises, createGuidedSession, nextGuidedSet, recordGuidedSet } from '../src/lib/guidedWorkout';
const create = () => createGuidedSession('workout-1', [{exerciseId:'wall-pushup',targetReps:8},{exerciseId:'chair-squat',targetReps:8}])!;
test('equipment-free library excludes equipment exercises', () => assert.ok(availableExercises('none').every(e=>e.equipment==='none')));
test('invalid exercise or target is rejected', () => {
  assert.equal(createGuidedSession('w',[{exerciseId:'unknown',targetReps:8}]),null);
  assert.equal(createGuidedSession('w',[{exerciseId:'wall-pushup',targetReps:NaN}]),null);
});
test('planned sets remain pending until explicitly recorded', () => {
  const s=create(); assert.ok(s.sets.every(x=>x.status==='pending'));
  const first=nextGuidedSet(s)!;
  const next=recordGuidedSet(s,first.id,{status:'completed',actualReps:6,weight:0});
  assert.equal(next.sets[0].actualReps,6);
  assert.equal(nextGuidedSet(next)?.id,s.sets[1].id);
  assert.equal(recordGuidedSet(next,first.id,{status:'skipped'}),next);
});
test('skip is distinct from completion and advances session', () => {
  const s=create(); const next=recordGuidedSet(s,s.sets[0].id,{status:'skipped'});
  assert.equal(next.sets[0].status,'skipped');
  assert.equal(next.sets[0].actualReps,undefined);
  assert.equal(nextGuidedSet(next)?.id,s.sets[1].id);
});
test('invalid actual reps or weight cannot advance session', () => {
  const s=create();
  assert.equal(recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:0,weight:0}),s);
  assert.equal(recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:8,weight:NaN}),s);
});
