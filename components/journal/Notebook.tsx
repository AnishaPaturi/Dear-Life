"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { uid, usePersisted } from "@/lib/db";

type Item = { id: string; text: string; done: boolean };
type D = { text: string; items: Item[] };
/** Persistent writing page + checklist. Click the page and it opens into a roomier editor; saved text stays on the page. */
export function Notebook({ slug, heading, showTodo = true }: { slug: string; heading: string; showTodo?: boolean }) {
  const [d, set, ready] = usePersisted<D>(`nb:${slug}`, { text: "", items: [] });
  const [big, setBig] = useState(false); const [draft, setDraft] = useState(""); const [saved, setSaved] = useState(true);
  const add = () => { const t = draft.trim(); if (!t) return; set(x => ({ ...x, items: [...x.items, { id: uid(), text: t, done: false }] })); setDraft(""); };
  return (
    <div className="notebook-grid" style={showTodo ? undefined : {gridTemplateColumns:"1fr"}}> 
      <motion.section layout className="planner-card" style={{ gridColumn: big ? "1 / -1" : undefined }} transition={{ type: "spring", stiffness: 220, damping: 26 }}>
        <span className="pill-header">{heading}</span>
        <div className="ruled" onClick={() => setBig(true)}>
          <textarea aria-label={`${heading} writing page`} placeholder="Write here…" value={d.text} rows={big ? 14 : 6} disabled={!ready}
            onFocus={() => setBig(true)} onChange={e => { setSaved(false); set(x => ({ ...x, text: e.target.value })); setTimeout(() => setSaved(true), 450); }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="saved" aria-live="polite">{saved ? "saved ♡" : "saving…"}</span>
          {big && <button className="btn ghost" onClick={() => setBig(false)}>Close page</button>}
        </div>
      </motion.section>
      {showTodo && <section className="planner-card planner-card--tinted">
        <span className="pill-header">To do</span>
        {d.items.length === 0 && <p className="saved">Nothing yet — add your first little task.</p>}
        {d.items.map(i => (
          <label key={i.id} className="ruled-item"><input type="checkbox" className="cherry-checkbox" checked={i.done} onChange={() => set(x => ({ ...x, items: x.items.map(y => (y.id === i.id ? { ...y, done: !y.done } : y)) }))} />
            <span style={{ flex: 1, textDecoration: i.done ? "line-through" : "none", opacity: i.done ? .6 : 1 }}>{i.text}</span>
            <button className="chip" aria-label={`Remove ${i.text}`} onClick={e => { e.preventDefault(); set(x => ({ ...x, items: x.items.filter(y => y.id !== i.id) })); }}>×</button></label>
        ))}
        <div className="ruled-item"><input aria-label="New task" style={{ flex: 1, border: 0, background: "transparent", font: "inherit", color: "inherit", outline: "none" }} placeholder="add a task…" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} /><button className="btn" onClick={add}>Add</button></div>
      </section>}
    </div>
  );
}
