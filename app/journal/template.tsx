"use client";
import { motion, useReducedMotion } from "motion/react";
/** Page-turn feel between chapters; plain fade for reduced motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return <motion.div initial={false} animate={{ opacity: 1, rotateY: 0, x: 0 }} transition={{ duration: reduce ? 0 : .45, ease: "easeOut" }}>{children}</motion.div>;
}
