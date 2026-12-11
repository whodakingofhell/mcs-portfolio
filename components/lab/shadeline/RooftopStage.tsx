"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Live 3D rooftop: a CSS 3D condenser whose fan, cold-air drift, shade line and heat rings all follow the
 * indoor temperature slider. Transform and opacity only, one rAF loop, springs stepped at 1/120 s
 * (free-3d-pipeline Track B). Under reduced motion it renders one still frame.
 */
const W = 560;
const OUTSIDE = 112;
const PARTICLES = 14;
const STEP = 1 / 120;

type Spring = { x: number; v: number };
const spring = (s: Spring, target: number, k = 260, c = 24) => {
  const a = -k * (s.x - target) - c * s.v;
  s.v += a * STEP;
  s.x += s.v * STEP;
};

export function RooftopStage() {
  const [indoor, setIndoor] = useState(76);
  const indoorRef = useRef(indoor);
  indoorRef.current = indoor;

  const wrap = useRef<HTMLDivElement>(null);
  const scaler = useRef<HTMLDivElement>(null);
  const unit = useRef<HTMLDivElement>(null);
  const fan = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const heat = useRef<HTMLDivElement>(null);
  const ridge = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const el = wrap.current;
    const sc = scaler.current;
    if (!el || !sc) return;
    const ro = new ResizeObserver(([e]) => {
      const s = e.contentRect.width / W;
      sc.style.transform = `scale3d(${s}, ${s}, 1)`;
    });
    ro.observe(el);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const demandOf = () => Math.min(1, Math.max(0, (86 - indoorRef.current) / 18));
    const tiltX: Spring = { x: 0, v: 0 };
    const tiltY: Spring = { x: 0, v: 0 };
    const demand: Spring = { x: demandOf(), v: 0 };
    const target = { x: 0, y: 0 };
    let angle = 0;
    const seeds = Array.from({ length: PARTICLES }, (_, i) => ({ t: i / PARTICLES, x: ((i * 37) % 100) / 100 - 0.5 }));

    const paint = (dt: number) => {
      const d = demand.x;
      angle = (angle + (90 + 1100 * d) * dt) % 360;
      if (fan.current) fan.current.style.transform = `rotateZ(${angle}deg)`;
      if (unit.current)
        unit.current.style.transform = `rotateX(${-22 + tiltY.x}deg) rotateY(${38 + tiltX.x}deg)`;
      if (ridge.current) ridge.current.style.transform = `translate3d(${-tiltX.x * 1.6}px, ${tiltY.x * 0.8}px, 0)`;
      if (shade.current) shade.current.style.transform = `scale3d(${0.25 + 0.75 * d}, 1, 1)`;
      if (heat.current) heat.current.style.opacity = String(1 - 0.55 * d);
      seeds.forEach((p, i) => {
        p.t = (p.t + dt * (0.12 + 0.55 * d)) % 1;
        const node = dots.current[i];
        if (!node) return;
        const y = -p.t * 170;
        const x = p.x * 90 + Math.sin((p.t + i) * 6) * 6;
        node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        node.style.opacity = String((1 - p.t) * (0.25 + 0.75 * d));
      });
    };

    if (reduce) {
      paint(0);
      return () => ro.disconnect();
    }

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 16;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * -10;
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      acc += dt;
      while (acc >= STEP) {
        spring(tiltX, target.x, 120, 18);
        spring(tiltY, target.y, 120, 18);
        spring(demand, demandOf(), 60, 14);
        acc -= STEP;
      }
      paint(dt);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const d = Math.min(1, Math.max(0, (86 - indoor) / 18));
  const effort = d > 0.66 ? "Working hard" : d > 0.33 ? "Steady" : "Easy";

  return (
    <div className="sl-stage" ref={wrap}>
      <div className="sl-stage__scene" ref={scaler} aria-hidden="true">
        <div className="sl-heat" ref={heat}>
          <span className="sl-heat__ring sl-heat__ring--a" />
          <span className="sl-heat__ring sl-heat__ring--b" />
          <span className="sl-heat__sun" />
        </div>
        <div className="sl-ridge" ref={ridge}>
          <svg viewBox="0 0 560 200" width="600" height="214">
            <path d="M0 120 L70 70 L120 100 L200 40 L270 95 L330 60 L420 110 L480 80 L560 115 L560 200 L0 200Z" fill="var(--sl-n300)" />
            <path d="M0 150 L90 115 L170 140 L260 105 L360 145 L450 120 L560 150 L560 200 L0 200Z" fill="var(--sl-n400)" />
          </svg>
        </div>
        <div className="sl-roof">
          <span className="sl-roof__parapet" />
          <span className="sl-roof__shade" ref={shade} />
          <span className="sl-roof__shadow" />
        </div>
        <div className="sl-air">
          {Array.from({ length: PARTICLES }, (_, i) => (
            <span key={i} ref={(n) => { dots.current[i] = n; }} />
          ))}
        </div>
        <div className="sl-unit-wrap">
          <div className="sl-unit" ref={unit}>
            <div className="sl-face sl-face--front" />
            <div className="sl-face sl-face--back" />
            <div className="sl-face sl-face--left" />
            <div className="sl-face sl-face--right" />
            <div className="sl-face sl-face--top">
              <div className="sl-grille">
                <div className="sl-fan" ref={fan}>
                  <svg viewBox="-50 -50 100 100" width="100" height="100">
                    {[0, 120, 240].map((r) => (
                      <path key={r} transform={`rotate(${r})`} d="M0 -4 C 14 -10, 34 -14, 40 -4 C 34 2, 14 4, 0 4Z" fill="var(--sl-a400)" />
                    ))}
                    <circle r="7" fill="var(--sl-a100)" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sl-thermo">
        <div className="sl-thermo__row">
          <div>
            <span className="sl-mono">Outside</span>
            <b className="sl-thermo__out">{OUTSIDE}°</b>
          </div>
          <div>
            <span className="sl-mono">Inside</span>
            <b className="sl-thermo__in" aria-live="polite">{indoor}°</b>
          </div>
        </div>
        <label className="sl-thermo__label" htmlFor="sl-indoor">
          Drag to set your indoor temp
        </label>
        <input
          id="sl-indoor"
          type="range"
          min={68}
          max={86}
          step={1}
          value={indoor}
          aria-valuetext={`${indoor} degrees inside`}
          onChange={(e) => setIndoor(Number(e.target.value))}
        />
        <span className="sl-thermo__effort">
          Your AC: <b>{effort}</b>
        </span>
      </div>

      <div className="sl-eta">
        <span className="sl-eta__dot" aria-hidden="true" />
        <span>
          <small>Next arrival window</small>
          <b>Today, 2–4 PM</b>
        </span>
      </div>
    </div>
  );
}
