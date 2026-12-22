"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ring } from "@/content/home";
import { SectionHead } from "./Rise";

const GAP = 0.2; // in panel heights
const SPAN = ring.items.reduce((s, i) => s + i.w / i.h + GAP, 0);
const RADIUS = SPAN / (2 * Math.PI);
let run = 0;
const placed = ring.items.map((i) => {
  const w = i.w / i.h, deg = ((run + (w + GAP) / 2) / SPAN) * 360;
  run += w + GAP;
  return { ...i, ratio: w, deg };
});

/** Every other real screen, standing in a circle around the galaxy's core. Scroll or drag to turn it; at the end it falls in. */
export function Ring() {
  const sec = useRef<HTMLElement>(null);
  const drum = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const s = sec.current, d = drum.current;
    if (!s || !d || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    s.dataset.live = "";
    const panels = Array.from(d.children) as HTMLElement[];
    const pics = panels.map((q) => q.querySelector("img")!), caps = panels.map((q) => q.querySelector("span")!);
    const seen: number[] = [];
    let raf = 0, turn = 0, spin = 0, vel = 0, x0 = 0, down = false, moved = 0, last = 0;
    const paint = (now: number) => {
      raf = 0;
      const b = s.getBoundingClientRect(), v = innerHeight;
      if (b.top > v || b.bottom < 0) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const p = Math.max(0, Math.min(1, -b.top / (b.height - v)));
      if (!down) { spin += vel * dt; vel += (-7 - vel) * Math.min(1, dt * 1.6); } // idles at a slow drift
      const want = -p * 300, fall = Math.max(0, (p - 0.8) / 0.2), f = fall * fall;
      turn += (want - turn) * Math.min(1, dt * 9);
      const a = turn + spin - f * 200;
      d.style.transform = `translateZ(calc(var(--h) * ${-RADIUS})) rotateX(${-7 - f * 50}deg) rotateY(${a}deg) scale3d(${1 - f}, ${1 - f}, ${1 - f})`;
      d.style.opacity = String(1 - f * f);
      panels.forEach((el, i) => {
        const c = Math.cos(((placed[i].deg + a) * Math.PI) / 180);
        // Panels at the back go dark, not see-through, so they never muddy the ones in front.
        const key = Math.round(c * 50);
        if (key === seen[i]) return;
        seen[i] = key;
        pics[i].style.opacity = (0.56 + 0.44 * c).toFixed(3);
        caps[i].style.opacity = Math.max(0, Math.min(1, c * 9 - 7.9)).toFixed(3);
        el.style.pointerEvents = c > 0.3 ? "auto" : "none";
      });
      if (!document.hidden) raf = requestAnimationFrame(paint);
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(paint); } };
    const onDown = (e: PointerEvent) => { down = true; moved = 0; x0 = e.clientX; vel = 0; };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      x0 = e.clientX; moved += Math.abs(dx); spin += dx * 0.13; vel = dx * 7;
    };
    const onUp = () => { down = false; };
    const onClick = (e: MouseEvent) => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } };
    // Keyboard: bring the focused panel to the front.
    const onFocus = (e: FocusEvent) => {
      const i = panels.findIndex((q) => q.contains(e.target as Node));
      if (i < 0 || !(e.target as Element).matches(":focus-visible")) return;
      spin = -placed[i].deg - turn; vel = 7;
    };
    const stage = d.parentElement!;
    const drag = (e: Event) => e.preventDefault();
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("dragstart", drag);
    stage.addEventListener("click", onClick, true);
    d.addEventListener("focusin", onFocus);
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    addEventListener("scroll", kick, { passive: true });
    document.addEventListener("visibilitychange", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      raf = 1;
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("dragstart", drag);
      stage.removeEventListener("click", onClick, true);
      d.removeEventListener("focusin", onFocus);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("scroll", kick);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);
  return (
    <section ref={sec} id="more" aria-labelledby="more-title" className="sec on-dark sec-ring" data-tone="galaxy" data-galaxy="">
      <div className="ring-pin">
        <SectionHead id="more-title" name={ring.name} headline={ring.headline} />
        <div className="ring-stage">
          <ul ref={drum} className="ring">
            {placed.map((i) => (
              <li key={i.img} style={{ "--ratio": i.ratio, "--deg": `${i.deg}deg`, "--rad": RADIUS } as React.CSSProperties}>
                <Link href={i.href} draggable={false}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <b><img src={`/design/ui/${i.img}-sm.webp`} srcSet={`/design/ui/${i.img}-sm.webp ${i.w > i.h ? 960 : 390}w, /design/ui/${i.img}.webp ${i.w > i.h ? 1920 : 780}w`} sizes={i.w > 3 * i.h ? "180vw" : i.w > i.h ? "(min-width: 60rem) 37vw, 84vw" : "(min-width: 60rem) 11vw, 24vw"} width={i.w} height={i.h} alt="" loading="lazy" decoding="async" draggable={false} /></b>
                  <span>{i.title}{i.concept ? <small> Concept</small> : null}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
