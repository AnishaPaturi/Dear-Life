import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSnapshots } from '../src/lib/mergeSnapshots';

test('independent fields merge without losing edits', () => {
  assert.deepEqual(mergeSnapshots({a:1,b:1},{a:2,b:1},{a:1,b:2}), {value:{a:2,b:2},conflicts:[]});
});
test('simultaneous changes to the same field conflict', () => {
  assert.deepEqual(mergeSnapshots({a:1},{a:2},{a:3}).conflicts,['/a']);
});
test('independent additions to keyed records survive', () => {
  const result = mergeSnapshots([], [{id:'local'}], [{id:'cloud'}]);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.value,[{id:'cloud'},{id:'local'}]);
});
test('deletion versus edit conflicts', () => {
  assert.deepEqual(mergeSnapshots([{id:'a',n:1}],[],[{id:'a',n:2}]).conflicts,['/a']);
});
test('identical concurrent edits do not conflict', () => {
  assert.deepEqual(mergeSnapshots({a:1},{a:2},{a:2}),{value:{a:2},conflicts:[]});
});
test('object key order does not cause false conflicts', () => {
  assert.deepEqual(mergeSnapshots({a:1,b:2},{b:2,a:1},{a:3,b:2}),{value:{a:3,b:2},conflicts:[]});
});
test('incompatible reordering is flagged', () => {
  const a={id:'a'}, b={id:'b'}, c={id:'c'};
  assert.deepEqual(mergeSnapshots([a,b,c],[b,a,c],[a,c,b]).conflicts,['/@order']);
});
test('unkeyed arrays with concurrent edits conflict', () => {
  assert.deepEqual(mergeSnapshots([1],[2],[3]).conflicts,['/']);
});

const workout = {id:'wo-a',title:'Walk',durationMinutes:20,date:'2026-12-24'};
test('offline workout and independent remote workout both survive reconciliation', () => {
  const remote = {...workout,id:'wo-b'};
  const result = mergeSnapshots({workouts:[]},{workouts:[workout]},{workouts:[remote]});
  assert.deepEqual(result,{value:{workouts:[remote,workout]},conflicts:[]});
});
test('identical completion ID and payload reconcile to one workout', () => {
  assert.deepEqual(mergeSnapshots({workouts:[]},{workouts:[workout]},{workouts:[{...workout}]}),{value:{workouts:[workout]},conflicts:[]});
});
test('independent edits to a workout merge', () => {
  assert.deepEqual(mergeSnapshots({workouts:[workout]},{workouts:[{...workout,title:'Morning walk'}]},{workouts:[{...workout,durationMinutes:30}]}),{value:{workouts:[{...workout,title:'Morning walk',durationMinutes:30}]},conflicts:[]});
});
test('concurrent workout duration edits conflict', () => {
  assert.deepEqual(mergeSnapshots({workouts:[workout]},{workouts:[{...workout,durationMinutes:25}]},{workouts:[{...workout,durationMinutes:30}]}).conflicts,['/workouts/wo-a/durationMinutes']);
});
test('workout deletion versus remote edit conflicts', () => {
  assert.deepEqual(mergeSnapshots({workouts:[workout]},{workouts:[]},{workouts:[{...workout,durationMinutes:30}]}).conflicts,['/workouts/wo-a']);
});
test('workout deletion survives unrelated remote addition', () => {
  const remote = {...workout,id:'wo-b'};
  assert.deepEqual(mergeSnapshots({workouts:[workout]},{workouts:[]},{workouts:[remote,workout]}),{value:{workouts:[remote]},conflicts:[]});
});
