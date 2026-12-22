"use client";

import { useEffect, useRef } from "react";
import { ascii, sample } from "@/lib/star";

const COLS = 54, ROWS = 26;

/** The star lantern in characters, turning about 15 times a second. */
export function AsciiStar() {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const pts = sample(260, 70);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.textContent = ascii(pts, COLS, ROWS, 0.45, 0.15);
    if (still) return;
    const t0 = performance.now();
    const t = setInterval(() => {
      if (document.hidden || scrollY > innerHeight * 1.5) return;
      el.textContent = ascii(pts, COLS, ROWS, 0.45 + (performance.now() - t0) / 1600, 0.15);
    }, 66);
    return () => clearInterval(t);
  }, []);
  return <pre ref={ref} className="ai-star" aria-hidden="true" style={{ minHeight: `${ROWS}em`, minWidth: `${COLS * 0.6}em` }} />;
}
