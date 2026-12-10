"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { getGsap, MOTION_OK, DESKTOP } from "@/components/flash/gsap";
import { BAND } from "@/content/media";

/**
 * Full-width band of Blender stills under the hero. On wide screens with motion allowed it pins,
 * the first still eases back and the second wipes in from the right. Otherwise the stills stack.
 */
export function RenderBand() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap, ScrollTrigger } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
      const frames = el.querySelectorAll<HTMLElement>("[data-frame]");
      const caps = el.querySelectorAll<HTMLElement>("[data-cap]");
      gsap.set(frames[1], { clipPath: "inset(0 0 0 100%)" });
      gsap.set(caps[1], { opacity: 0, y: 16 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=120%", scrub: 0.6, pin: el.querySelector("[data-pin]") as HTMLElement },
      });
      tl.to(frames[0].querySelector("img"), { scale: 1.08, duration: 1 }, 0)
        .to(frames[1], { clipPath: "inset(0 0 0 0%)", duration: 0.7, ease: "power2.inOut" }, 0.15)
        .to(caps[0], { opacity: 0, y: -16, duration: 0.25 }, 0.3)
        .to(caps[1], { opacity: 1, y: 0, duration: 0.25 }, 0.6);
    });
    // Images settle late: keep pin math right for the sections below.
    const imgs = el.querySelectorAll("img");
    const refresh = () => ScrollTrigger.refresh();
    imgs.forEach((i) => i.addEventListener("load", refresh, { once: true }));
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="renders" aria-label="3D renders" className="render-band">
      <div data-pin className="render-band-pin">
        {BAND.map((m, i) => (
          <figure key={m.slug} data-frame className="render-band-frame">
            <img
              src={m.image!.src}
              srcSet={`${m.image!.small} 1080w, ${m.image!.src} 1920w`}
              sizes="100vw"
              width={1920}
              height={1080}
              alt={m.alt}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
            />
            <figcaption data-cap className="render-band-cap">
              <span className="render-band-n">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-base font-medium">{m.title}</span>
                <span className="block text-sm opacity-75">3D render made for this site in Blender.</span>
              </span>
              <Link href={`/watch/${m.slug}`} className="render-band-open">Open on its own page</Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
