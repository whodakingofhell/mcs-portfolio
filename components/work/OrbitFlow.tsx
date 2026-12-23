"use client";

import { useEffect, useRef, useState } from "react";
import type { Planet } from "@/content/orrery";
import type { FlowStep } from "@/lib/types";

const hold = 4200; // how long the light rests at a step, in milliseconds

/** How a project works, as one trip around its planet: a light flies from step to step while the words light up beside it. The words never move or hide. */
export function OrbitFlow({ steps, planet, label }: { steps: FlowStep[]; planet: Pick<Planet, "id" | "tilt" | "turn" | "spin" | "tint" | "haze" | "rock" | "sun">; label: string }) {
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const goal = useRef(0);
  const held = useRef(false);
  goal.current = at;

  useEffect(() => {
    const box = canvas.current!.parentElement!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ac = new AbortController();
    let timer = 0;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      import("./orbit").then(({ orbit }) => {
        if (!ac.signal.aborted) orbit({ canvas: canvas.current!, tag: tag.current!, planet, count: steps.length, goal, signal: ac.signal, onReady: () => setLive(true) });
      }).catch(() => {});
    }, { rootMargin: "60% 0px" });
    near.observe(box);
    const seen = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = window.setInterval(() => { if (!held.current && !document.hidden) setAt((a) => (a + 1) % steps.length); }, hold);
    }, { threshold: 0.3 });
    seen.observe(box);
    return () => { ac.abort(); near.disconnect(); seen.disconnect(); clearInterval(timer); };
  }, [planet, steps.length]);

  const wide = planet.id === "saturn", src = (s: string) => `/work/${planet.id}-v1${s}.webp`;
  return (
    <div className="orbit" data-live={live || undefined}>
      <div className="orbit-sky" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src("-sm")} srcSet={`${src("-sm")} ${wide ? 1200 : 800}w, ${src("")} ${wide ? 2400 : 1400}w`} sizes="(min-width: 60rem) 34vw, 60vw" width={wide ? 2400 : 1400} height={wide ? 1500 : 1400} alt="" loading="lazy" decoding="async" />
        <canvas ref={canvas} />
        <span ref={tag} className="orbit-tag">{steps[at].label}</span>
      </div>
      <ol aria-label={label} onPointerLeave={() => { held.current = false; }}>
        {steps.map((s, i) => (
          <li key={s.label} data-on={i === at || undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") { held.current = true; setAt(i); } }} onClick={() => setAt(i)}>
            <strong>{s.label}</strong>
            <span className="orbit-tool">{s.tool}</span>
            <p>{s.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
