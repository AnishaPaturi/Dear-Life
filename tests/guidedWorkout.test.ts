import { completedGuidedExercises } from '../src/lib/guidedWorkout';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableExercises, createGuidedSession, nextGuidedSet, recordGuidedSet, restoreGuidedSession, loadGuidedSession, persistGuidedSession } from '../src/lib/guidedWorkout';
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

test('restored session retains completed and pending sets', () => {
  const s=create(); const next=recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:7,weight:0});
  assert.deepEqual(restoreGuidedSession(JSON.stringify(next),s.workoutId),next);
  assert.equal(restoreGuidedSession(JSON.stringify(next),'other-workout'),null);
});
test('invalid or out-of-order stored progress is rejected', () => {
  const s=create();
  assert.equal(restoreGuidedSession('{',s.workoutId),null);
  const bad={...s,sets:[s.sets[0],{...s.sets[1],status:'skipped'}]};
  assert.equal(restoreGuidedSession(JSON.stringify(bad),s.workoutId),null);
});
test('storage isolates accounts and removes only selected account session', () => {
  const data=new Map<string,string>();
  const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
  const s=create();
  persistGuidedSession(storage,'account-a',s);
  assert.equal(loadGuidedSession(storage,'account-b',s.workoutId),null);
  persistGuidedSession(storage,'account-b',s);
  persistGuidedSession(storage,'account-a',null);
  assert.equal(loadGuidedSession(storage,'account-a',s.workoutId),null);
  assert.deepEqual(loadGuidedSession(storage,'account-b',s.workoutId),s);
});

test('rest configuration and absolute deadline survive recovery with completed progress', () => {
  const s=create();
  const next={...recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:8,weight:0}),restSeconds:90,restUntil:1700000090000};
  assert.deepEqual(restoreGuidedSession(JSON.stringify(next),s.workoutId),next);
  assert.equal(restoreGuidedSession(JSON.stringify({...next,restSeconds:301}),s.workoutId),null);
  assert.equal(restoreGuidedSession(JSON.stringify({...next,restUntil:-1}),s.workoutId),null);
});

test('history conversion includes actual completed sets only', () => {
  const s=createGuidedSession('w',[{exerciseId:'wall-pushup',targetReps:8},{exerciseId:'wall-pushup',targetReps:8},{exerciseId:'chair-squat',targetReps:8}])!;
  const first=recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:5,weight:0});
  const next=recordGuidedSet(first,s.sets[1].id,{status:'skipped'});
  assert.deepEqual(completedGuidedExercises(next,()=> 'ex'),[{id:'ex',name:'Wall push-up',sets:[{id:'w:0',reps:5,weight:0}]}]);
  assert.deepEqual(completedGuidedExercises(s,()=> 'ex'),[]);
});

test('interrupted guided workout retains completed sets and rejects replay after restore', () => {
  const s=create();
  const first=recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:7,weight:2});
  const restored=restoreGuidedSession(JSON.stringify(first),s.workoutId)!;
  assert.equal(recordGuidedSet(restored,s.sets[0].id,{status:'completed',actualReps:9,weight:3}),restored);
  const finished=recordGuidedSet(restored,s.sets[1].id,{status:'completed',actualReps:8,weight:0});
  assert.equal(nextGuidedSet(finished),undefined);
  assert.equal(recordGuidedSet(finished,s.sets[1].id,{status:'skipped'}),finished);
  assert.deepEqual(completedGuidedExercises(finished,()=> 'ex').flatMap(e=>e.sets).map(s=>s.reps),[7,8]);
});
test('failed guided storage write preserves last saved progress in storage fixture', () => {
  const s=create();
  let raw='';
  const storage={getItem:()=>raw,setItem:(_k:string,v:string)=>{raw=v;},removeItem:()=>{raw='';}};
  persistGuidedSession(storage,'account',s);
  const next=recordGuidedSet(s,s.sets[0].id,{status:'completed',actualReps:8,weight:0});
  assert.throws(()=>persistGuidedSession({...storage,setItem:()=>{throw new Error('quota');}},'account',next),/quota/);
  assert.deepEqual(loadGuidedSession(storage,'account',s.workoutId),s);
});
