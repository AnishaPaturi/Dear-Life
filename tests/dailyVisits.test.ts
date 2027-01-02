import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSnapshots } from '../src/lib/mergeSnapshots';
test('independent first visits merge without conflict', () => {
 const result = mergeSnapshots({}, {dailyVisits:{'2026-12-23':true}}, {dailyVisits:{'2026-12-24':true}});
 assert.deepEqual(result.conflicts, []);
 assert.deepEqual(result.value,{dailyVisits:{'2026-12-23':true,'2026-12-24':true}});
});
test('same visit remains one date', () => {
 const value = {settings:{dailyVisits:{'2026-12-24':true}}};
 assert.deepEqual(mergeSnapshots({settings:{}},value,value),{value,conflicts:[]});
});
