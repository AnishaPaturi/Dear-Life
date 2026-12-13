'use client';
import {useEffect,useState} from 'react';
import {useJournalYear} from '@/lib/journal-year';
import {usePersisted} from '@/lib/db';
import {Cherry} from '@/components/trackers/Cherry';
import {WorkoutPlanner} from './WorkoutPlanner';
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
export function MonthlyFitness(){
 const year=useJournalYear();
 const [month,setMonth]=useState(0);
 const [selectedDay,setSelectedDay]=useState(1);
 const [completed,setCompleted,ready]=usePersisted<Record<string,boolean>>('fitness:exercised:v1',{});
 useEffect(()=>{const now=new Date();if(now.getFullYear()===year){setMonth(now.getMonth());setSelectedDay(now.getDate());}},[year]);
 const prefix=`${year}-${String(month+1).padStart(2,'0')}`;
 const count=new Date(year,month+1,0).getDate();
 const key=(day:number)=>`${prefix}-${String(day).padStart(2,'0')}`;
 const total=Array.from({length:count},(_,i)=>i+1).filter(day=>completed[key(day)]).length;
 const changeMonth=(m:number)=>{setMonth(m);setSelectedDay(1);};
 return <>
 <section className="module"><div className="planner-card"><span className="pill-header">Exercised Today</span>
 <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
 <button className="btn ghost" disabled={month===0} onClick={()=>changeMonth(month-1)} aria-label="Previous month">←</button>
 <label className="field" style={{margin:0}}><span>Fitness &amp; Wellness sheet {month+1} of 12 · {year}</span><select value={month} onChange={e=>changeMonth(Number(e.target.value))}>{months.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
 <button className="btn ghost" disabled={month===11} onClick={()=>changeMonth(month+1)} aria-label="Next month">→</button></div>
 <p className="cherry-subtitle">Tap a cherry for each day you exercised. Tap again to undo. Rest days are welcome.</p>
 <p aria-live="polite">{total} of {count} days exercised</p>
 <fieldset disabled={!ready} style={{border:0,padding:0,minWidth:0,margin:0}}><div className="cherry-grid" role="group" aria-label={`${months[month]} ${year} exercise tracker`}>
 {Array.from({length:count},(_,i)=>i+1).map(day=><Cherry key={key(day)} n={day} label={`${months[month]} ${year}, day`} done={!!completed[key(day)]} onToggle={()=>{setSelectedDay(day);setCompleted(old=>({...old,[key(day)]:!old[key(day)]}));}}/>)}
 </div></fieldset><p className="saved">{ready?'Changes sync when connected; see cloud status.':'Opening your tracker…'}</p></div></section>
 <WorkoutPlanner month={month} date={key(selectedDay)} setDate={date=>setSelectedDay(Number(date.slice(-2)))}/>
 </>;
}
