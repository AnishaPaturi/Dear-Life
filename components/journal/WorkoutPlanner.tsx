'use client';
import {useRef,useState} from 'react';
import {usePersisted,uid} from '@/lib/db';
import {useJournalYear} from '@/lib/journal-year';
const routines=[
 ['7-Day Belly Workout Challenge','Crunches','Plank','Leg raises','Mountain climbers','Bicycle crunches','Side plank','Standing knee raises','Flutter kicks','Side leg raises','Glute bridge','Standing oblique crunches'],
 ['Inner Thigh Workout','Side-lying leg raises','Inner thigh pulses','Sumo squats','Side lunges','Pillow squeeze','Fire hydrants','Glute bridges','Lateral lunges','Standing leg crosses','Seated butterfly','Side-lying leg circles','Clamshells'],
 ['At Home Glute Routine','Glute bridge','Hip thrust','Donkey kick','Fire hydrant','Sumo squat','Curtsy lunge','Step up','Single leg glute bridge','Side leg raise','Bulgarian split squat','Booty pulses','Wall sit'],
 ['Arm Day','Plank up-down','Plank row','Forearm plank reach out','One knee push-ups','Bodyweight triceps dip','Plank with spinal rotation','Knee push-ups with a clap'],
 ['Lower Belly Workout','Leg raises','Reverse crunches','Flutter kicks','Heel touches','Plank','Mountain climbers','Lying knee tucks']
];
const areas=['Core','Inner thighs','Glutes','Arms & upper body','Lower abs'];
type Exercise={id:string;name:string;sets:number;amount:number;unit:string;done:boolean};
type Day={focus:number;exercises:Exercise[]};
const empty:Day={focus:0,exercises:[]};
export function WorkoutPlanner({month, date, setDate}:{month:number;date:string;setDate:(date:string)=>void}){
 const year=useJournalYear(); const [slide,setSlide]=useState(0); const start=useRef<number|null>(null);
 const prefix=`${year}-${String(month+1).padStart(2,"0")}`;
 const last=new Date(year,month+1,0).getDate();
 const [days,setDays,ready]=usePersisted<Record<string,Day>>('fitness:workouts:v1',{});
 const day=days[date]??empty;
 const update=(fn:(d:Day)=>Day)=>setDays(old=>({...old,[date]:fn(old[date]??empty)}));
 const turn=(n:number)=>setSlide(s=>(s+n+routines.length)%routines.length);
 const patch=(id:string,p:Partial<Exercise>)=>update(d=>({...d,exercises:d.exercises.map(e=>e.id===id?{...e,...p}:e)}));
 return <>
 <section className="module"><div className="planner-card"><span className="pill-header">Workout collection</span>
 <h2 className="cherry-title" style={{fontSize:'1.6rem'}}>{routines[slide][0]}</h2>
 <div onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{if(start.current!==null){const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>50)turn(dx<0?1:-1);start.current=null;}}}>
 <img src={`/art/workouts/${slide}.webp`} alt={routines[slide][0]+' illustrated exercise reference'} style={{display:'block',width:'100%',maxWidth:680,height:'auto',margin:'auto',borderRadius:12,touchAction:'pan-y'}}/>
 </div><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginTop:12}}><button className="btn ghost" onClick={()=>turn(-1)}>← Previous</button><span aria-live="polite">{slide+1} / {routines.length}</span><button className="btn" onClick={()=>turn(1)}>Next →</button></div>
 <p className="saved">Choose comfortable exercises and rest as needed. These illustrations are exercise references, not promises of targeted fat loss or rapid body changes. Stop if you feel pain.</p></div></section>
 <section className="module"><div className="planner-card"><span className="pill-header">Today's workout</span><fieldset disabled={!ready} style={{border:0,padding:0,minWidth:0}}>
 <label className="field"><span>Workout date</span><input type="date" min={`${prefix}-01`} max={`${prefix}-${last}`} value={date} onChange={e=>{if(e.target.value.startsWith(`${prefix}-`) && e.target.value>=`${prefix}-01` && e.target.value<=`${prefix}-${last}`)setDate(e.target.value)}}/></label>
 <label className="field"><span>Focus area</span><select value={day.focus} onChange={e=>{const focus=+e.target.value;update(d=>({...d,focus}));setSlide(focus)}}>{areas.map((a,i)=><option key={a} value={i}>{a}</option>)}</select></label>
 <p className="cherry-subtitle">Choose exercises for your day</p><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{routines[day.focus].slice(1).map(name=><button key={name} className="chip" disabled={day.exercises.some(e=>e.name===name)} onClick={()=>update(d=>({...d,exercises:[...d.exercises,{id:uid(),name,sets:1,amount:10,unit:'reps',done:false}]}))}>+ {name}</button>)}</div>
 <p aria-live="polite">{day.exercises.filter(e=>e.done).length} of {day.exercises.length} completed</p>
 {day.exercises.map(e=><div key={e.id} style={{borderTop:'1px solid var(--border-subtle)',padding:'12px 0'}}><label className="ruled-item"><input type="checkbox" checked={e.done} onChange={v=>patch(e.id,{done:v.target.checked})}/><strong>{e.name}</strong></label><div style={{display:'flex',flexWrap:'wrap',gap:10,alignItems:'end'}}><label className="field"><span>Sets</span><input style={{width:80}} type="number" min={1} value={e.sets} onChange={v=>patch(e.id,{sets:Math.max(1,+v.target.value||1)})}/></label><label className="field"><span>Amount</span><input style={{width:90}} type="number" min={1} value={e.amount} onChange={v=>patch(e.id,{amount:Math.max(1,+v.target.value||1)})}/></label><label className="field"><span>Unit</span><select value={e.unit} onChange={v=>patch(e.id,{unit:v.target.value})}><option>reps</option><option>seconds</option><option>minutes</option></select></label><button className="chip" onClick={()=>update(d=>({...d,exercises:d.exercises.filter(x=>x.id!==e.id)}))}>Remove</button></div></div>)}
 <p className="saved">Changes are saved locally for this date and annual journal.</p></fieldset></div></section></>;
}
