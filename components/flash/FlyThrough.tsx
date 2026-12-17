"use client";

import { useEffect, useRef } from "react";
import { getGsap, MOTION_OK, DESKTOP, PHONE } from "./gsap";

/* Studio renders of real project screens. They grow to most of the screen as they pass, so they ship at 1920 wide. */
const shots = [
  { src: "playvault-duo", x: -30, y: -18 },
  { src: "skyland-phone", x: 28, y: -22 },
  { src: "appointment-laptop", x: -26, y: 20 },
  { src: "paios-laptop", x: 30, y: 18 },
  { src: "shadeline-duo", x: -6, y: -30 },
  { src: "kanto-phone", x: 8, y: 28 },
  { src: "leaddesk-laptop", x: -36, y: 2 },
  { src: "uiux-laptop", x: 36, y: -2 },
];

/** "Built and shipped": screens fly past in depth while the line holds the centre. */
export function FlyThrough() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
      const imgs = el.querySelectorAll<HTMLElement>("[data-fly]");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=180%", scrub: 0.8, pin: el.querySelector("[data-pin]") as HTMLElement },
      });
      tl.from(el.querySelector("[data-fly-title]"), { scale: 0.7, opacity: 0, duration: 0.2 }, 0);
      imgs.forEach((img, i) => {
        const s = shots[i];
        tl.fromTo(
          img,
          { xPercent: -50, yPercent: -50, x: `${s.x * 0.3}vw`, y: `${s.y * 0.3}vh`, z: -1600, opacity: 0 },
          { x: `${s.x * 1.6}vw`, y: `${s.y * 1.6}vh`, z: 700, opacity: 1, ease: "power1.in", duration: 0.55 },
          0.05 + i * 0.06,
        ).to(img, { opacity: 0, duration: 0.08 }, 0.05 + i * 0.06 + 0.47);
      });
    });
    mm.add(`${MOTION_OK} and ${PHONE}`, () => {
      // No pin on phones: the screens fly out from behind the line while the section crosses the screen.
      const imgs = el.querySelectorAll<HTMLElement>("[data-fly]");
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", end: "bottom 10%", scrub: 0.6 } });
      tl.from(el.querySelector("[data-fly-title]"), { scale: 0.8, opacity: 0, duration: 0.25 }, 0);
      imgs.forEach((img, i) => {
        const s = shots[i];
        tl.fromTo(
          img,
          { xPercent: -50, yPercent: -50, x: 0, y: 0, z: -900, opacity: 0 },
          { x: `${s.x * 1.4}vw`, y: `${s.y * 0.9}svh`, z: 300, opacity: 0.9, ease: "power1.in", duration: 0.5 },
          0.05 + i * 0.05,
        ).to(img, { opacity: 0, duration: 0.1 }, 0.05 + i * 0.05 + 0.42);
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} aria-label="Built and shipped" className="flash-fly">
      <div data-pin className="flash-fly-stage">
        <div className="flash-fly-depth" aria-hidden="true">
          {shots.map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={s.src}
              data-fly
              src={`/scenes/${s.src}-960.webp`}
              srcSet={`/scenes/${s.src}-960.webp 960w, /scenes/${s.src}-1920.webp 1920w`}
              sizes="(min-width: 64rem) 100vw, 60vw"
              width={1920}
              height={1200}
              alt=""
              loading="lazy"
              className="flash-fly-img"
            />
          ))}
        </div>
        <p data-fly-title className="flash-fly-title">
          Built
          <br />
          and shipped
        </p>
      </div>
    </section>
  );
}
