"use client";
import { useId } from "react";
import { motion } from "motion/react";
/** One individually illustrated cherry. Leaves, stem and outline never change; only the fruit fills. */
export function Cherry({ n, done, label, onToggle, size = 64 }: { n: number; done: boolean; label: string; onToggle: () => void; size?: number }) {
  const id = useId();
  return (
    <button className="cherry-btn" aria-pressed={done} aria-label={`${label} ${n}${done ? ", completed" : ""}`} onClick={onToggle} style={{ width: "100%", maxWidth: size + 20 }}>
      <svg viewBox="0 0 64 76" width="100%" role="img" aria-hidden>
        <defs>
          <radialGradient id={`g${id}`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#E85A62" /><stop offset=".45" stopColor="#B81F2B" /><stop offset="1" stopColor="#7A1219" /></radialGradient>
        </defs>
        <path d="M32 22 C32 12 38 6 46 4" stroke="#5B7334" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M46 4 C54 2 60 8 62 14 C54 16 48 12 46 4Z" fill="#6B8A3C" stroke="#46591F" strokeWidth="1.2" />
        <path d="M44 6 C38 0 28 0 22 6 C28 12 38 12 44 6Z" fill="#7C9A45" stroke="#46591F" strokeWidth="1.2" />
        <circle cx="32" cy="46" r="23" fill="#FFFDFB" />
        <motion.circle cx="32" cy="46" r="23" fill={`url(#g${id})`} initial={false} animate={{ scale: done ? 1 : .2, opacity: done ? 1 : 0 }} transition={{ type: "spring", stiffness: 320, damping: 18 }} style={{ transformOrigin: "32px 46px" }} />
        <circle cx="32" cy="46" r="23" fill="none" stroke="#7A1219" strokeWidth="2" />
        <motion.ellipse cx="23" cy="36" rx="5" ry="3.2" fill="#fff" initial={false} animate={{ opacity: done ? .55 : 0 }} transform="rotate(-30 23 36)" />
        <text x="32" y="52" textAnchor="middle" fontFamily="var(--font-ui)" fontWeight="800" fontSize={n > 99 ? 14 : 18} fill={done ? "#fff" : "#9E1B24"}>{n}</text>
      </svg>
    </button>
  );
}
