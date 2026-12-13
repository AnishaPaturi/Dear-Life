"use client";
import { CSSProperties, ReactNode, forwardRef } from "react";
export type Crop = { x: number; y: number; w: number; h: number };
type Props = { src: string; W: number; H: number; crop?: Crop; width?: string; alt: string; children?: ReactNode; className?: string };
/** Artwork "plane" whose children are positioned in the artwork's own coordinate space, with an optional crop window. */
export const Scene = forwardRef<HTMLDivElement, Props>(function Scene({ src, W, H, crop, width, alt, children, className }, ref) {
  const c = crop ?? { x: 0, y: 0, w: W, h: H };
  const outer: CSSProperties = { aspectRatio: `${c.w}/${c.h}`, width: width ?? `min(100vw, calc(100svh * ${c.w / c.h}))` };
  const plane: CSSProperties = { width: `${(W / c.w) * 100}%`, left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%`, aspectRatio: `${W}/${H}`, ["--u" as string]: `calc(100cqw / ${c.w})` };
  return (
    <div className={`scene ${className ?? ""}`} style={outer} ref={ref}>
      <div className="plane" style={plane}>
        <img src={src} alt={alt} draggable={false} className="art" />
        {children}
      </div>
    </div>
  );
});
export const pct = (v: number, total: number) => `${(v / total) * 100}%`;
