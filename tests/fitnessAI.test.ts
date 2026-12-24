import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAIPlan } from '../src/lib/fitnessAI';
import { suggestWeeklyPlan } from '../src/lib/fitnessPlan';
const baseline = suggestWeeklyPlan({experience:'beginner',equipment:'none',activities:['walk'],trainingDays:[0,2,4],sessionMinutes:30});
const response = baseline.map(d=>({dayIndex:d.dayIndex,targetMinutes:d.type==='rest'?0:20}));
test('AI can shorten sessions without changing activities',()=>{
 assert.deepEqual(validateAIPlan(baseline,response)?.map(d=>d.targetMinutes),[20,0,20,0,20,0,0]);
});
test('AI cannot increase duration or remove rest',()=>{
 assert.equal(validateAIPlan(baseline,response.map(d=>d.dayIndex===0?{...d,targetMinutes:60}:d)),null);
 assert.equal(validateAIPlan(baseline,response.map(d=>d.dayIndex===1?{...d,targetMinutes:20}:d)),null);
});
test('AI rejects duplicate days and incomplete responses',()=>{
 assert.equal(validateAIPlan(baseline,[...response.slice(0,6),response[0]]),null);
 assert.equal(validateAIPlan(baseline,response.slice(0,6)),null);
});
