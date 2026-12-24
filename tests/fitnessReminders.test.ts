import test from 'node:test';
import assert from 'node:assert/strict';
import { dueFitnessReminder } from '../src/lib/fitnessReminders';
import type { PlannerState, WorkoutSession } from '../src/types/planner';
const state: Pick<PlannerState,'fitnessSettings'|'fitnessPlan'|'workouts'> = {
 fitnessSettings:{dailyActiveMinutesGoal:45,dailyStepsGoal:8000,weeklyWorkoutsGoal:5,weightUnit:'kg',distanceUnit:'km',reminder:{enabled:true,time:'07:00'}},
 fitnessPlan:[{dayIndex:3,type:'walk',label:'Walk',focus:'Movement',targetMinutes:30}],
 workouts:[],
};
const at=(h:number,m:number,day=24)=>new Date(2026,11,day,h,m);
test('local reminder window includes start and excludes end',()=>{
 assert.equal(dueFitnessReminder(state,at(6,59)),null);
 assert.equal(dueFitnessReminder(state,at(7,0)),'2026-12-24');
 assert.equal(dueFitnessReminder(state,at(7,59)),'2026-12-24');
 assert.equal(dueFitnessReminder(state,at(8,0)),null);
});
test('disabled missing and malformed preferences never notify',()=>{
 for(const reminder of [undefined,{enabled:false,time:'07:00'},{enabled:true,time:'25:00'}]){
  assert.equal(dueFitnessReminder({...state,fitnessSettings:{...state.fitnessSettings!,reminder}},at(7,0)),null);
 }
});
test('rest days and missing plan never notify',()=>{
 assert.equal(dueFitnessReminder(state,at(7,0,25)),null);
 assert.equal(dueFitnessReminder({...state,fitnessPlan:[]},at(7,0)),null);
 assert.equal(dueFitnessReminder({...state,fitnessPlan:[{dayIndex:3,type:'rest',label:'Rest',focus:'Recovery',targetMinutes:0}]},at(7,0)),null);
});
test('valid completed workout suppresses reminder but invalid or other-day record does not',()=>{
 const workout:WorkoutSession={id:'w',date:'2026-12-24',durationMinutes:20,type:'walk',title:'Walk',effort:3,notes:'',exercises:[],createdAt:'2026-12-24T06:00:00Z'};
 assert.equal(dueFitnessReminder({...state,workouts:[workout]},at(7,0)),null);
 assert.equal(dueFitnessReminder({...state,workouts:[{...workout,durationMinutes:0}]},at(7,0)),'2026-12-24');
 assert.equal(dueFitnessReminder({...state,workouts:[{...workout,date:'2026-12-23'}]},at(7,0)),'2026-12-24');
});
