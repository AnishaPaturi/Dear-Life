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
