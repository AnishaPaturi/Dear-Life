'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';
import type {CSSProperties} from 'react';
export default function Journey(){
 const router=useRouter(); const [end,setEnd]=useState(2036); const [selected,setSelected]=useState<number|null>(null);
 useEffect(()=>{setEnd(Math.max(2036,new Date().getFullYear()+5));},[]);
 useEffect(()=>{if(selected===null)return; const timer=window.setTimeout(()=>router.push(`/journal/year/${selected}`),6800);return()=>window.clearTimeout(timer);},[selected,router]);
 const open=(year:number)=>{if(selected===null){setSelected(year);router.prefetch(`/journal/year/${year}`);}};
 return <main className="journey-world journey-reference-world">
 <div className="journey-reference" aria-label="Your Journey — Every year, a new chapter of your beautiful life">
 <picture><source media="(max-width: 760px)" srcSet="/art/journey-mobile.webp"/><img src="/art/journey-reference.webp" alt="Illustrated Your Journey bookshelf with ten annual journals" draggable={false}/></picture>
 {Array.from({length:10},(_,i)=><button key={i} className="journey-hotspot" style={{'--mobile-x':`${34.7+(i%2)*17.1}%`,'--mobile-y':`${27.1+Math.floor(i/2)*12.32}%`,left:`${33.7+(i%5)*6.64}%`,top:`${33.1+Math.floor(i/5)*28.6}%`,width:'6.1%',height:'25.5%'} as CSSProperties} aria-label={`Open ${2027+i} journal`} disabled={selected!==null} onClick={()=>open(2027+i)}/>)}
 <button className="journey-more-hotspot" aria-label="More years" disabled={selected!==null} onClick={()=>setEnd(n=>Math.min(9999,n+5))}/>
 <button className="journey-mobile-signout" aria-label="Sign out" disabled={selected!==null} onClick={async()=>{const {error}=await supabase!.auth.signOut();if(error)alert(error.message);else router.replace('/login');}}/>
 </div>
 {end>2036&&<><div className="journey-shelf" aria-label="Additional annual journals">{Array.from({length:Math.ceil((end-2036)/5)},(_,r)=><div className="journey-row" key={r}>{Array.from({length:Math.min(5,end-2036-r*5)},(_,i)=>{const y=2037+r*5+i;return <button key={y} className={`journey-spine spine-${(y-2027)%5}`} disabled={selected!==null} onClick={()=>open(y)}><span>❦</span><strong>{y}</strong><span>Dear Life,</span><span>♡</span></button>})}</div>)}</div><button className="journey-more" onClick={()=>setEnd(n=>Math.min(9999,n+5))}>+ More years</button></>}
 {selected!==null&&<div className="cinematic-opening" role="status" aria-label={`Opening ${selected} journal`}>
 <div className="cinematic-stars" aria-hidden="true">{Array.from({length:48},(_,i)=><i key={i} style={{'--sx':`${(i*37)%100}%`,'--sy':`${(i*61)%100}%`,'--delay':`${(i%9)*.23}s`} as CSSProperties}>✦</i>)}</div>
 <div className="cinematic-book" style={{'--book-color':['#9e1b24','#b96e78','#5b7334','#7a1219','#a98a51'][(selected-2027)%5]} as CSSProperties}>
 <div className="cinematic-back"/><div className="cinematic-left"><span>❦ 🍒 ❦</span><em>Dear Life,</em><strong>{selected}</strong><span>My Little Life Journal</span></div><div className="cinematic-right"><span>❦</span><em>My Little Life Journal</em><span>Every year, a new chapter.</span></div>
 {[0,1,2,3,4].map(i=><div className="cinematic-leaf" key={i} style={{animationDelay:`${2.5+i*.48}s`,zIndex:10-i}}><div>❦<br/>♡<br/>🍒</div><div>Dear Life,<br/>{selected}</div></div>)}
 <div className="cinematic-cover"><div><span>❦</span><em>Dear Life,</em><strong>{selected}</strong><span>♡</span></div><div>❦ 🍒 ❦</div></div>
 </div><p className="cinematic-caption">Opening your {selected} journal…</p><button className="cinematic-skip" onClick={()=>router.push(`/journal/year/${selected}`)}>Skip animation</button></div>}
 </main>;
}
