"use client";

import { useEffect, useId, useRef, useState } from "react";
import { StageIdContext, TileDefs } from "./Tile3D";
import { startTimeline, type Timeline } from "./timeline";

type Build = (q: (sel: string) => Element | null) => Timeline;

/**
 * Frames one motion study. It starts when it scrolls into view, pauses when it
 * leaves, and always shows a Pause/Play and Replay control (WCAG 2.2.2).
 * With prefers-reduced-motion it plays a fade-only version: nothing moves, pieces only appear and disappear.
 */
export function MotionStage({
  label,
  build,
  children,
  viewBox = "0 0 400 300",
  aside,
}: {
  label: string;
  aside?: React.ReactNode;
  build: Build;
  children: React.ReactNode;
  viewBox?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const anims = useRef<Animation[]>([]);
  const want = useRef(true);
  const inView = useRef(false);
  const still = useRef(0);
  const held = useRef(false);
  const [playing, setPlaying] = useState(false);
  const sid = "m" + useId().replace(/[^a-zA-Z0-9]/g, "");

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const tl = build((sel) => svg.querySelector(sel));
    still.current = tl.stillAt;
    // Reduced motion gets a fade-only version of the same timeline (no movement), still with Pause.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const list = startTimeline(tl, reduce);
    anims.current = list;
    want.current = true;
    list.forEach((a) => (a.currentTime = 0));
    svg.dataset.ready = "true";

    // Wait out the welcome intro (html[data-intro="play"], ~1.4s) so nothing plays behind it.
    let holdTimer: number | undefined;
    if (document.documentElement.dataset.intro === "play") {
      held.current = true;
      holdTimer = window.setTimeout(() => {
        held.current = false;
        sync();
      }, 1400);
    }

    const sync = () => {
      const run = want.current && inView.current && !held.current;
      list.forEach((a) => (run ? a.play() : a.pause()));
      setPlaying(want.current);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        inView.current = e.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    io.observe(svg);
    sync();
    return () => {
      io.disconnect();
      window.clearTimeout(holdTimer);
      list.forEach((a) => a.cancel());
    };
  }, [build]);

  const apply = () => {
    const run = want.current && inView.current && !held.current;
    anims.current.forEach((a) => (run ? a.play() : a.pause()));
    setPlaying(want.current);
  };

  const toggle = () => {
    want.current = !want.current;
    apply();
  };

  const replay = () => {
    anims.current.forEach((a) => (a.currentTime = 0));
    want.current = true;
    apply();
  };

  return (
    <figure className="grid gap-2">
      <div className="motion-frame motion-tilt rounded-sm border border-border bg-surface">
        <svg ref={svgRef} viewBox={viewBox} role="img" aria-label={label} className="motion-svg block h-auto w-full">
          <TileDefs id={sid} />
          <StageIdContext.Provider value={sid}>{children}</StageIdContext.Provider>
        </svg>
      </div>
      <div className="flex items-center justify-end gap-4 text-sm">
        {aside && <div className="mr-auto">{aside}</div>}
        <button type="button" onClick={toggle} className="text-link tap">
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" onClick={replay} className="text-link tap">
          Replay
        </button>
      </div>
    </figure>
  );
}
