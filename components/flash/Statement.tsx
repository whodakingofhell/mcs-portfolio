"use client";

import { useEffect, useRef } from "react";
import { getGsap, MOTION_OK, DESKTOP, PHONE } from "./gsap";

const TEXT = "Support taught me where the hours go: the same reply typed again and again, the booking nobody saw. I build that work away.";

/** Pinned M. mark while the sentence lights up word by word (scroll-scrubbed). */
export function Statement() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    const build = (phone: boolean) => {
      const words = el.querySelectorAll<HTMLElement>("[data-word]");
      gsap.set(words, { opacity: 0.4 });
      const tl = gsap.timeline({
        scrollTrigger: phone
          ? { trigger: el, start: "top 75%", end: "bottom 45%", scrub: 0.5 }
          : { trigger: el, start: "top top", end: "+=140%", scrub: 0.6, pin: el.querySelector("[data-pin]") as HTMLElement },
      });
      tl.from(el.querySelector("[data-mark]"), { scale: 0.6, rotate: -18, opacity: 0, duration: 0.25 }, 0)
        .to(words, { opacity: 1, stagger: 0.05, duration: 0.2 }, 0.1);
    };
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => build(false));
    mm.add(`${MOTION_OK} and ${PHONE}`, () => build(true));
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} aria-label="Why I build" className="flash-statement">
      <div data-pin className="container-page grid min-h-[60svh] items-center lg:min-h-[100svh] gap-10 py-16 md:grid-cols-[auto_1fr] md:gap-16">
        <svg data-mark viewBox="0 0 64 64" aria-hidden="true" className="flash-mark h-28 w-28 md:h-56 md:w-56">
          <rect width="64" height="64" rx="12" className="fill-ink" />
          <path d="M15 46V18l13 17 13-17v28" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="stroke-bg" />
          <circle cx="51" cy="44" r="4.5" className="fill-accent" />
        </svg>
        <p className="flash-statement-text">
          {TEXT.split(" ").map((w, i) => (
            <span key={i} data-word>
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
