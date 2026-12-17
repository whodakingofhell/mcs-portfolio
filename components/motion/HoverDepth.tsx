"use client";

import { useEffect, useRef } from "react";

/**
 * Makes a photo-like card react to the mouse the way a print under a lamp would:
 * it tilts toward the pointer, a soft highlight follows it, and the image inside
 * drifts the other way so it feels deeper than the frame.
 *
 * Writes --hx / --hy (-1 to 1) and toggles data-hover; CSS does the rest with transforms only.
 * Off for touch-only pointers and for reduced motion (phones get the scroll version in CSS).
 */
export function HoverDepth({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || calm) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    // Ease toward the pointer instead of snapping, so the card feels like it has weight.
    const tick = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      node.style.setProperty("--hx", x.toFixed(4));
      node.style.setProperty("--hy", y.toFixed(4));
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) frame = requestAnimationFrame(tick);
      else frame = 0;
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const r = node.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      kick();
    };
    const enter = () => {
      node.dataset.hover = "";
    };
    const leave = () => {
      delete node.dataset.hover;
      tx = 0;
      ty = 0;
      kick();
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
  }, []);

  return (
    <div ref={el} className={`hdepth ${className}`}>
      {children}
    </div>
  );
}
