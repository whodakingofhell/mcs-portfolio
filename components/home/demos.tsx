"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { listings, triage } from "@/content/services";
import { ascii, edges, sample, turn, verts } from "@/lib/star";

type P = { active: boolean };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1. Automation: read, sort, draft, wait for a person ---------- */
export function Triage({ active }: P) {
  const [n, setN] = useState(0);
  const [step, setStep] = useState(0); // 1..3 checks, 4 draft ready, 5 sent
  const [skipped, setSkipped] = useState(false);
  const m = triage[n];
  useEffect(() => {
    if (!active || step >= 4) return;
    if (calm()) { setStep(4); return; }
    const t = setTimeout(() => setStep(step + 1), step ? 750 : 1100);
    return () => clearTimeout(t);
  }, [active, step]);
  const next = () => { setSkipped(false); setN((n + 1) % triage.length); setStep(0); };
  return (
    <div className="d-triage">
      <p className="d-msg"><b>{m.from}</b>{m.text}</p>
      <ul>
        {m.steps.map((s, i) => <li key={s} className={step > i ? "on" : ""}>{s}</li>)}
      </ul>
      <div className={`d-draft${step >= 4 ? " on" : ""}`}>
        <b>Draft reply</b>
        <p>{m.draft}</p>
      </div>
      <div className="d-act" aria-live="polite">
        {step >= 5 ? (
          <>
            <p>{skipped ? "Left for a person. Nothing was sent." : m.done}</p>
            <button type="button" className="btn-line" onClick={next}>Next message</button>
          </>
        ) : (
          <>
            <button type="button" className="btn-primary" disabled={step < 4} onClick={() => setStep(5)}>Approve and send</button>
            <button type="button" className="btn-line" disabled={step < 4} onClick={() => { setSkipped(true); setStep(5); }}>I'll handle it</button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- 2. Full-stack: filters with live counts ---------- */
const TYPES = ["Any", "House", "Condo", "Lot"] as const;

export function Listings() {
  const [type, setType] = useState<(typeof TYPES)[number]>("Any");
  const [max, setMax] = useState(8);
  const count = (t: string) => listings.filter((l) => (t === "Any" || l.type === t) && l.price <= max).length;
  const total = count(type);
  return (
    <div className="d-list">
      <div className="picks" role="group" aria-label="Property type">
        {TYPES.map((t) => (
          <button key={t} type="button" className="pick" aria-pressed={type === t} onClick={() => setType(t)}>{t} <small>{count(t)}</small></button>
        ))}
      </div>
      <label>
        <span>Budget up to ₱{max.toFixed(1)}M</span>
        <input type="range" className="range" min={0.5} max={8} step={0.5} value={max} onChange={(e) => setMax(Number(e.target.value))} aria-valuetext={`${max.toFixed(1)} million pesos`} />
      </label>
      <ul>
        {listings.map((l) => {
          const on = (type === "Any" || l.type === type) && l.price <= max;
          return (
            <li key={l.place} className={on ? "" : "off"} aria-hidden={!on}>
              <Plan type={l.type} beds={l.beds} />
              <span>{l.place}</span>
              <b>₱{l.price.toFixed(1)}M</b>
            </li>
          );
        })}
      </ul>
      <p role="status">{total ? `${total} ${total === 1 ? "match" : "matches"}` : "Nothing at that budget. Raise it a little."}</p>
    </div>
  );
}

/** A tiny floor plan: rooms follow the bedroom count. */
function Plan({ type, beds }: { type: string; beds: number }) {
  return (
    <svg viewBox="0 0 60 36" fill="none" stroke="currentColor" aria-hidden="true">
      {type === "Lot" ? <path d="M4 30 14 6h36l6 24zM30 6v24" strokeDasharray="3 3" /> : <path d="M4 4h52v28H4z" />}
      {Array.from({ length: beds }, (_, i) => <path key={i} d={`M${4 + ((i + 1) * 52) / (beds + 1)} 4v${i % 2 ? 28 : 16}`} />)}
      {type === "House" ? <path d="M4 20h26" /> : null}
    </svg>
  );
}

/* ---------- 3. Design systems: change a token, everything follows ---------- */
export function Tokens() {
  const [r, setR] = useState(0);
  const [s, setS] = useState(12);
  const [w, setW] = useState(84);
  const [dark, setDark] = useState(true);
  const row = (name: string, val: number, set: (n: number) => void, min: number, max: number, unit: string) => (
    <label>
      <span>{name}</span>
      <input type="range" className="range" min={min} max={max} value={val} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`${val}${unit}`} />
      <output>{val}{unit}</output>
    </label>
  );
  return (
    <div className="d-tokens">
      <div className="d-set">
        {row("Corner", r, setR, 0, 24, "px")}
        {row("Space", s, setS, 6, 20, "px")}
        {row("Width", w, setW, 75, 100, "%")}
        <button type="button" className="pick" aria-pressed={!dark} onClick={() => setDark(!dark)}>Light theme</button>
      </div>
      <div className={`d-kit ${dark ? "on-dark" : "on-light"}`} aria-hidden="true" style={{ "--r": `${r}px`, "--s": `${s}px`, "--wd": `${w}%` } as React.CSSProperties}>
        <div className="k-card">
          <b>Thursday, 3:00 PM</b>
          <span>Call with the support team</span>
          <div><i className="k-btn">Confirm</i><i className="k-btn k-ghost">Move</i></div>
        </div>
        <div className="k-field"><span>Name</span><i>Type here</i></div>
        <div className="k-row"><i className="k-tag">New</i><i className="k-tag">Waiting</i><i className="k-switch" /></div>
      </div>
    </div>
  );
}

/* ---------- 4. Interactive 3D: drag the lantern ---------- */
const VIEWS = ["Light", "Frame", "Text"] as const;

export function Lantern({ active }: P) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Light");
  const cv = useRef<HTMLCanvasElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const rot = useRef({ yaw: 0.5, pitch: 0.15, vy: 0.5, vp: 0, drag: false, x: 0, y: 0 });
  const pts = useMemo(() => sample(230, 60), []);

  useEffect(() => {
    const c = cv.current;
    if (!c || !active) return;
    const g = c.getContext("2d")!;
    const still = calm(), S = rot.current;
    let raf = 0, last = performance.now(), W = 0, H = 0, d = 1;
    const size = () => { d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!S.drag) {
        S.yaw += S.vy * dt; S.pitch += S.vp * dt;
        S.vy += ((still ? 0 : 0.45) - S.vy) * Math.min(1, dt * 1.4); S.vp += (0 - S.vp) * Math.min(1, dt * 3);
        S.pitch += (0.15 - S.pitch) * Math.min(1, dt * 0.8);
      }
      if (view === "Text") {
        if (pre.current) pre.current.textContent = ascii(pts, 64, 30, S.yaw, S.pitch);
      } else {
        const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), k = Math.min(W, H) * 0.43;
        g.setTransform(d, 0, 0, d, W * d * 0.5, H * d * 0.53);
        g.clearRect(-W, -H, W * 2, H * 2);
        const at = (x: number, y: number, z: number) => { const q = turn(x, y, z, cy, sy, cp, sp), s = 3.4 / (3.4 - q[2]); return [q[0] * s * k, -q[1] * s * k, q[2]] as const; };
        if (view === "Light") {
          const glow = g.createRadialGradient(0, 0, 0, 0, 0, k * 1.1);
          glow.addColorStop(0, "#ffffffb0"); glow.addColorStop(0.1, "#dfe8ec4d"); glow.addColorStop(0.5, "#8fa3ad1a"); glow.addColorStop(1, "#0000");
          g.fillStyle = glow;
          g.fillRect(-W, -H, W * 2, H * 2);
          g.fillStyle = "#fff";
          for (let i = 0; i < pts.length; i += 7) {
            const [x, y, z] = at(pts[i], pts[i + 1], pts[i + 2]);
            const e = pts[i + 6], n = 1 - Math.min(1, Math.hypot(pts[i], pts[i + 1]));
            g.globalAlpha = Math.max(0.06, Math.min(1, (e ? 0.55 : 0.12 + n * 0.5) + z * 0.5));
            const r = (e ? 1.5 : 1.15) + z * 0.5;
            g.fillRect(x, y, r, r);
          }
          g.globalAlpha = 1;
        } else {
          g.strokeStyle = "#fff"; g.lineCap = "round";
          const v = verts.map((p) => at(p[0], p[1], p[2]));
          for (const [a, b] of edges) {
            const z = (v[a][2] + v[b][2]) / 2;
            g.globalAlpha = 0.45 + z * 0.9 > 1 ? 1 : Math.max(0.18, 0.45 + z * 0.9);
            g.lineWidth = 1.6 + z * 1.6;
            g.beginPath(); g.moveTo(v[a][0], v[a][1]); g.lineTo(v[b][0], v[b][1]); g.stroke();
          }
          g.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [active, view, pts]);

  const S = rot.current;
  return (
    <div className="d-lantern">
      <div
        className="d-stage" tabIndex={0} role="application" aria-label="Star lantern. Drag it, or use the arrow keys, to turn it."
        onPointerDown={(e) => { S.drag = true; S.x = e.clientX; S.y = e.clientY; S.vy = S.vp = 0; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          if (!S.drag) return;
          const dx = (e.clientX - S.x) * 0.009, dy = (e.clientY - S.y) * 0.009;
          S.yaw += dx; S.pitch = Math.max(-1.3, Math.min(1.3, S.pitch + dy)); S.vy = dx * 40; S.vp = dy * 20; S.x = e.clientX; S.y = e.clientY;
        }}
        onPointerUp={() => { S.drag = false; }} onPointerCancel={() => { S.drag = false; }}
        onKeyDown={(e) => {
          const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!k) return;
          e.preventDefault(); S.yaw += k[0] * 0.2; S.pitch += k[1] * 0.2; S.vy = k[0] * 1.5;
        }}
      >
        <canvas ref={cv} hidden={view === "Text"} aria-hidden="true" />
        <pre ref={pre} hidden={view !== "Text"} aria-hidden="true" />
      </div>
      <div className="picks" role="group" aria-label="How the lantern is drawn">
        {VIEWS.map((v) => <button key={v} type="button" className="pick" aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}
      </div>
    </div>
  );
}
