"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/**
 * Live 3D stage: three scenes built from transformed boxes (no video, no canvas).
 * Only transform and opacity animate. Scene changes use a spring (stiffness 260, damping 24)
 * baked into a CSS linear() easing. Reduced motion gets 200 ms fades and no spin, tilt or autoplay.
 */

const SCENES = [
  { id: "spatial", label: "01 Spatial" },
  { id: "telemetry", label: "02 Telemetry" },
  { id: "work", label: "03 Work" },
] as const;

/** Verified PAIOS counts from the case study (content/projects.ts). Heights are to scale. */
const BARS = [
  { value: 85, label: "tests on every push" },
  { value: 15, label: "bugs found and fixed" },
  { value: 10, label: "scheduled agent jobs" },
  { value: 10, label: "vault domains" },
];

const WORK = [
  { title: "PAIOS: AI agent ops", word: "Operate", fact: "10 jobs, 85 tests", href: "/work/paios-agent-ops", big: true },
  { title: "PlayVault game store", word: "Shop", fact: "47 real photos", href: "/work/playvault-game-store" },
  { title: "Philippine Skyland", word: "Search", fact: "Typed end to end", href: "/work/skyland-real-estate" },
  { title: "UI/UX & brand graphics", word: "Design", fact: "Type first", href: "/work/ui-ux-brand-graphics" },
  { title: "AI Appointment Assistant", word: "Book", fact: "UTC underneath", href: "/work/ai-appointment-assistant" },
];

/** Critically-damped-ish spring sampled into a CSS linear() easing. */
function springEasing(stiffness = 260, damping = 24, mass = 1) {
  const dt = 1 / 120;
  let x = 0;
  let v = 0;
  const pts: number[] = [];
  for (let t = 0; t < 1.2; t += dt) {
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * dt;
    x += v * dt;
    pts.push(x);
  }
  const step = Math.ceil(pts.length / 40);
  const sampled = pts.filter((_, i) => i % step === 0).map((p) => +p.toFixed(3));
  sampled.push(1);
  return { easing: `linear(0, ${sampled.join(", ")})`, ms: Math.round(1.2 * 1000) };
}
const SPRING = springEasing();

export function LiveStage({ mode = "embed" }: { mode?: "embed" | "full" }) {
  const root = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const [entry, setEntry] = useState(0);
  const [hideUi, setHideUi] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCalm(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Home page: cycle every 6 s while on screen, not hovered/focused, and motion is allowed.
  useEffect(() => {
    if (mode !== "embed" || calm || paused || !visible) return;
    const t = window.setTimeout(() => setScene((s) => (s + 1) % SCENES.length), 6000);
    return () => window.clearTimeout(t);
  }, [mode, calm, paused, visible, scene]);

  const go = useCallback((i: number) => {
    setScene(i);
    setEntry((n) => n + 1);
  }, []);

  // Pointer parallax for the whole stage (fine pointers only), written to CSS vars in one rAF.
  const frame = useRef(0);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (calm || e.pointerType !== "mouse") return;
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--px", px.toFixed(3));
      el.style.setProperty("--py", py.toFixed(3));
    });
  };

  const style = { "--spring": SPRING.easing, "--spring-ms": `${SPRING.ms}ms` } as CSSProperties;

  return (
    <div
      ref={root}
      className={`live-stage${calm ? " is-calm" : ""}${hideUi ? " is-bare" : ""}`}
      data-mode={mode}
      style={style}
      onPointerMove={onMove}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
      }}
      role="group"
      aria-roledescription="carousel"
      aria-label="Three scenes: what I build, measured results, and the work"
    >
      <div className="ls-scenes">
        <Scene index={0} active={scene} entry={entry}>
          <div className="ls-copy">
            <p className="ls-eyebrow">01 / Systems I build</p>
            <h3 className="ls-title">Automations, apps and interfaces that keep working after launch.</h3>
            <p className="ls-sub">Workflow automation, full-stack Next.js and UI/UX, built and tested by me.</p>
          </div>
          <Prism />
        </Scene>

        <Scene index={1} active={scene} entry={entry}>
          <div className="ls-copy">
            <p className="ls-eyebrow">02 / PAIOS, measured</p>
            <h3 className="ls-title">Ten agent jobs, guarded and tested.</h3>
            <ul className="ls-legend">
              {BARS.map((b) => (
                <li key={b.label}>
                  <span className="ls-legend-v">{b.value}</span> {b.label}
                </li>
              ))}
            </ul>
            <Link href="/work/paios-agent-ops" className="ls-link" tabIndex={scene === 1 ? 0 : -1}>
              Read the case study →
            </Link>
          </div>
          <IsoBars run={scene === 1 ? entry + 1 : 0} />
        </Scene>

        <Scene index={2} active={scene} entry={entry}>
          <div className="ls-copy ls-copy-top">
            <p className="ls-eyebrow">03 / The work</p>
            <h3 className="ls-title">Pick a project. It leans toward you.</h3>
          </div>
          <Bento live={scene === 2} calm={calm} />
        </Scene>
      </div>

      {mode === "embed" ? (
        <div className="ls-dots">
          <div className="ls-dots-row" role="tablist" aria-label="Choose a scene">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scene === i}
              aria-label={s.label}
              className="ls-dot"
              onClick={() => go(i)}
            />
          ))}
          </div>
          <Link href="/watch/live-stage" className="ls-open">
            Open the stage
          </Link>
        </div>
      ) : (
        <>
          <div className="ls-dock" role="toolbar" aria-label="Stage controls">
            {SCENES.map((s, i) => (
              <button key={s.id} type="button" className="ls-chip" aria-pressed={scene === i} onClick={() => go(i)}>
                {s.label}
              </button>
            ))}
            <span className="ls-sep" aria-hidden="true" />
            <button type="button" className="ls-ctl" onClick={() => setEntry((n) => n + 1)}>
              ↻ Replay
            </button>
            <button type="button" className="ls-ctl" onClick={() => setHideUi(true)}>
              Hide UI
            </button>
          </div>
          {hideUi && (
            <button type="button" className="ls-show" onClick={() => setHideUi(false)}>
              Show UI
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Scene({ index, active, entry, children }: { index: number; active: number; entry: number; children: React.ReactNode }) {
  const on = index === active;
  return (
    <div
      className="ls-scene rm-fade"
      data-on={on || undefined}
      data-dir={index < active ? "past" : "next"}
      aria-hidden={!on}
      inert={!on}
      key={on ? `on-${entry}` : "off"}
    >
      {children}
    </div>
  );
}

/** Glass "M." block with three orbit rings. */
function Prism() {
  return (
    <div className="ls-prism-wrap" aria-hidden="true">
      <div className="ls-orbit ls-orbit-a"><span className="ls-node" /></div>
      <div className="ls-orbit ls-orbit-b"><span className="ls-node ls-node-warm" /></div>
      <div className="ls-orbit ls-orbit-c" />
      <div className="ls-prism-tilt">
        <div className="ls-prism">
          <span className="ls-face ls-front">M.</span>
          <span className="ls-face ls-back" />
          <span className="ls-face ls-right" />
          <span className="ls-face ls-left" />
          <span className="ls-face ls-top" />
          <span className="ls-face ls-bottom" />
        </div>
      </div>
      <span className="ls-shadow" />
    </div>
  );
}

/** Isometric bars, heights to scale (85 = full). They grow in on a spring when the scene opens. */
function IsoBars({ run }: { run: number }) {
  return (
    <div className="ls-iso-wrap" aria-hidden="true">
      <div className="ls-iso">
        {BARS.map((b, i) => (
          <div
            key={`${b.label}-${run}`}
            className="ls-bar"
            style={{ "--h": `${Math.max(10, (b.value / 85) * 100)}`, "--i": i } as CSSProperties}
          >
            <div className="ls-bar-grow">
              <span className="ls-bar-top" />
              <span className="ls-bar-front" />
              <span className="ls-bar-side" />
            </div>
            <span className="ls-bar-v">{b.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Work bento: the hovered card tilts toward the pointer and a spotlight follows it. */
function Bento({ live, calm }: { live: boolean; calm: boolean }) {
  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (calm || e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${((0.5 - y) * 8).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
      el.style.setProperty("--sx", `${(x * r.width).toFixed(0)}px`);
      el.style.setProperty("--sy", `${(y * r.height).toFixed(0)}px`);
    });
  };
  const reset = (e: PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };
  return (
    <ul className="ls-bento">
      {WORK.map((w) => (
        <li key={w.href} className={w.big ? "is-big" : undefined}>
          <Link href={w.href} className="ls-card" onPointerMove={onMove} onPointerLeave={reset} tabIndex={live ? 0 : -1}>
            <span className="ls-spot" aria-hidden="true" />
            <span className="ls-card-title">{w.title}</span>
            <span className="ls-card-fact">{w.fact}</span>
            <span className="ls-card-word" aria-hidden="true">
              {w.word}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
