"use client";
import { motion } from "motion/react";
import { Cherry } from "./Cherry";
import { InstanceTracker } from "./Instances";

type D = { done: number[]; target: number; unit: string };
export function CherryChallenge({ kind, count, title, unit, target }: { kind: string; count: number; title: string; unit: string; target: number }) {
  return (
    <InstanceTracker<D> storeKey={kind} label={title} make={() => ({ done: [], target, unit })}>
      {(inst, set) => {
        const d = inst.data; const total = d.done.length;
        return (<>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "end" }}>
            <label className="field" style={{ margin: 0 }}><span>Daily target ({d.unit})</span><input type="number" min={1} value={d.target} onChange={e => set(x => ({ ...x, target: Math.max(1, +e.target.value || 1) }))} style={{ width: 140 }} /></label>
            {kind === "reading100" && (
              <label className="field" style={{ margin: 0 }}><span>Goal type</span>
                <select value={d.unit} onChange={e => set(x => ({ ...x, unit: e.target.value }))} style={{ padding: ".5em", borderRadius: 10, border: "1.5px solid var(--border-subtle)", background: "var(--bg-canvas)", color: "inherit" }}>
                  {["pages", "chapters", "minutes", "audiobook minutes"].map(u => <option key={u}>{u}</option>)}
                </select></label>)}
            <p className="cherry-subtitle" style={{ margin: 0 }}>{total} of {count} cherries picked</p>
          </div>
          <div className="cherry-grid" style={{ marginTop: 18 }} role="group" aria-label={title}>
            {Array.from({ length: count }, (_, i) => i + 1).map(n => (
              <Cherry key={n} n={n} label={`Day`} done={d.done.includes(n)} onToggle={() => set(x => ({ ...x, done: x.done.includes(n) ? x.done.filter(v => v !== n) : [...x.done, n] }))} />
            ))}
          </div>
          {total === count && <motion.p className="cherry-subtitle" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>Every cherry picked — what a sweet harvest ♡</motion.p>}
        </>);
      }}
    </InstanceTracker>
  );
}
