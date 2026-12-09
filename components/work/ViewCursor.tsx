"use client";

import { useEffect, useRef } from "react";

/**
 * Small cobalt "View" label that trails the pointer over [data-cursor-view] areas.
 * Desktop pointers only. The native cursor stays visible; this only adds a hint.
 * Hidden over buttons and links so it never covers a control's own affordance.
 */
export function ViewCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0, y = 0, cx = 0, cy = 0, frame = 0, shown = false;
    const tick = () => {
      cx += (x - cx) * (reduce ? 1 : 0.22);
      cy += (y - cy) * (reduce ? 1 : 0.22);
      el.style.transform = `translate3d(${cx + 14}px, ${cy + 14}px, 0)`;
      frame = Math.abs(x - cx) + Math.abs(y - cy) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const over = !!t?.closest("[data-cursor-view]") && !t.closest("button, a");
      x = e.clientX;
      y = e.clientY;
      if (over && !shown) {
        cx = x;
        cy = y;
      }
      if (over !== shown) {
        shown = over;
        el.dataset.shown = String(over);
      }
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className="view-cursor" aria-hidden="true">
      View
    </div>
  );
}
