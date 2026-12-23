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
  /** Lets the picture light the room around it, in its own colours. */
  glow?: boolean;
};

/**
 * A short muted recording of a concept demo, or a film. Plays only while on screen,
 * can be paused, and shows the still frame when reduced motion is on.
 */
export function ConceptReel({ src, poster = `${src}-poster.webp`, label, caption, width, height, loop = true, glow = false }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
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

  // The light is the picture itself, shrunk to a few pixels and spread out. Drawn ten times a second.
  useEffect(() => {
    const c = light.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const first = new Image();
    first.onload = () => g.drawImage(first, 0, 0, c.width, c.height);
    first.src = poster;
    if (still) return;
    const id = setInterval(() => {
      const v = video.current;
      if (v && !v.paused && v.readyState > 1) { g.globalAlpha = 0.35; g.drawImage(v, 0, 0, c.width, c.height); g.globalAlpha = 1; }
    }, 100);
    return () => { clearInterval(id); first.onload = null; };
  }, [glow, still, poster]);

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (paused) v.play().catch(() => {});
    else v.pause();
    setPaused(!paused);
  }

  const media = "block h-auto w-full";
  return (
    <figure className={`grid gap-2${glow ? " reel-lit" : ""}`}>
      {glow && <canvas ref={light} width={width > height ? 16 : 9} height={width > height ? 10 : 16} aria-hidden="true" />}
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
