"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { get, set } from "idb-keyval";

export function applyTheme(t: "day" | "night") { document.documentElement.dataset.theme = t; }
export function ThemeBoot() {
  useEffect(() => {
    get<string>("theme").then(t => applyTheme(t === "night" ? "night" : "day")).catch(() => {});
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

export function Lamp() {
  const [night, setNight] = useState(false);
  const y = useMotionValue(0); const sway = useMotionValue(0);
  const cordH = useTransform(y, v => 70 + v);
  const fired = useRef(false);
  useEffect(() => { get<string>("theme").then(t => setNight(t === "night")).catch(() => {}); }, []);
  const toggle = useCallback(() => {
    setNight(n => { const v = !n; applyTheme(v ? "night" : "day"); set("theme", v ? "night" : "day").catch(() => {}); return v; });
    animate(sway, [0, 7, -5, 3, 0], { duration: 1.4 });
  }, [sway]);
  return (
    <div className="lamp-layer"><div className="lamp">
      <motion.svg viewBox="0 0 84 190" width="84" style={{ rotate: sway, transformOrigin: "42px 0" }} aria-hidden>
        <rect x="40" y="0" width="4" height="22" fill="#B58A3C" />
        <path d="M12 74 Q14 36 42 28 Q70 36 72 74 Z" fill={night ? "#FFE2A8" : "#F9E6E1"} stroke="#9E1B24" strokeWidth="2.5" />
        <path d="M10 74 H74" stroke="#9E1B24" strokeWidth="5" strokeLinecap="round" />
        <circle cx="42" cy="26" r="6" fill="#C9A24B" />
        <path d="M26 74 L30 40 M42 74 V30 M58 74 L54 40" stroke="#E7A5AE" strokeWidth="5" opacity=".7" />
        {night && <ellipse cx="42" cy="88" rx="34" ry="12" fill="#FFD27A" opacity=".35" />}
      </motion.svg>
      <motion.div aria-hidden style={{ position: "absolute", top: 72, left: 47, width: 2, height: cordH, background: "#C9A24B" }} />
      <motion.div className="cord-handle" style={{ top: 66, y }} drag="y" dragConstraints={{ top: 0, bottom: 80 }} dragElastic={0.1} dragMomentum={false}
        onDrag={(_, i) => { if (i.offset.y > 50 && !fired.current) { fired.current = true; toggle(); } }}
        onDragEnd={() => { fired.current = false; animate(y, 0, { type: "spring", stiffness: 380, damping: 14 }); }}>
        <svg viewBox="0 0 22 22" width="22" height="22"><circle cx="11" cy="12" r="8" fill="#C8323B" stroke="#7A1219" strokeWidth="1.5" /><circle cx="8" cy="9" r="2" fill="#fff" opacity=".7" /><path d="M11 4 q3 -4 6 -3" stroke="#5B7334" strokeWidth="2" fill="none" /></svg>
      </motion.div>
      <button className="sw" role="switch" aria-checked={night} aria-label="Lamp — toggle day and night" onClick={toggle} style={{ position: "absolute", top: 0, left: 12, width: 72, height: 90, opacity: 0, border: 0, padding: 0, background: "none" }} />
    </div></div>
  );
}
