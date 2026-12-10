"use client";
import { useRef } from "react";

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/_";

/** Letters shuffle for ~300ms on hover or focus, then settle on the real label. */
export function Scramble({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | null>(null);
  const run = () => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (timer.current) cancelAnimationFrame(timer.current);
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 320);
      const settled = Math.floor(p * text.length);
      el.textContent = text.split("").map((c, i) => (i < settled || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      if (p < 1) timer.current = requestAnimationFrame(tick);
      else el.textContent = text;
    };
    timer.current = requestAnimationFrame(tick);
  };
  return (
    <span onPointerEnter={run} onFocus={run} className="relative inline-block">
      <span className="invisible">{text}</span>
      <span ref={ref} aria-hidden="true" className="absolute inset-0">{text}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
