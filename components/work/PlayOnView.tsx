"use client";

import { useEffect, useRef } from "react";

/**
 * Sets data-played="true" once the element is in view. CSS decides what plays.
 * Used for the page's one deliberate moment (the architecture flow), not for every section.
 */
export function PlayOnView({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.played = "true";
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`play-on-view ${className}`}>
      {children}
    </div>
  );
}
