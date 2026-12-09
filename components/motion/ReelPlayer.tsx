"use client";

import { useEffect, useRef, useState } from "react";
import type { MotionReel } from "@/content/motion";

/** Rendered video piece with a still poster and a pause control. Autoplays only without reduced motion. */
export function ReelPlayer({ reel }: { reel: MotionReel }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <figure className="grid gap-2">
      <video ref={ref} src={reel.src} poster={reel.poster} muted loop playsInline preload="metadata" className="block aspect-video w-full rounded-sm border border-border bg-surface object-cover" aria-label={reel.title} />
      <div className="flex justify-end text-sm">
        <button type="button" onClick={toggle} className="text-link tap">
          {playing ? "Pause" : "Play"}
        </button>
      </div>
    </figure>
  );
}
