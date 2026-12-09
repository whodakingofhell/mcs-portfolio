"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

type Props = NonNullable<Project["media"]>;

/**
 * Muted looping clip. Plays only while in view, never under reduced motion (poster stays as the still frame),
 * and has a visible pause button so motion longer than five seconds can be stopped.
 */
export function LoopVideo({ mp4, webm, poster, label }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [reduced, setReduced] = useState(false);
  const userPaused = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    if (mq.matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !userPaused.current) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.3 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-sm border border-border bg-surface">
      <video
        ref={ref}
        className="block aspect-[16/9] w-full"
        poster={poster}
        muted
        loop
        playsInline
        preload={reduced ? "none" : "metadata"}
        aria-label={label}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
      >
        {webm ? <source src={webm} type="video/webm" /> : null}
        <source src={mp4} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        className="tap absolute right-3 bottom-3 rounded-sm border border-border bg-bg px-3 font-mono text-xs"
      >
        {paused ? "Play" : "Pause"}
      </button>
    </div>
  );
}
