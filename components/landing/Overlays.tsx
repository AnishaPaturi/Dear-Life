"use client";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useEffect, useState } from "react";
import { LAND, FLAMES, SPARKLES, STEAM, TITLE_RECT } from "@/lib/landing-art";
const px = (x: number) => `${(x / LAND.W) * 100}%`, py = (y: number) => `${(y / LAND.H) * 100}%`;

export function Atmosphere() {
  const preference = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = !mounted || preference;
  const petals = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: (i * 311 + 140) % LAND.W, d: 16 + (i % 4) * 4, delay: i * 2.1, sway: 60 + (i % 3) * 30 })), []);
  return (
    <>
      <motion.div className="fx shimmer" style={{ left: px(TITLE_RECT.x), top: py(TITLE_RECT.y), width: px(TITLE_RECT.w), height: py(TITLE_RECT.h) }}
        animate={reduce ? undefined : { backgroundPositionX: ["150%", "-50%"], opacity: [0, .8, 0] }} transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 7, ease: "easeInOut" }} />
      {FLAMES.map(([x, y, s], i) => (
        <motion.div key={i} className="flame" style={{ left: px(x), top: py(y), scale: s }}
          animate={reduce ? undefined : { scaleY: [1, 1.14, .93, 1.07, 1], scaleX: [1, .9, 1.04, .95, 1], rotate: [-2, 2, -1, 3, -2], opacity: [.85, 1, .8, 1, .85] }}
          transition={{ duration: 2.4 + i * .5, repeat: Infinity, ease: "easeInOut", delay: i * .4 }} />
      ))}
      {[0, 1, 2].map(i => (
        <motion.div key={i} className="steam" style={{ left: px(STEAM[0] + i * 40 - 40), top: py(STEAM[1]) }}
          animate={reduce ? { opacity: .15 } : { opacity: [0, .55, 0], y: [0, -70, -150], x: [0, i % 2 ? 14 : -14, 0], scale: [.7, 1.3, 1.8] }}
          transition={{ duration: 5.5, repeat: Infinity, delay: i * 1.6, ease: "easeOut" }} />
      ))}
      {SPARKLES.map(([x, y], i) => (
        <motion.i key={i} className="sparkle" style={{ left: px(x), top: py(y) }} initial={{ opacity: 0, scale: 0 }}
          animate={reduce ? { opacity: .5, scale: .8 } : { opacity: [0, 1, 0], scale: [0, 1, 0], rotate: [0, 45, 90] }}
          transition={{ duration: 2.4 + (i % 3) * .7, repeat: Infinity, repeatDelay: 1.5 + ((i * 7) % 5), delay: (i * 1.17) % 6 }} />
      ))}
      {!reduce && petals.map((p, i) => (
        <motion.i key={i} className="petal" style={{ left: px(p.x) }} initial={{ top: "-2%", opacity: 0 }}
          animate={{ top: ["-2%", "102%"], x: [0, p.sway, -p.sway, 0], rotate: [0, 180, 360], opacity: [0, .7, .7, 0] }}
          transition={{ duration: p.d, repeat: Infinity, delay: p.delay, ease: "linear" }} />
      ))}
    </>
  );
}
