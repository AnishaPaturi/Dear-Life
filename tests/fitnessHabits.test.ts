import test from 'node:test';
import assert from 'node:assert/strict';
import { fitnessHabitProgress, habitProgress, habitProgressLogs } from '../src/lib/fitnessHabits';
import type { Habit, WorkoutSession, PlannerState } from '../src/types/planner';
const date='2026-12-24';
const habit: Habit={id:'h',name:'Movement',category:'Body',icon:'sparkles',color:'#A62435',frequency:'daily',targetCount:30,archived:false,createdAt:date,fitnessRule:{metric:'minutes'}};
const workout=(id:string,durationMinutes:number,type:WorkoutSession['type']='walk',day=date):WorkoutSession=>({id,date:day,durationMinutes,type,title:type,effort:3,notes:'',exercises:[],createdAt:day+'T12:00:00Z'});
test('minutes ignore duplicate IDs, invalid durations and other dates',()=>{
 const a=workout('a',20);
 assert.equal(fitnessHabitProgress(habit,[a,a,workout('b',10),workout('c',0),workout('d',NaN),workout('e',40,'walk','2026-12-23')],date),30);
});
test('activity-specific session counts',()=>{
 assert.equal(fitnessHabitProgress({...habit,fitnessRule:{metric:'sessions',activity:'walk'}},[workout('a',20),workout('b',30,'strength')],date),1);
});
test('edited and deleted workouts recalculate progress',()=>{
 assert.equal(fitnessHabitProgress(habit,[workout('a',30)],date),30);
 assert.equal(fitnessHabitProgress(habit,[workout('a',12)],date),12);
 assert.equal(fitnessHabitProgress(habit,[],date),0);
});
test('manual and Booklynn rules retain stored progress',()=>{
 const manual={...habit,id:'manual',fitnessRule:undefined};
 const reading:Habit={...habit,id:'reading',integrationRule:{providerId:'booklynn',enabled:true,condition:'minutes',threshold:20}};
 const state={habits:[habit,manual,reading],workouts:[workout('a',15)],habitLogs:{[date]:{h:99,manual:2,reading:1}}} satisfies Pick<PlannerState, 'habits' | 'workouts' | 'habitLogs'>;
 assert.equal(habitProgress(state,habit,date),15);
 assert.deepEqual(habitProgressLogs(state,date),{h:15,manual:2,reading:1});
});
test('disabled Booklynn rule does not suppress Fitness progress',()=>{
 const linked:Habit={...habit,integrationRule:{providerId:'booklynn',enabled:false,condition:'minutes',threshold:20}};
 assert.equal(fitnessHabitProgress(linked,[workout('a',15)],date),15);
});
