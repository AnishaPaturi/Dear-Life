'use client';
import {useEffect,useState} from 'react';
import {useJournalYear} from '@/lib/journal-year';
import {usePersisted} from '@/lib/db';
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const routines=['Morning Routine','Work / Study','Meals','Home & Chores','Exercise / Movement','Personal Time','Night Routine'];
const habits=['Drink Water','Keep Home Tidy','Clean a Space','Care for Plants','Sleep on Time','Self-Care'];
export function HomeRoutine(){
 const year=useJournalYear(),[date,D]=useState(`${year}-01-01`),[all,set,ready]=usePersisted<Record<string,string>>('home-routine:v1',{}),[edit,E]=useState<{key:string;label:string}|null>(null);
 useEffect(()=>{const n=new Date();if(n.getFullYear()===year)D(iso(n))},[year]);
 const current=new Date(date+'T12:00:00'), monday=new Date(current);monday.setDate(current.getDate()-(current.getDay()+6)%7);const week=iso(monday);const dayKey=(i:number)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return iso(d)};
 const put=(k:string,v:string)=>set(old=>({...old,[k]:v}));
 const pos=(x:number,y:number,w:number,h:number):React.CSSProperties=>({position:'absolute',left:`${x/1024*100}%`,top:`${y/1449*100}%`,width:`${w/1024*100}%`,height:`${h/1449*100}%`});
 const check=(k:string,label:string,x:number,y:number,w=24,h=24)=><button key={k} disabled={!ready} aria-label={label} aria-pressed={all[k]==='1'} onClick={()=>put(k,all[k]==='1'?'':'1')} style={{...pos(x,y,w,h),background:'transparent',border:0,padding:0,color:'#9e1b24',fontWeight:900,fontSize:'clamp(9px,1.8vw,22px)',lineHeight:1}}>{all[k]==='1'?'✓':''}</button>;
 const text=(k:string,label:string,x:number,y:number,w:number,h:number)=><button key={k} disabled={!ready} aria-label={`Edit ${label}`} onClick={()=>E({key:k,label})} style={{...pos(x,y,w,h),background:'transparent',border:0,padding:0,textAlign:'left',whiteSpace:'pre-wrap',overflow:'hidden',overflowWrap:'anywhere',display:'flex',alignItems:'flex-start',color:'#3a1518',fontSize:'clamp(8px,1.4vw,17px)'}}>{all[k]||''}</button>;
 return <section className="module"><div className="planner-period"><label>Date <input type="date" min={`${year}-01-01`} max={`${year}-12-31`} value={date} onChange={e=>{if(e.target.value.startsWith(`${year}-`)){D(e.target.value);E(null)}}}/></label><span>Week of {week}</span></div><div style={{position:'relative',width:'100%',maxWidth:1024,margin:'auto',aspectRatio:'1024 / 1449'}}><img src="/art/home-routine.webp" alt="Home and Routine illustrated weekly planner" style={{width:'100%',height:'100%',display:'block'}}/><span style={{...pos(818,50,174,31),background:'#fdf5ef',textAlign:'center',color:'#7a1219',fontSize:'clamp(9px,1.5vw,18px)'}}>{date.split('-').reverse().join('/')}</span>
 {['Clean & declutter','Organize spaces','Laundry','Restock essentials','Home maintenance','Custom task'].map((s,i)=>check(`${date}:focus:${i}`,s,36,430+i*40))}{text(`${date}:custom`,'Custom task',80,630,210,30)}
 {routines.map((s,i)=>check(`${date}:routine:${i}`,s,596,425+i*39.5))}
 {[0,1,2,4,5,6].flatMap((r,i)=>Array.from({length:7},(_,j)=>check(`${dayKey(j)}:routine:${r}`,`${dayKey(j)} ${routines[r]}`,754+j*36,461+i*40,24,24)))}
 {['Bedroom','Study / Office','Kitchen','Living Room','Bathroom','Other'].map((s,i)=>check(`${date}:room:${i}`,s,37,798+i*39.5))}{text(`${date}:other`,'Other room',145,995,135,30)}
 {Array.from({length:7},(_,i)=>text(`${dayKey(i)}:plan`,`Home plan ${dayKey(i)}`,390,793+i*35,209,34))}
 {habits.flatMap((s,i)=>Array.from({length:7},(_,j)=>check(`${dayKey(j)}:habit:${i}`,`${dayKey(j)} ${s}`,799+j*30,826+i*37,23,23)))}
 {Array.from({length:3},(_,i)=>text(`${week}:homegoal:${i}`,`Home goal ${i+1}`,68,1150+i*60,222,55))}{Array.from({length:3},(_,i)=>text(`${week}:routinegoal:${i}`,`Routine goal ${i+1}`,380,1150+i*60,235,55))}{text(`${week}:notes`,'Notes & Ideas',670,1145,325,175)}
 </div><p className="saved">{ready?'Changes sync when connected; see cloud status.':'Loading…'}</p>{edit&&<div role="dialog" aria-modal="true" aria-label={edit.label} onKeyDown={e=>{if(e.key==='Escape')E(null)}} style={{position:'fixed',inset:0,zIndex:1000,background:'#3a151880',display:'grid',placeItems:'center',padding:16}}><div className="planner-card" style={{width:'min(100%,550px)',padding:24,background:'#fdfbf9'}}><h2>{edit.label}</h2><textarea autoFocus rows={5} aria-label={edit.label} style={{width:'100%',font:'inherit'}} value={all[edit.key]||''} onChange={e=>put(edit.key,e.target.value)}/><button className="btn" onClick={()=>E(null)}>Done</button></div></div>}</section>
}
