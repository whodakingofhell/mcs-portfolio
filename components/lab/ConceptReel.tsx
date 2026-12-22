"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** Path without extension: expects .webm, .mp4 and -poster.webp next to each other. */
  src: string;
  poster?: string;
  label: string;
  caption: string;
  width: number;
  height: number;
  /** False for a film that plays through and rests on its last frame. */
  loop?: boolean;
};

/**
 * A short muted recording of a concept demo, or a film. Plays only while on screen,
 * can be paused, and shows the still frame when reduced motion is on.
 */
export function ConceptReel({ src, poster = `${src}-poster.webp`, label, caption, width, height, loop = true }: Props) {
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
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.2 });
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

  const media = "block h-auto w-full";
  return (
    <figure className="grid gap-2">
      <div className="overflow-hidden bg-surface" style={{ aspectRatio: `${width} / ${height}` }}>
        {still ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt={label} width={width} height={height} className={media} loading="lazy" />
        ) : (
          <video ref={video} muted loop={loop} onEnded={() => setPaused(true)} playsInline preload="none" poster={poster} aria-label={label} width={width} height={height} className={media}>
            <source src={`${src}.webm`} type="video/webm" />
            <source src={`${src}.mp4`} type="video/mp4" />
          </video>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-4">
        <span className="text-sm text-ink-muted">{caption}</span>
        {!still && (
          <button type="button" onClick={toggle} className="text-link tap whitespace-nowrap text-sm" aria-pressed={paused}>
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
