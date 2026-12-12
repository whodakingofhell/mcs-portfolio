"use client";

import { useEffect, useRef } from "react";

/**
 * Pointer-driven 3D tilt. Writes --rx, --ry (degrees) and --px, --py (0 to 1) on the element,
 * which the CSS turns into transform only. Off for touch-only pointers and reduced motion.
 */
export function Tilt({ children, className = "", max = 9 }: { children: React.ReactNode; className?: string; max?: number }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || calm) return;
    let frame = 0;
    const set = (px: number, py: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        node.style.setProperty("--px", px.toFixed(3));
        node.style.setProperty("--py", py.toFixed(3));
        node.style.setProperty("--ry", `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
        node.style.setProperty("--rx", `${((0.5 - py) * 2 * max * 0.7).toFixed(2)}deg`);
      });
    };
    const move = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    const enter = () => { node.dataset.active = ""; };
    const leave = () => {
      delete node.dataset.active;
      cancelAnimationFrame(frame);
      for (const k of ["--px", "--py", "--rx", "--ry"]) node.style.removeProperty(k);
    };
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
    };
  }, [max]);

  return (
    <div ref={el} className={`gx-tilt ${className}`}>
      {children}
    </div>
  );
}
