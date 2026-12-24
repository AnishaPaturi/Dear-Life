import type { PlannerState } from '../types/planner';
import { toLocalDateKey, occursOnDate, isHabitDueOnDate } from '../utils/dates';
import { validWorkouts } from './dailyWellness';
export function nativeReminderPlan(state:PlannerState,account:string,now:Date) {
 const items:{id:string;body:string;at:Date}[]=[];
 const add=(id:string,body:string,time:string|undefined,day:string)=>{
  if(!time||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return;
  const at=new Date(day+'T'+time+':00');
  if(at>now)items.push({id:'dl:'+account+':'+id+':'+day,body,at});
 };
 for(let offset=0;offset<7;offset++){
  const d=new Date(now);d.setDate(d.getDate()+offset);
  const date=toLocalDateKey(d);
  if(state.settings.reminders.tasks)for(const task of state.tasks)if(!task.archived&&!task.completed&&occursOnDate(task.dueDate,date,task.recurring))add('task:'+task.id,'You have a planned task waiting.',task.scheduledTime,date);
  const plan=state.fitnessPlan?.find(p=>p.dayIndex===(d.getDay()+6)%7);
  if(state.fitnessSettings?.reminder?.enabled&&plan&&plan.type!=='rest'&&plan.targetMinutes>0&&!validWorkouts(state.workouts??[],[date]).length)add('fitness','A little movement for yourself today.',state.fitnessSettings.reminder.time,date);
  if(state.settings.reminders.habits)for(const h of state.habits)if(!h.archived&&isHabitDueOnDate(h.frequency,date,h.customDays)&&(state.habitLogs[date]?.[h.id]??0)<h.targetCount)add('habit:'+h.id,'A little time for your daily habit.',h.reminderTime,date);
 }
 return items.sort((a,b)=>a.at.getTime()-b.at.getTime()||a.id.localeCompare(b.id)).slice(0,48);
}
