"use client";

import { useEffect, useRef, useState } from "react";

type Clip = { mp4: string; webm?: string; poster: string };

/** Muted loop that plays only while on screen, with a Pause button. Reduced motion shows the poster. */
export function LoopClip({ clip, label, className }: { clip: Clip; label: string; className: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v || still || paused) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio > 0.2) v.play().catch(() => {});
      else v.pause();
    }, { threshold: [0, 0.2] });
    io.observe(v);
    return () => io.disconnect();
  }, [still, paused]);

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (paused) v.play().catch(() => {});
    else v.pause();
    setPaused(!paused);
  }

  if (still) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={clip.poster} alt={label} className={className} loading="lazy" />;
  }
  return (
    <>
      <video ref={video} muted loop playsInline preload="metadata" poster={clip.poster} aria-label={label} className={className}>
        {clip.webm && <source src={clip.webm} type="video/webm" />}
        <source src={clip.mp4} type="video/mp4" />
      </video>
      <button type="button" onClick={toggle} className="gx-clip-btn tap text-sm">
        {paused ? "Play" : "Pause"}
      </button>
    </>
  );
}
