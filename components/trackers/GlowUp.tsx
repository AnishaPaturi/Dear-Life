"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { usePersisted } from "@/lib/db";
import { useJournalYear } from "@/lib/journal-year";

const HABITS = ["Water", "Skincare", "Healthy food", "Exercise", "Study / focus", "No junk", "Sleep", "Self-love"];
const TARGETS = ["2–3 L", "cleanse + keep it simple", "eat home-made", "20–30 min", "45–60 min", "avoid sugary food", "7.5–9 h", "gratitude + happy"];
type D = { habits: string[]; targets: string[]; cells: Record<string, boolean> };
const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const blank = (): D => ({habits:[...HABITS],targets:[...TARGETS],cells:{}});

function Mark({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <motion.path d="M4 13 C7 15 8 17 9.5 19 C13 12 16 8 21 4" fill="none" stroke="#9E1B24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={(on ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }) as never} transition={{ duration: .35 }} />
    </svg>
  );
}
export function GlowUp() {
  const year = useJournalYear();
  const [month,setMonth] = useState(0);
  const [records,save,ready] = usePersisted<Record<string,D>>("glowup:monthly:v1",{});
  const [hist,setHist] = useState<{id:string;k:string}[]>([]);
  useEffect(()=>{const now=new Date();if(now.getFullYear()===year)setMonth(now.getMonth());},[year]);
  const id = `${year}-${month+1}`;
  const d = records[id] ?? blank();
  const rows = Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>i);
  const set = (u:(x:D)=>D) => save(old=>({...old,[id]:u(old[id]??blank())}));
  const toggle = (r:number,c:number) => {const k=`${r}-${c}`;setHist(h=>[...h,{id,k}]);set(x=>({...x,cells:{...x.cells,[k]:!x.cells[k]}}));};
  const undo = () => {const last=[...hist].reverse().find(h=>h.id===id);if(!last)return;setHist(h=>h.filter((_,i)=>i!==h.lastIndexOf(last)));set(x=>({...x,cells:{...x.cells,[last.k]:!x.cells[last.k]}}));};
  return <>
    <div style={{display:"flex",gap:12,flexWrap:"wrap",alignItems:"end",marginBottom:10}}>
      <button className="btn ghost" disabled={month===0} onClick={()=>setMonth(m=>m-1)} aria-label="Previous month">←</button>
      <label className="field" style={{margin:0}}><span>Sheet {month+1} of 12 · {year}</span><select value={month} onChange={e=>setMonth(Number(e.target.value))}>{months.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
      <button className="btn ghost" disabled={month===11} onClick={()=>setMonth(m=>m+1)} aria-label="Next month">→</button>
      <button className="btn ghost" disabled={!ready||!hist.some(h=>h.id===id)} onClick={undo}>Undo last tap</button>
    </div>
    <fieldset disabled={!ready} style={{border:0,padding:0,margin:0,minWidth:0}}>
          <div style={{ overflowX: "auto" }}>
            <table className="matrix">
              <thead>
                <tr><th scope="col">Daily habits →</th>{d.habits.map((h, c) => <th scope="col" key={c}><input aria-label={`Habit ${c + 1} name`} value={h} onChange={e => set(x => ({ ...x, habits: x.habits.map((v, i) => (i === c ? e.target.value : v)) }))} /></th>)}</tr>
                <tr><th scope="col" style={{ fontWeight: 500, color: "var(--text-muted)" }}>target</th>{d.targets.map((t, c) => <th key={c}><input aria-label={`Target for ${d.habits[c]}`} style={{ fontWeight: 500, textTransform: "none", color: "var(--text-muted)", fontSize: ".62rem" }} value={t} onChange={e => set(x => ({ ...x, targets: x.targets.map((v, i) => (i === c ? e.target.value : v)) }))} /></th>)}</tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r}><td>DAY {r + 1}</td>
                    {d.habits.map((h, c) => (<td key={c}><button aria-pressed={!!d.cells[`${r}-${c}`]} aria-label={`Day ${r + 1}, ${h}${d.cells[`${r}-${c}`] ? ", done" : ""}`} onClick={() => toggle(r, c)}><Mark on={!!d.cells[`${r}-${c}`]} /></button></td>))}
                  </tr>))}
              </tbody>
            </table>
          </div>
    </fieldset>
    <p className="saved">{ready ? "Changes sync when connected; see cloud status." : "Opening your tracker…"}</p>
  </>;
}
