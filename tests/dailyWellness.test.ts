import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyActivity, dailyHydration, validWorkouts } from '../src/lib/dailyWellness';
import type { WorkoutSession } from '../src/types/planner';
const workout = (id: string, date: string, durationMinutes: number, calories?: number): WorkoutSession => ({id,date,durationMinutes,calories,title:'Walk',type:'walk',effort:3,notes:'',exercises:[],createdAt:date+'T12:00:00Z'});
test('daily activity filters dates, invalid durations and duplicate IDs', () => {
 const a=workout('a','2026-12-24',20,80);
 assert.deepEqual(dailyActivity([a,a,workout('b','2026-12-24',15),workout('c','2026-12-23',40,200),workout('d','2026-12-24',NaN)],'2026-12-24'),{count:2,minutes:35,calories:80,energyCount:1});
});
test('missing energy differs from recorded zero', () => {
 assert.equal(dailyActivity([workout('a','2026-12-24',10)],'2026-12-24').calories,null);
 assert.equal(dailyActivity([workout('a','2026-12-24',10,0)],'2026-12-24').calories,0);
});
test('hydration ignores duplicate IDs and invalid amounts', () => {
 const a={id:'a',amountMl:250,timestamp:'2026-12-24'};
 assert.equal(dailyHydration([a,a,{...a,id:'b',amountMl:500},{...a,id:'c',amountMl:Infinity},{...a,id:'d',amountMl:-10}]),750);
 assert.equal(dailyHydration([]),0);
});

test('weekly records exclude duplicates, invalid durations and outside dates', () => {
 const a=workout('a','2026-12-21',20);
 const b=workout('b','2026-12-27',30);
 const dates=['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27'];
 assert.deepEqual(validWorkouts([a,a,b,workout('c','2026-12-20',20),workout('d','2026-12-28',20),workout('e','2026-12-24',0),workout('f','2026-12-24',Infinity)],dates).map(w=>w.id),['a','b']);
});
