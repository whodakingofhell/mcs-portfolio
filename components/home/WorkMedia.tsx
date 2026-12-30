"use client";

import { useEffect, useRef, useState } from "react";
import { useSeen } from "./useSeen";

/** The picture for each project. Real screens where they exist, otherwise the project's own numbers drawn live. */
export function WorkMedia({ slug }: { slug: string }) {
  if (slug === "paios-agent-ops") return <Runs />;
  if (slug === "ai-appointment-assistant") return <Slots />;
  if (slug === "point-of-sale") return <Race />;
  if (slug === "loom-light") return (
    <a className="m" href="https://kinetik-atelier.vercel.app/design/clothing?look=1.berry.violet.waves.none" aria-label="Edit the pink hoodie with violet waves in LOOM LIGHT">
      <picture>
        <source media="(max-width: 36rem)" srcSet="/orrery/screens/venus-tall-v1.webp" />
        <img src="/orrery/screens/venus-wide-v1.webp" alt="The pink hoodie, its violet wave pattern and the controls that made it" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </picture>
    </a>
  );
  if (slug === "citadel") return <Siege />;
  if (slug === "bground") return <BGround />;
  if (slug === "skyland-real-estate") return <Skyland />;
  if (slug === "playvault-game-store") return <PlayVault />;
  return null;
}

/* ---------- PAIOS: every scheduled run is one dot ---------- */
const RUNS = 601, DONE = 47; // 7.8% of 601
const lit = (() => {
  const s = new Set<number>();
  let seed = 11;
  while (s.size < DONE) { seed = (seed * 16807) % 2147483647; s.add(seed % RUNS); }
  return s;
})();

function Runs() {
  const cv = useRef<HTMLCanvasElement>(null);
  const [box, seen] = useSeen<HTMLDivElement>(0.3);
  useEffect(() => {
    const c = cv.current, el = box.current;
    if (!c || !el) return;
    const g = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, t0 = 0, mx = -1e4, my = -1e4, W = 0, H = 0;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      c.width = W * d; c.height = H * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      paint(still || !document.documentElement.classList.contains("motion") ? 1 : seen ? 1 : 0);
    };
    const paint = (k: number) => {
      g.clearRect(0, 0, W, H);
      const pad = Math.max(20, W * 0.06), low = 92, w = W - pad * 2, h = H - pad - low;
      const cols = Math.max(12, Math.round(Math.sqrt((RUNS * w) / Math.max(h, 1)))), rows = Math.ceil(RUNS / cols);
      const step = Math.min(w / cols, h / rows), r = step * 0.34;
      const n = k * (RUNS + 60);
      for (let i = 0; i < RUNS; i++) {
        const a = Math.max(0, Math.min(1, (n - i) / 60));
        if (!a) break;
        const x = pad + ((i % cols) + 0.5) * step, y = pad + (Math.floor(i / cols) + 0.5) * step;
        const near = Math.max(0, 1 - Math.hypot(x - mx, y - my) / 110);
        const on = lit.has(i);
        g.globalAlpha = a * (on ? 1 : 0.24 + near * 0.5);
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(x, y, r * (on ? 1 : 0.42 + near * 0.4) * (0.4 + 0.6 * a), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const run = (now: number) => {
      t0 ||= now;
      const k = Math.min(1, (now - t0) / 2200);
      paint(1 - Math.pow(1 - k, 2));
      if (k < 1) raf = requestAnimationFrame(run);
    };
    if (seen && !still) raf = requestAnimationFrame(run);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const b = el.getBoundingClientRect();
      mx = e.clientX - b.left; my = e.clientY - b.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => paint(1));
    };
    const leave = () => { mx = my = -1e4; paint(1); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [seen, box]);
  return (
    <div ref={box} className="m m-runs on-dark" role="img" aria-label="601 dots, one for each scheduled agent run. The 47 bright ones finished, which is 7.8 percent.">
      <canvas ref={cv} aria-hidden="true" />
      <p aria-hidden="true"><b>601</b> scheduled agent runs. The bright 7.8% finished. Free model limits stopped the rest.</p>
    </div>
  );
}

/* ---------- Appointment Assistant: ask for a time, and see whether it is free ---------- */
const DAY = [540, 1080] as const, TAKEN = [[600, 20], [675, 15], [840, 20], [960, 10]] as const, ASK = 20;
const clock = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;
const place = (m: number, d: number) => ({ "--x": (m - DAY[0]) / (DAY[1] - DAY[0]), "--w": d / (DAY[1] - DAY[0]) }) as React.CSSProperties;

function Slots() {
  const [t, setT] = useState(850), hit = TAKEN.find(([s, d]) => s < t + ASK && s + d > t);
  return (
    <div className="m m-slots on-dark">
      <p><b>{clock(t)}</b> <span role="status">{hit ? `Refused. It overlaps the ${clock(hit[0])} booking.` : "Free. Saved, and the team gets a message."}</span></p>
      <div className="slots" data-hit={hit ? "" : undefined} aria-hidden="true">
        {TAKEN.map(([s, d]) => <i key={s} style={place(s, d)} />)}
        <b style={place(t, ASK)} />
        <span>9 AM</span><span>6 PM</span>
      </div>
      <label>
        <span>Ask for 20 minutes. Sample calendar.</span>
        <input type="range" className="range" min={DAY[0]} max={DAY[1] - ASK} step={5} value={t} aria-valuetext={clock(t)} onChange={(e) => setT(Number(e.target.value))} />
      </label>
    </div>
  );
}

/* ---------- Point of sale: two tills, one umbrella ---------- */
function Race() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [box, seen] = useSeen<HTMLDivElement>(0.4);
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => setDone(true), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300);
    return () => clearTimeout(t);
  }, [seen, round]);
  const winner = round % 2; // which till's lock lands first is chance in the real program; the demo takes turns
  return (
    <div ref={box} className={`m m-race on-dark${done ? " done" : ""}`}>
      <p className="stock"><span>Umbrellas left</span><b>{done ? 0 : 1}</b></p>
      <ul aria-live="polite">
        {[0, 1].map((k) => (
          <li key={k} className={k === winner ? "won" : "lost"}>
            <span>Till {k + 1}</span>
            <i key={round} aria-hidden="true" />
            <b>{done ? (k === winner ? "Sold" : "None left") : "Paying"}</b>
          </li>
        ))}
      </ul>
      <button type="button" disabled={!done} onClick={() => { setDone(false); setRound((r) => r + 1); }}>Race again</button>
    </div>
  );
}

/* ---------- Citadel: the attacks it runs against itself ---------- */
const SIEGE = [
  ["Database injection", "Blocked"], ["Script in a form", "Blocked"], ["Reaching outside the folder", "Blocked"], ["Hidden system command", "Blocked"], ["Forged inner request", "Blocked"],
  ["Password guessing", "Locked out"], ["Old session reused", "Refused"], ["Viewer acting as admin", "Refused"], ["Edited log line", "Caught"], ["Deleted log lines", "Caught"],
] as const;

function Siege() {
  const [box, seen] = useSeen<HTMLDivElement>(0.4);
  return (
    <div ref={box} className={`m m-siege on-dark${seen ? " in" : ""}`}>
      <ul>
        {SIEGE.map(([a, r], i) => (
          <li key={a} style={{ "--i": i } as React.CSSProperties}><span>{a}</span><i aria-hidden="true" /><b>{r}</b></li>
        ))}
      </ul>
      <p>Some of the fourteen checks. Animation, not a live feed.</p>
    </div>
  );
}

/* ---------- Real screens ---------- */
const ui = (n: string) => `/design/ui/${n}.webp`;

function Skyland() {
  return (
    <div className="m m-sky">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pano" src={ui("skyland-tour")} srcSet={`${ui("skyland-tour-sm")} 1536w, ${ui("skyland-tour")} 3072w`} sizes="(min-width: 60rem) 120vw, 260vw" width={3072} height={938} loading="lazy" decoding="async" alt="360 degree render of a living room, from the Skyland listing tours" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="phone" src={ui("skyland-phone")} srcSet={`${ui("skyland-phone-sm")} 390w, ${ui("skyland-phone")} 780w`} sizes="20rem" width={780} height={1688} loading="lazy" decoding="async" alt="Skyland home page on a phone, with buttons to browse properties or book an appraisal above a 3D house" />
    </div>
  );
}

function PlayVault() {
  const shots = [
    ["playvault-shop", "PlayVault shop page: filters on the left and a grid of games with prices"],
    ["playvault-game", "PlayVault game page: a photo of the actual copy for sale, its price and its details"],
  ];
  return (
    <div className="m m-vault">
      {shots.map(([n, alt]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} className="desk" src={ui(n)} srcSet={`${ui(`${n}-sm`)} 960w, ${ui(n)} 1920w`} sizes="(min-width: 60rem) 60vw, 130vw" width={1920} height={1200} loading="lazy" decoding="async" alt={alt} />
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="phone" src={ui("playvault-filters")} srcSet={`${ui("playvault-filters-sm")} 390w, ${ui("playvault-filters")} 780w`} sizes="18rem" width={780} height={1328} loading="lazy" decoding="async" alt="PlayVault on a phone with the filter sheet open" />
    </div>
  );
}

function BGround() {
  return (
    <div className="m m-bg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={ui("bground-home")} srcSet={`${ui("bground-home-sm")} 960w, ${ui("bground-home")} 1920w`} sizes="(min-width: 60rem) 60vw, 130vw" width={1920} height={1200} loading="lazy" decoding="async" alt="BGround home page: a drop zone for a product photo beside a ceramic cup on a plinth" />
    </div>
  );
}
