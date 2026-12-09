"use client";

import { useEffect, useRef, useState } from "react";
import type { MotionReel } from "@/content/motion";

/**
 * Rendered video piece with a still poster, a pause control, and (when the file
 * has a soundtrack) a Sound on/off control. Always starts muted. Autoplays only
 * without reduced motion.
 */
export function ReelPlayer({ reel }: { reel: MotionReel }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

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

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
  };

  return (
    <figure className="grid gap-2">
      <video
        ref={ref}
        poster={reel.poster}
        muted
        loop
        playsInline
        preload="metadata"
        className="block aspect-video w-full rounded-sm border border-border bg-surface object-cover"
        aria-label={reel.title}
      >
        {reel.webm && <source src={reel.webm} type="video/webm" />}
        <source src={reel.src} type="video/mp4" />
      </video>
      <figcaption className="flex items-center justify-end gap-4 text-sm">
        <span className="mr-auto font-mono text-xs text-ink-muted">{reel.label}</span>
        {reel.audio && (
          <button type="button" onClick={toggleSound} aria-pressed={!muted} className="text-link tap">
            {muted ? "Sound on" : "Sound off"}
          </button>
        )}
        <button type="button" onClick={toggle} className="text-link tap">
          {playing ? "Pause" : "Play"}
        </button>
      </figcaption>
    </figure>
  );
}
