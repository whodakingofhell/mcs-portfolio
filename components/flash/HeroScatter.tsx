"use client";

import { useEffect, useRef } from "react";
import { getGsap, MOTION_OK, PHONE } from "./gsap";

/** Screens that burst out of the hero into a 3D cloud as you scroll. Decorative. */
const cloud = [
  { src: "/flash/playvault-shop.webp", x: -38, y: -28, z: 120, r: -14 },
  { src: "/flash/portfolio.webp", x: 34, y: -32, z: 60, r: 10 },
  { src: "/flash/playvault-mobile.webp", x: -44, y: 22, z: 200, r: 8, tall: true },
  { src: "/flash/system.webp", x: 42, y: 26, z: 160, r: -9 },
  { src: "/flash/mascot.webp", x: -8, y: 40, z: 240, r: 4 },
  { src: "/flash/playvault-game.webp", x: 10, y: -44, z: 90, r: -6 },
  { src: "/flash/brand.webp", x: 50, y: -4, z: 220, r: 14 },
  { src: "/flash/components.webp", x: -52, y: -6, z: 140, r: -12 },
];

export function HeroScatter() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current;
    const hero = el?.closest("section");
    if (!el || !hero) return;
    const { gsap } = getGsap();
    const mm = gsap.matchMedia();
    mm.add({ motion: MOTION_OK, phone: PHONE }, (ctx) => {
      if (!ctx.conditions?.motion) return;
      // Phones: cards stay faint and push out to the edges so they never sit on top of the copy or buttons.
      const phone = Boolean(ctx.conditions?.phone);
      const peak = phone ? 0.35 : 1;
      const spread = phone ? 1.25 : 1;
      const cards = el.querySelectorAll<HTMLElement>("[data-cloud]");
      const thumbs = hero.querySelectorAll<HTMLElement>("[data-thumb]");
      const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8 } });
      thumbs.forEach((t, i) => {
        tl.to(t, { x: (i % 2 ? 1 : -1) * (120 + i * 40), y: -80 - i * 30, rotate: (i % 2 ? 18 : -18), scale: 1.8, opacity: 0, ease: "power2.in", duration: 1 }, 0);
      });
      cards.forEach((c, i) => {
        const d = cloud[i];
        tl.fromTo(
          c,
          { xPercent: -50, yPercent: -50, x: 0, y: 0, z: -400, scale: 0.4, rotate: 0, opacity: 0 },
          { x: `${d.x * spread}vw`, y: `${d.y * spread}vh`, z: d.z, scale: phone ? 0.8 : 1, rotate: d.r, opacity: peak, ease: "power2.out", duration: 0.6 },
          0.05 + i * 0.03,
        ).to(c, { opacity: 0, z: d.z + 300, duration: 0.3, ease: "power1.in" }, 0.7);
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={layer} aria-hidden="true" className="hero-cloud">
      {cloud.map((c) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={c.src} data-cloud src={c.src} alt="" loading="lazy" className={c.tall ? "hero-cloud-card is-tall" : "hero-cloud-card"} />
      ))}
    </div>
  );
}
