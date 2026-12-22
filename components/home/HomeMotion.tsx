"use client";

import { useEffect } from "react";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Everything scroll-linked on the home page below the opening shot: the backdrop that goes white, night, galaxy, white;
 * the stacked case cards; and smooth wheel scrolling. Transforms and opacity only, one read pass then one write pass.
 */
export function HomeMotion() {
  useEffect(() => {
    const home = document.querySelector<HTMLElement>(".home");
    if (!home) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop = () => {};
    let dead = false;
    const top = () => window.scrollTo({ top: 0, behavior: "auto" });
    addEventListener("mcs:top", top);

    // Wheel mice get smooth steps. Touch and trackpads keep the browser's own scrolling feel.
    if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      import("lenis").then(({ default: Lenis }) => {
        if (dead) return;
        const l = new Lenis({ autoRaf: true, lerp: 0.13, anchors: true, prevent: (n) => !!n.closest?.("dialog") });
        stop = () => l.destroy();
      });
    }
    if (still) return () => { dead = true; removeEventListener("mcs:top", top); };

    const q = (s: string) => home.querySelector<HTMLElement>(s)!;
    const white = q(".hb-white"), night = q(".hb-night"), flare = q(".hb-flare"), back = q(".home-back");
    const offers = q('[data-tone="black"]'), galaxy = q('[data-tone="galaxy"]'), end = q('[data-tone="flare"]');
    const list = q(".stack");
    const cards = Array.from(list.children) as HTMLElement[];
    const inner = cards.map((c) => c.firstElementChild as HTMLElement);
    const fine = matchMedia("(min-width: 60rem) and (pointer: fine)").matches;
    const media = cards.map((c) => c.querySelector<HTMLElement>(".m"));
    const set = cards.map(() => ({ tr: "", q: "" })); // last values written, so an unchanged card costs nothing
    let raf = 0, was = "";

    const paint = () => {
      raf = 0;
      const v = innerHeight, w = innerWidth;
      const box = home.getBoundingClientRect();
      if (box.top > v || box.bottom < 0) return;
      const o = offers.getBoundingClientRect().top, g = galaxy.getBoundingClientRect().top, e = end.getBoundingClientRect().top;
      const tops = cards.map((c) => c.getBoundingClientRect());

      // Night climbs over the page like a horizon: a circle whose top edge tracks the section's top.
      const size = Math.max(w * 2.6, v * 2.2), dip = size / 2 - Math.sqrt((size / 2) ** 2 - (w / 2) ** 2);
      const covered = o < -dip - 4;
      night.style.transform = `translate3d(-50%, ${covered ? -dip - 60 : o}px, 0) scale(${size / 1000})`;
      night.style.opacity = String(1 - clamp((v * 0.95 - g) / (v * 0.75)));
      night.style.visibility = o > v || g < v * 0.2 ? "hidden" : "visible";
      // White light opens from the galaxy's core for the last section.
      const f = clamp((v * 1.05 - e) / (v * 0.85)), ff = f * f * (3 - 2 * f);
      flare.style.transform = `translate(-50%, -50%) scale(${(ff * Math.hypot(w, v) * 1.75) / 1000})`;
      flare.style.visibility = f > 0 ? "visible" : "hidden";
      const state = f === 1 ? "end" : covered ? (g < v * 0.95 ? "open" : "night") : "white";
      if (state !== was) {
        white.style.visibility = state === "white" ? "visible" : "hidden";
        back.style.background = state === "end" ? "#fff" : state === "night" ? "#000" : "none";
        was = state;
      }

      for (let i = 0; i < cards.length; i++) {
        const r = tops[i], n = tops[i + 1];
        if (r.top > v * 1.2 || r.bottom < -v * 0.2) continue;
        const p = n ? clamp(1 - (n.top - r.top) / (r.height * 1.02)) : 0; // how far the next card has covered this one
        const s = inner[i].style;
        s.filter = fine && p > 0.02 && p < 1 ? `blur(${(p * 7).toFixed(1)}px)` : "";
        s.visibility = p === 1 ? "hidden" : "";
        // Dwell: 0 as the card arrives, 1 as the next one starts to cover it.
        const gap = n ? n.top - r.bottom : 0;
        const q = clamp((v - r.top) / (v * 0.9)) * 0.5 + (n ? clamp(1 - gap / (v * 0.55)) * 0.5 : 0);
        const lean = 1 - clamp((v - r.top) / (v * 0.8)); // how far it still leans back on arrival
        const tr = `perspective(1600px) rotateX(${(lean * -38).toFixed(2)}deg) scale(${(1 - p * 0.07 - lean * 0.06).toFixed(4)})`;
        if (tr !== set[i].tr) s.transform = set[i].tr = tr;
        const qs = q.toFixed(3);
        if (qs !== set[i].q) media[i]?.style.setProperty("--q", (set[i].q = qs));
      }
    };
    const kick = () => { raf ||= requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    const ro = new ResizeObserver(kick);
    ro.observe(home);
    return () => {
      dead = true;
      stop();
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      removeEventListener("mcs:top", top);
    };
  }, []);
  return null;
}
