"use client";

import { useEffect, useRef, useState } from "react";

const LABEL =
  "15-second 3D reel. A printed page reads: I build systems that take busywork off your desk, and four boxes tick: AI automation, full-stack web apps, UI design, available for remote work. The page becomes a paper plane that flies past a model house with spec callouts, over app tiles for the tools I use dropping onto a cloud, and through my M logo.";

/**
 * Hero reel: a 15-second Blender loop that says what I do before anyone reads.
 * Muted, inline, plays only while visible. Reduced motion shows the still frame.
 */
export function HeroReel() {
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v || still || paused) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.15 });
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

  function toggleSound() {
    const v = video.current;
    if (!v) return;
    v.muted = sound;
    if (!sound) v.play().catch(() => {});
    setSound(!sound);
  }

  const media = "block aspect-video h-auto w-full object-cover";
  return (
    <figure className="hero-reel grid gap-2" data-slot="hero-motion">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {still ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/hero/reel-poster.jpg" alt={LABEL} width={1280} height={720} className={media} />
        ) : (
          <video
            ref={video}
            muted
            loop
            playsInline
            preload="auto"
            poster="/hero/reel-poster.jpg"
            aria-label={LABEL}
            width={1280}
            height={720}
            className={media}
          >
            {/* Phones get a 480p encode (about a third of the size); the browser picks the first source that matches. */}
            <source src="/hero/reel-480.webm" type="video/webm" media="(max-width: 47.99rem)" />
            <source src="/hero/reel-480.mp4" type="video/mp4" media="(max-width: 47.99rem)" />
            <source src="/hero/reel.webm" type="video/webm" />
            <source src="/hero/reel.mp4" type="video/mp4" />
          </video>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-4">
        <span className="font-mono text-xs text-ink-muted">3D reel I made for this site. AI voice.</span>
        {!still && (
          <span className="flex items-center gap-4">
            <button type="button" onClick={toggleSound} className="text-link tap whitespace-nowrap text-sm" aria-pressed={sound}>
              {sound ? "Sound off" : "Sound on"}
            </button>
            <button type="button" onClick={toggle} className="text-link tap text-sm" aria-pressed={paused}>
              {paused ? "Play" : "Pause"}
            </button>
          </span>
        )}
      </figcaption>
    </figure>
  );
}
