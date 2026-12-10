"use client";

import { useEffect, useRef } from "react";
import { getGsap, MOTION_OK, DESKTOP } from "./gsap";

const services = [
  { word: "Automation", detail: "Workflows that triage, route and follow up, with a person approving what matters." },
  { word: "Full-stack", detail: "Next.js and TypeScript apps with a real database, sign-in and alerts." },
  { word: "UI design", detail: "Interfaces and small design systems people understand at a glance." },
  { word: "AI agents", detail: "Assistants that draft, score and summarize inside rules you set." },
];

/** Giant stacked service words that open into four cards around the M. mark. */
export function Services() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
      const words = el.querySelectorAll("[data-sword]");
      const cards = el.querySelectorAll("[data-scard]");
      const mark = el.querySelector("[data-smark]");
      gsap.set(cards, { opacity: 0, scale: 0.6 });
      gsap.set(mark, { opacity: 0, scale: 0.4 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=160%", scrub: 0.6, pin: el.querySelector("[data-pin]") as HTMLElement },
      });
      tl.from(words, { yPercent: 60, opacity: 0, stagger: 0.08, duration: 0.3 })
        .to(words, { scale: 0.35, opacity: 0, y: (i) => (i - 1.5) * -40, stagger: 0.04, duration: 0.3 }, 0.55)
        .to(mark, { opacity: 1, scale: 1, duration: 0.35 }, 0.7)
        .to(cards, { opacity: 1, scale: 1, stagger: 0.05, duration: 0.3 }, 0.8);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="services" aria-labelledby="services-title" className="flash-services">
      <div data-pin className="container-page relative grid min-h-[100svh] content-center gap-10 py-16">
        <h2 id="services-title" className="sr-only">
          What I do
        </h2>
        <ul className="flash-services-words" aria-hidden="true">
          {services.map((s) => (
            <li key={s.word} data-sword>
              {s.word}
            </li>
          ))}
        </ul>
        <div className="flash-services-ring">
          <svg data-smark viewBox="0 0 64 64" aria-hidden="true" className="flash-services-mark">
            <rect width="64" height="64" rx="12" className="fill-ink" />
            <path d="M15 46V18l13 17 13-17v28" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="stroke-bg" />
            <circle cx="51" cy="44" r="4.5" className="fill-accent" />
          </svg>
          <ul className="flash-services-cards">
            {services.map((s) => (
              <li key={s.word} data-scard className="flash-card">
                <p className="font-mono text-xs uppercase tracking-wider text-accent">{s.word}</p>
                <p className="mt-2 text-ink">{s.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
