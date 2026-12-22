"use client";
import { useEffect } from "react";
import { pace, planets } from "@/content/orrery";
import { cue } from "@/lib/cue";
import { playTour } from "./tour";
import type { Frame } from "./scene";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Letters without weight: they drift in, settle, and move aside for the pointer. */
function floaters(root: HTMLElement) {
  const el = Array.from(root.querySelectorAll<HTMLElement>("i"));
  const s = el.map((_, i) => ({ x: Math.sin(i * 12.9) * 90, y: Math.cos(i * 7.3) * 70 + 30, z: Math.sin(i * 3.1) * 0.5, vx: 0, vy: 0, vz: 0, hx: 0, hy: 0 }));
  const measure = () => {
    const b = root.getBoundingClientRect();
    el.forEach((e, i) => { const r = e.getBoundingClientRect(); s[i].hx = r.left - b.left + r.width / 2 - s[i].x; s[i].hy = r.top - b.top + r.height / 2 - s[i].y; });
  };
  return {
    measure,
    /** Puts every letter in its place at once, for when the drawing stops. */
    settle() { s.forEach((q, i) => { q.x = q.y = q.z = q.vx = q.vy = q.vz = 0; el[i].style.transform = ""; el[i].style.opacity = "1"; }); },
    step(dt: number, held: number, mx: number, my: number) {
      const b = root.getBoundingClientRect();
      el.forEach((e, i) => {
        const q = s[i], out = 1 - held, tx = Math.sin(i * 12.9) * 90 * out, ty = (Math.cos(i * 7.3) * 70 + 30) * out, tz = Math.sin(i * 3.1) * 0.5 * out;
        const dx = b.left + q.hx + q.x - mx, dy = b.top + q.hy + q.y - my, d = Math.hypot(dx, dy) + 1, f = d < 110 ? (1 - d / 110) ** 2 * 5200 : 0;
        q.vx += ((tx - q.x) * 46 + (dx / d) * f) * dt; q.vy += ((ty - q.y) * 46 + (dy / d) * f) * dt; q.vz += (tz - q.z) * 40 * dt;
        const k = Math.exp(-dt * 8.5);
        q.vx *= k; q.vy *= k; q.vz *= k;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        e.style.transform = `translate(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px) rotate(${(q.z * 40 + q.vx * 0.02).toFixed(2)}deg)`;
        e.style.opacity = soft(i * 0.012, 0.4 + i * 0.012, held * 1.2).toFixed(3);
      });
    },
  };
}

export function OrreryScene() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".orr")!, stage = root.querySelector<HTMLElement>(".orr-stage")!, canvas = document.querySelector<HTMLCanvasElement>(".orr-canvas")!;
    const $ = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio: 4/5)");
    const ac = new AbortController(), { signal } = ac;
    let scene: { roam(on: boolean): void; nudge(x: number, y: number, z: number): void; stop(): void } | undefined, endTour: (() => void) | undefined, roaming = false;

    // A private link greets the company by name.
    if (location.hash.startsWith("#hello=")) void import("../opening/greeting").then(async ({ invited }) => {
      const name = await invited(location.hash), p = root.querySelector<HTMLElement>(".orr-greet")!;
      if (name && !signal.aborted) { p.textContent = `Hello, ${name}.`; p.hidden = false; root.classList.add("greets"); dispatchEvent(new CustomEvent("mcs:sound", { detail: "greet" })); }
    });
    const plain = () => { root.classList.add("still"); canvas.classList.add("still"); };
    if (mq.matches) { plain(); return () => ac.abort(); }

    const hero = root.querySelector<HTMLElement>(".orr-hero")!, hint = root.querySelector<HTMLElement>(".orr-hint")!, tags = $<HTMLAnchorElement>(".orr-tags a"), stops = $(".orr-stop"), portals = $(".orr-portal"), words = $(".orr-words"), dots = $(".orr-dots button"), mark = root.querySelector<HTMLElement>(".orr-pin")!, dotBox = root.querySelector<HTMLElement>(".orr-dots")!;
    const films = portals.map((p) => p.querySelector("video")), letters = words.map((w) => floaters(w.querySelector("h2")!));
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const back = document.querySelector<HTMLElement>(".home-back"), later = Array.from(document.querySelectorAll<HTMLElement>("[data-galaxy]"));
    const tagSize = tags.map((a) => a.offsetWidth);
    let shown = -2, playing = -1, mx = -1e4, my = -1e4, last = 0, flight = 0;
    const cues = [cue("core", 0.42), cue("earth", pace.hero + pace.stop * 2.3), cue("land", pace.hero + pace.stop * 2.8), cue("bell1", pace.hero + pace.stop * 4.72), cue("bell2", pace.hero + pace.stop * 4.78), cue("bell3", pace.hero + pace.stop * 4.84)];
    stage.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { signal, passive: true });
    stage.addEventListener("pointerleave", () => { mx = my = -1e4; }, { signal, passive: true });

    const load = (i: number) => {
      const v = films[i], f = planets[i]?.film;
      if (!v || !f || saver || v.hasAttribute("src")) return;
      const size = tall.matches ? "tall" : innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide";
      v.src = `${f.clip}-${size}-${f.version}.mp4#t=${f.from}`;
      v.preload = "auto";
      v.load();
    };
    const drop = (i: number) => { const v = films[i]; if (v?.hasAttribute("src")) { v.removeAttribute("src"); v.load(); } };
    const roll = (i: number, on: boolean) => {
      const v = films[i], f = planets[i]?.film;
      if (!v || !f) return;
      if (on && playing !== i) { playing = i; v.currentTime = f.from; v.playbackRate = f.rate; v.play().catch(() => {}); }
      if (!on && playing === i) { playing = -1; v.pause(); }
    };

    const where = () => {
      const r = root.getBoundingClientRect(), unit = innerHeight || 1, at = Math.max(0, -r.top / unit);
      const gone = r.bottom <= 0;
      if (!gone) return { at, rest: false, hidden: !!stops[shown]?.classList.contains("full") && covered(at) };
      // it dims as a section leaves, so its edge never cuts through the sphere
      let part = 0;
      if (back && Number(back.style.opacity || 1) < 0.99) for (const e of later) { const b = e.getBoundingClientRect(); part = Math.max(part, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0)); }
      const seen = part / unit;
      return { at, rest: true, hidden: seen <= 0.02, dim: 0.42 * soft(0.45, 0.95, seen) };
    };
    // While a film fills the screen nothing behind it is drawn, except for this check that it still does.
    const covered = (at: number) => { const g = (at - pace.hero) / pace.stop, p = g - Math.floor(g); return Math.floor(g) === shown && p > 0.74 && p < 0.86; };

    const paint = ({ free, stop, p, discs, pin }: Frame) => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000 || 0.016), at = Math.max(0, -root.getBoundingClientRect().top / innerHeight), W = stage.clientWidth, H = stage.clientHeight;
      last = now;
      cues.forEach((c) => c(at));
      const h = stop < 0 ? (1 - soft(0.18, 0.6, at)) * (1 - soft(0, 0.5, free)) : 0;
      hero.style.opacity = h.toFixed(3);
      hero.style.visibility = h < 0.02 ? "hidden" : "";
      hint.style.opacity = h.toFixed(3);
      hero.style.transform = `translateY(${((1 - h) * -40).toFixed(1)}px)`;
      const t = stop < 0 ? 1 - soft(0.1, 0.45, at) : 0;
      tags.forEach((a, i) => {
        const d = discs[i], on = t > 0.02 && d.seen;
        a.style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        const r = Math.max(22, d.r * 1.15), left = planets[i].tag === "left" || d.x + d.r + 14 + tagSize[i] > W - 8;
        a.style.transform = `translate(${(d.x - r).toFixed(1)}px,${(d.y - r).toFixed(1)}px)`;
        a.style.width = a.style.height = `${(r * 2).toFixed(1)}px`;
        a.classList.toggle("left", left && planets[i].tag !== "under");
        a.style.opacity = t.toFixed(3);
      });
      if (stop !== shown) {
        shown = stop;
        stops.forEach((e, i) => { e.classList.toggle("on", i === stop); if (i !== stop) { e.classList.remove("full", "open"); words[i].style.visibility = portals[i].style.visibility = "hidden"; } if (Math.abs(i - stop) > 1) drop(i); });
        dots.forEach((e, i) => e.classList.toggle("on", i === stop));
        if (stop >= 0 && stop < planets.length) { letters[stop].measure(); load(stop); }
        if (playing !== -1 && playing !== stop) roll(playing, false);
      }
      mark.style.visibility = pin.on > 0.01 ? "visible" : "hidden";
      if (pin.on > 0.01) {
        const l = Math.hypot(pin.tx - pin.x, pin.ty - pin.y), a = Math.atan2(pin.ty - pin.y, pin.tx - pin.x);
        mark.style.opacity = pin.on.toFixed(3);
        mark.style.transform = `translate(${pin.x.toFixed(1)}px,${pin.y.toFixed(1)}px)`;
        mark.style.setProperty("--l", `${(l * pin.on).toFixed(1)}px`);
        mark.style.setProperty("--a", `${a.toFixed(4)}rad`);
        mark.style.setProperty("--x", `${(pin.tx - pin.x).toFixed(1)}px`);
        mark.style.setProperty("--y", `${(pin.ty - pin.y).toFixed(1)}px`);
      }
      dotBox.classList.toggle("on", stop >= 0 && stop < planets.length);
      if (stop < 0 || stop >= planets.length) return;
      if (p > 0.6) load(stop + 1);
      const d = discs[stop], open = soft(0.5, 0.72, p) * (1 - soft(0.88, 0.99, p)), gate = portals[stop].style;
      const full = Math.hypot(Math.max(d.x, W - d.x), Math.max(d.y, H - d.y)), near = d.r * 0.985;
      const lit = soft(0.47, 0.55, p) * (1 - soft(0.955, 0.995, p));
      gate.visibility = lit > 0 ? "visible" : "hidden";
      gate.opacity = lit.toFixed(3);
      const r = near + (full - near) * open * open * (1.6 - 0.6 * open);
      gate.clipPath = open > 0.995 ? "none" : `circle(${r.toFixed(1)}px at ${d.x.toFixed(1)}px ${d.y.toFixed(1)}px)`;
      gate.transform = "";
      stops[stop].classList.toggle("full", open > 0.995);
      stops[stop].classList.toggle("open", open > 0.6);
      roll(stop, p > 0.47 && p < 0.995);
      portals[stop].style.setProperty("--s", soft(0.6, 0.74, p).toFixed(3));
      const w = soft(0.2, 0.36, p) * (1 - soft(0.86, 0.95, p));
      words[stop].style.setProperty("--w", w.toFixed(3));
      words[stop].style.visibility = w < 0.01 ? "hidden" : "visible";
      if (open > 0.995 && w > 0.99) letters[stop].settle();
      else letters[stop].step(dt, w, mx, my);
    };

    // Free view. The page holds still, the galaxy doesn't.
    const roam = (on: boolean) => {
      if (on === roaming) return;
      roaming = on;
      root.classList.toggle("free", on);
      document.documentElement.classList.toggle("held", on);
      scene?.roam(on);
      if (on) { scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: "instant" }); root.querySelector<HTMLElement>("[data-done]")!.focus({ preventScroll: true }); }
      else root.querySelector<HTMLElement>("[data-look]")!.focus({ preventScroll: true });
    };
    root.querySelector("[data-look]")!.addEventListener("click", () => roam(true), { signal });
    root.querySelector("[data-done]")!.addEventListener("click", () => roam(false), { signal });
    addEventListener("keydown", (e) => {
      if (!roaming) return;
      const k = ({ ArrowLeft: [-0.8, 0, 1], ArrowRight: [0.8, 0, 1], ArrowUp: [0, 0.6, 1], ArrowDown: [0, -0.6, 1], "+": [0, 0, 0.88], "=": [0, 0, 0.88], "-": [0, 0, 1.14] } as Record<string, [number, number, number]>)[e.key];
      if (e.key === "Escape") roam(false);
      else if (k) { e.preventDefault(); scene?.nudge(...k); }
    }, { signal });

    const bar = document.querySelector<HTMLButtonElement>(".orr-tour")!;
    root.querySelector("[data-tour]")!.addEventListener("click", () => {
      endTour?.();
      bar.hidden = false;
      endTour = playTour(() => { bar.hidden = true; endTour = undefined; }, (k) => bar.style.setProperty("--k", k.toFixed(4)));
    }, { signal });
    bar.addEventListener("click", () => endTour?.(), { signal });

    const land = () => { cancelAnimationFrame(flight); flight = 0; };
    const go = (i: number) => {
      const top = root.getBoundingClientRect().top + scrollY, to = top + (pace.hero + pace.stop * (i + 0.45)) * innerHeight, from = scrollY, t0 = performance.now(), ms = 1500 + 260 * Math.min(6, Math.abs(to - from) / innerHeight / pace.stop);
      land();
      load(i);
      const step = (now: number) => {
        const k = clamp((now - t0) / ms), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        scrollTo({ top: from + (to - from) * e, behavior: "instant" });
        flight = k < 1 ? requestAnimationFrame(step) : 0;
      };
      flight = requestAnimationFrame(step);
    };
    root.addEventListener("click", (e) => {
      const a = (e.target as Element).closest<HTMLElement>("[data-go]");
      if (!a) return;
      e.preventDefault();
      roam(false);
      go(Number(a.dataset.go));
    }, { signal });
    for (const n of ["wheel", "touchstart", "keydown"] as const) addEventListener(n, land, { signal, passive: true });
    addEventListener("resize", () => { if (shown >= 0 && shown < planets.length) letters[shown].measure(); }, { signal });
    films.forEach((v) => v?.addEventListener("playing", () => v.classList.add("on"), { signal }));

    void import("./scene").then(({ mountOrrery }) => {
      if (signal.aborted) return;
      const un = mountOrrery(canvas, stage, where, paint, () => canvas.classList.add("on"));
      if (un) { scene = un; root.classList.add("live"); } else plain();
    }).catch(plain);
    return () => { ac.abort(); land(); endTour?.(); roam(false); scene?.stop(); films.forEach((_, i) => drop(i)); };
  }, []);
  return null;
}
