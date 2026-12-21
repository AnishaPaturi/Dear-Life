"use client";
import {ReadingWidget} from "@/components/Reading";
import { useState, useRef } from 'react';
import Link from 'next/link';
import {useJournalYear,journalPath} from '@/lib/journal-year';
import { CHAPTERS } from '@/lib/chapters';
export default function Contents(){
 const year=useJournalYear();
 const perPage=Math.ceil(CHAPTERS.length/2);
 const [side,setSide]=useState(0); const start=useRef<{x:number;y:number}|null>(null); const swiped=useRef(false);
 return <main className="stage contents-stage index30-stage"><div className="index30-book" onPointerDown={e=>{start.current={x:e.clientX,y:e.clientY};swiped.current=false;}} onPointerCancel={()=>{start.current=null;}} onPointerUp={e=>{const p=start.current;start.current=null;if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){swiped.current=true;setSide(dx<0?1:0);}}} onClickCapture={e=>{if(swiped.current){e.preventDefault();e.stopPropagation();swiped.current=false;}}}>
 {[0,1].map(p=><section key={p} className={`index30-page ${p===side?'index30-active':''}`} aria-label={`Contents page ${p+1}`}>
 <button className={`index30-turn turn-${p}`} aria-label={p===0?'Next contents page':'Previous contents page'} onClick={()=>setSide(1-p)}/>
 <header><span aria-hidden="true">❦ 🍒 ❦</span><h1>My Little Life Journal</h1><p className="contents-year">{year}</p><span className="index30-pill">CONTENTS</span></header>
 <ol start={p*perPage+1}>{CHAPTERS.slice(p*perPage,(p+1)*perPage).map(c=><li key={c.slug}><Link href={journalPath(year,c.slug)}><span>{String(c.n).padStart(2,'0')}</span><span>{c.title}</span><i aria-hidden="true"/></Link></li>)}</ol>
 <footer>{p===0?'Small steps every day…':'…big changes ahead ♡'}</footer>
 </section>)}
 </div><ReadingWidget/></main>;
}
