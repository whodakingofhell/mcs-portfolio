"use client";

import { useEffect, useRef, useState } from "react";
import { services, servicesIntro } from "@/content/services";
import { SectionHead } from "./Rise";
import { Triage, Listings, Tokens, Lantern } from "./demos";

const DEMOS = { automation: Triage, fullstack: Listings, systems: Tokens, threed: Lantern };
const N = services.length;

/** Four cards over the galaxy. The front one is live; the others wait behind it. Moves on by itself until someone touches it. */
export function Services() {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState(false);
  const deck = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);

  useEffect(() => {
    setAuto(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    if (deck.current) io.observe(deck.current);
    return () => io.disconnect();
  }, []);

  const go = (d: number) => { setAuto(false); setAt((a) => (a + d + N) % N); };

  return (
    <section id="services" aria-labelledby="services-title" className="sec on-dark sec-services" data-tone="galaxy" data-galaxy="">
      <SectionHead id="services-title" name={servicesIntro.name} headline={servicesIntro.headline} />
      <div
        ref={deck}
        className="deck"
        role="group"
        aria-roledescription="carousel"
        aria-label="Services"
        onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocusCapture={() => setAuto(false)}
      >
        {services.map((s, i) => {
          const Demo = DEMOS[s.id];
          const d = (i - at + N) % N;
          return (
            <article key={s.id} className="svc" data-d={d === 3 ? "-1" : d} inert={d !== 0} aria-roledescription="slide" aria-label={`${i + 1} of ${N}: ${s.title}`}
              onClick={() => setAuto(false)}
              onTouchStart={(e) => { x0.current = (e.target as HTMLElement).closest(".svc-demo") ? null : e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (x0.current === null) return;
                const dx = e.changedTouches[0].clientX - x0.current;
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
              }}>
              <div className="svc-copy">
                <h3 className="display-2">{s.title}</h3>
                <p>{s.text}</p>
                <p className="svc-tools">{s.tools}</p>
              </div>
              <div className="svc-demo">
                <Demo active={d === 0 && seen} />
                <p className="svc-hint">{s.hint}</p>
              </div>
            </article>
          );
        })}
      </div>
      <div className="deck-nav">
        <button type="button" onClick={() => go(-1)} aria-label="Previous service"><Arrow flip /></button>
        <p aria-live={auto ? "off" : "polite"}><span className="sr-only">{services[at].title}, </span>{at + 1}/{N}</p>
        <button type="button" onClick={() => go(1)} aria-label="Next service"><Arrow /></button>
        <span className="deck-bar" aria-hidden="true">
          {auto ? <i key={at} style={{ animationPlayState: seen && !hover ? "running" : "paused" }} onAnimationEnd={() => setAt((a) => (a + 1) % N)} /> : null}
        </span>
        <button type="button" className="deck-auto" onClick={() => setAuto(!auto)}>{auto ? "Pause" : "Play"}</button>
      </div>
    </section>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M3 12h17M14 5.5 20.5 12 14 18.5" />
    </svg>
  );
}
