"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNarrow } from "@/lib/db";
import { InstanceTracker } from "./Instances";

type Book = { title?: string; author?: string; done?: boolean; color?: string; notes?: string };
type D = { books: Record<number, Book> };
const COLORS = ["#9E1B24", "#C8323B", "#E7A5AE", "#5B7334", "#B58A3C", "#6B3A2E", "#3C5A7A", "#7A4B8C"];
const SHELVES = 5, PER = 20, SW = 38, SH = 96, GAP = 6, X0 = 56, Y0 = [40, 170, 300, 430, 560];

function Spine({ n, b, onOpen }: { n: number; b: Book; onOpen: () => void }) {
  const i = n - 1, r = Math.floor(i / PER), c = i % PER;
  const x = X0 + c * (SW + GAP), y = Y0[r] + (c % 3 === 0 ? 0 : c % 3 === 1 ? 4 : 8), h = SH - (c % 3) * 4;
  const t = b.title?.trim(); const size = t ? Math.max(7, Math.min(13, (h - 16) / (t.length * .56))) : 0;
  const dark = b.done && b.color ? true : false;
  return (
    <g role="button" tabIndex={0} aria-label={`Book ${n}${t ? `: ${t}` : ", empty"}${b.done ? ", finished" : ""}`} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}>
      <rect x={x} y={y} width={SW} height={h} rx="3" fill="#FFF9F6" />
      <motion.rect x={x} y={y} width={SW} height={h} rx="3" fill={b.color ?? "#9E1B24"} initial={false} animate={{ scaleY: b.done ? 1 : 0, opacity: b.done ? 1 : 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }} style={{ transformOrigin: `${x}px ${y + h}px`, transformBox: "view-box" } as never} />
      <rect x={x} y={y} width={SW} height={h} rx="3" fill="none" stroke="#9E1B24" strokeWidth="1.6" />
      <line x1={x + 4} x2={x + SW - 4} y1={y + 10} y2={y + 10} stroke={dark ? "#fff" : "#DFB8BA"} strokeWidth="1" opacity=".8" />
      <line x1={x + 4} x2={x + SW - 4} y1={y + h - 10} y2={y + h - 10} stroke={dark ? "#fff" : "#DFB8BA"} strokeWidth="1" opacity=".8" />
      {t ? <text transform={`translate(${x + SW / 2 + size * .33},${y + h / 2}) rotate(-90)`} textAnchor="middle" fontSize={size} fontFamily="var(--font-ui)" fontWeight="700" fill={dark ? "#fff" : "#7A1219"}>{t.length > 22 ? t.slice(0, 21) + "…" : t}</text>
        : <text x={x + SW / 2} y={y + h - 14} textAnchor="middle" fontSize="8" fontFamily="var(--font-ui)" fill="#B98A8E">{n}</text>}
      {b.done && <path d={`M${x + SW / 2 - 4} ${y + 18} l4 4 l6 -7`} stroke={dark ? "#fff" : "#9E1B24"} strokeWidth="1.8" fill="none" strokeLinecap="round" />}
    </g>
  );
}

function Editor({ n, b, onChange, onClose }: { n: number; b: Book; onChange: (p: Book) => void; onClose: () => void }) {
  return (
    <motion.div className="modal" role="dialog" aria-modal="true" aria-label={`Edit book ${n}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} onKeyDown={e => e.key === "Escape" && onClose()}>
      <motion.div className="planner-card" onClick={e => e.stopPropagation()} initial={{ scale: .85, rotate: -2, y: 20 }} animate={{ scale: 1, rotate: 0, y: 0 }}>
        <span className="pill-header">Book {n}</span>
        <label className="field"><span>Title</span><input type="text" autoFocus value={b.title ?? ""} onChange={e => onChange({ title: e.target.value })} /></label>
        <label className="field"><span>Author</span><input type="text" value={b.author ?? ""} onChange={e => onChange({ author: e.target.value })} /></label>
        <label className="ruled-item"><input type="checkbox" className="cherry-checkbox" checked={!!b.done} onChange={e => onChange({ done: e.target.checked, color: b.color ?? COLORS[0] })} /> Finished this book</label>
        {b.done && (<div className="field"><span>Spine colour</span>
          <div className="swatches">{COLORS.map(c => <button key={c} aria-label={`Colour ${c}`} aria-pressed={b.color === c} style={{ background: c, outline: b.color === c ? "3px solid var(--gold)" : "none" }} onClick={() => onChange({ color: c })} />)}
            <input type="color" aria-label="Custom colour" value={b.color ?? "#9E1B24"} onChange={e => onChange({ color: e.target.value })} /></div></div>)}
        <label className="field"><span>Notes</span><textarea rows={3} value={b.notes ?? ""} onChange={e => onChange({ notes: e.target.value })} /></label>
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }}>
          <button className="btn ghost" onClick={() => { onChange({ title: "", author: "", done: false, notes: "", color: undefined }); }}>Clear</button>
          <button className="btn" onClick={onClose}>Done</button></div>
      </motion.div>
    </motion.div>
  );
}

export function Bookshelf() {
  const narrow = useNarrow();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <InstanceTracker<D> storeKey="bookshelf" label="Bookshelf" make={() => ({ books: {} })}>
      {(inst, set) => {
        const books = inst.data.books; const finished = Object.values(books).filter(b => b.done).length;
        const change = (n: number, p: Book) => set(d => ({ books: { ...d.books, [n]: { ...d.books[n], ...p } } }));
        return (<>
          <p className="cherry-subtitle" style={{ margin: "0 0 8px" }}>{finished} of 100 books finished</p>
          <div className="shelf-scroll" tabIndex={0} aria-label="Scrollable illustrated bookshelf"><svg viewBox="0 0 1110 690" width="100%" role="group" aria-label="Bookshelf">
            <rect x="14" y="10" width="972" height="660" rx="10" fill="#B07A4A" stroke="#6B3F22" strokeWidth="4" />
            <rect x="32" y="26" width="936" height="628" rx="6" fill="#F4E4D2" />
            {Y0.map((y, i) => <g key={i}><rect x="32" y={y + 108} width="936" height="14" fill="#B07A4A" stroke="#6B3F22" strokeWidth="2" /><rect x="32" y={y + 122} width="936" height="6" fill="#00000012" /></g>)}
            {Array.from({ length: SHELVES * PER }, (_, i) => <Spine key={i} n={i + 1} b={books[i + 1] ?? {}} onOpen={() => setOpen(i + 1)} />)}
            {/* decorations */}
            <g transform="translate(1016 560)"><path d="M0 110 h40 l-6 -34 h-28z" fill="#E7A5AE" stroke="#9E1B24" strokeWidth="2" /><path d="M20 76 C10 50 -2 44 -6 30 M20 76 C22 48 34 40 42 24 M20 76 C20 56 20 40 20 20" stroke="#5B7334" strokeWidth="3" fill="none" /><circle cx="20" cy="16" r="5" fill="#C8323B" /></g>
            <g transform="translate(1030 40)"><ellipse cx="30" cy="52" rx="34" ry="8" fill="#F4E4D2" stroke="#9E1B24" strokeWidth="2" /><path d="M8 20 h44 q0 32 -22 32 q-22 0 -22 -32z" fill="#FFF9F6" stroke="#9E1B24" strokeWidth="2" /><path d="M52 26 q16 2 8 16 q-4 4 -10 2" fill="none" stroke="#9E1B24" strokeWidth="2" /><path d="M20 10 q4 -8 0 -14 M34 10 q4 -8 0 -14" stroke="#C9A24B" strokeWidth="2" fill="none" opacity=".7" /></g>
            <g transform="translate(36 10)"><path d="M0 0 q60 30 20 90" stroke="#5B7334" strokeWidth="3" fill="none" /><circle cx="6" cy="14" r="5" fill="#E7A5AE" /><circle cx="22" cy="50" r="5" fill="#E7A5AE" /></g>
          </svg></div>
          {narrow && <div className="mobile-book-grid">{Array.from({length:100}, (_,i) => <button key={i} className="chip" onClick={() => setOpen(i+1)} aria-label={`Edit book ${i+1}`} style={books[i+1]?.done ? {background:books[i+1].color ?? "#9E1B24",color:"white"} : undefined}>{i+1} {books[i+1]?.title || ""}</button>)}</div>}
          <AnimatePresence>{open && <Editor n={open} b={books[open] ?? {}} onChange={p => change(open, p)} onClose={() => setOpen(null)} />}</AnimatePresence>
        </>);
      }}
    </InstanceTracker>
  );
}
