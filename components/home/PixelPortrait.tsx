"use client";

import { useEffect, useRef } from "react";

const C = 26, R = 33;

/** The portrait arrives square by square as you scroll. The squares are one tiny canvas scaled up, so it costs almost nothing. */
export function PixelPortrait() {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = box.current, g = cv.current?.getContext("2d");
    if (!el || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const at = new Float32Array(C * R);
    let seed = 5;
    for (let i = 0; i < at.length; i++) {
      seed = (seed * 16807) % 2147483647;
      // The face, upper middle, clears first.
      const x = (i % C) / C - 0.5, y = Math.floor(i / C) / R - 0.36;
      at[i] = 0.62 * (seed / 2147483647) + 0.34 * Math.min(1, Math.hypot(x * 1.3, y) * 1.7);
    }
    const px = g.createImageData(C, R);
    px.data.fill(255);
    let raf = 0, shown = 0, was = -1;
    const tick = () => {
      raf = 0;
      const b = el.getBoundingClientRect(), v = innerHeight;
      const want = Math.max(0, Math.min(1, (v * 0.88 - b.top) / (v * 0.62)));
      shown += (want - shown) * 0.16;
      if (Math.abs(want - shown) < 0.002) shown = want;
      if (shown !== was) {
        for (let i = 0; i < at.length; i++) px.data[i * 4 + 3] = shown > at[i] + 0.03 ? 0 : 255;
        g.putImageData(px, 0, 0);
        was = shown;
      }
      if (shown !== want) raf = requestAnimationFrame(tick);
    };
    const kick = () => { raf ||= requestAnimationFrame(tick); };
    el.dataset.live = "";
    tick();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", kick); removeEventListener("resize", kick); };
  }, []);
  return (
    <div ref={box} className="portrait">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/me/portrait-560.webp" srcSet="/me/portrait-560.webp 560w, /me/portrait-1000.webp 1000w" sizes="(min-width: 60rem) 38vw, 92vw" width={1000} height={1250} loading="lazy" decoding="async" alt="Mark Chester Santos in a dark barong, arms folded, smiling" />
      <canvas ref={cv} width={C} height={R} aria-hidden="true" />
    </div>
  );
}
