"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getGsap, MOTION_OK, DESKTOP } from "@/components/flash/gsap";
import { BAND } from "@/content/media";

const STRIPS = 6;
const [SCENE, PHONE] = BAND;

/**
 * The 3D scene is the page background behind the hero: a Blender loop on a sticky layer with a scrim
 * for the text. Scrolling past the hero clears the scrim, then the phone render steps in, column by column.
 * Small screens and reduced motion get the still frame and a plain image instead.
 */
export function Backdrop({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const [play, setPlay] = useState(false);

  // Theme decides which loop; motion, width and data saver decide whether a video plays at all.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setTheme(html.dataset.theme === "light" ? "light" : "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setPlay(matchMedia(`${MOTION_OK} and (min-width: 48rem)`).matches && !conn?.saveData);
    return () => mo.disconnect();
  }, []);

  // Decode only while the layer is on screen.
  useEffect(() => {
    const el = root.current, v = video.current;
    if (!el || !v || !play) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(el);
    return () => io.disconnect();
  }, [play, theme]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap, ScrollTrigger } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
      const hero = el.querySelector<HTMLElement>("#top");
      const reveal = el.querySelector<HTMLElement>("[data-reveal]");
      const strips = el.querySelectorAll<HTMLElement>("[data-strip]");
      const caps = el.querySelectorAll<HTMLElement>("[data-cap]");
      gsap.set(strips, { y: 0, yPercent: 101 });
      gsap.set(caps[1], { autoAlpha: 0, y: 16 });
      gsap.to("[data-scrim]", { opacity: 0, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom 20%", scrub: true } });
      gsap.fromTo("[data-scene]", { scale: 1.08 }, { scale: 1, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      gsap.timeline({ scrollTrigger: { trigger: reveal, start: "top top", end: "bottom bottom", scrub: 0.6 } })
        .to(strips, { yPercent: 0, duration: 0.5, stagger: 0.07, ease: "power2.inOut" }, 0.35)
        .to(caps[0], { autoAlpha: 0, y: -16, duration: 0.15 }, 0.4)
        .to(caps[1], { autoAlpha: 1, y: 0, duration: 0.15 }, 0.75);
    });
    // Slow depth parallax: the scene drifts a few pixels against the pointer (fine pointers only).
    mm.add(`${MOTION_OK} and ${DESKTOP} and (pointer: fine)`, () => {
      const layer = el.querySelector<HTMLElement>("[data-parallax]");
      if (!layer) return;
      const mx = gsap.quickTo(layer, "x", { duration: 1.2, ease: "power3.out" });
      const my = gsap.quickTo(layer, "y", { duration: 1.2, ease: "power3.out" });
      const move = (e: PointerEvent) => { mx((e.clientX / innerWidth - 0.5) * -24); my((e.clientY / innerHeight - 0.5) * -14); };
      window.addEventListener("pointermove", move, { passive: true });
      return () => window.removeEventListener("pointermove", move);
    });
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { window.clearTimeout(t); mm.revert(); };
  }, []);

  const base = `/3d/${SCENE.themed}-${theme ?? "dark"}`;
  return (
    <div ref={root} className="bground">
      <div className="bground-layer" aria-hidden="true">
        <div className="bground-sticky">
        <div data-scene className="bground-scene">
          <div data-parallax className="bground-parallax">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/3d/${SCENE.themed}-dark.jpg`} srcSet={`/3d/${SCENE.themed}-dark-1280.jpg 1280w, /3d/${SCENE.themed}-dark.jpg 1920w`} sizes="100vw" alt="" className="only-dark" fetchPriority="high" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/3d/${SCENE.themed}-light.jpg`} srcSet={`/3d/${SCENE.themed}-light-1280.jpg 1280w, /3d/${SCENE.themed}-light.jpg 1920w`} sizes="100vw" alt="" className="only-light" loading="lazy" />
          {play && theme && (
            <video key={theme} ref={video} muted loop playsInline preload="auto" poster={`${base}.jpg`}>
              <source src={`${base}.webm`} type="video/webm" />
              <source src={`${base}.mp4`} type="video/mp4" />
            </video>
          )}
          </div>
        </div>
        <div className="bground-phone">
          {Array.from({ length: STRIPS }, (_, i) => (
            <span key={i} data-strip style={{ ["--i" as string]: i, backgroundImage: `url(${PHONE.image!.src})` }} />
          ))}
        </div>
        <div data-scrim className="bground-scrim" />
        </div>
      </div>

      {children}

      <section id="renders" data-reveal className="bground-reveal" aria-label="3D renders">
        <div className="bground-reveal-pin">
          {[SCENE, PHONE].map((m, i) => (
            <div key={m.slug} data-cap className="bground-cap">
              <span className="bground-n">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-base font-medium">{m.title}</span>
                <span className="block text-sm opacity-80">{i === 0 ? "The scene behind this page. 3D loop made in Blender." : "3D render made for this site in Blender."}</span>
              </span>
              <Link href={`/watch/${m.slug}`} className="bground-open">
                Open on its own page<span className="sr-only">: {m.title}</span>
              </Link>
            </div>
          ))}
          {/* Small screens and reduced motion: the phone render as a plain image. */}
          <figure className="bground-still">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHONE.image!.small} srcSet={`${PHONE.image!.small} 1080w, ${PHONE.image!.src} 1920w`} sizes="100vw" width={1920} height={1080} alt={PHONE.alt} loading="lazy" decoding="async" />
          </figure>
        </div>
      </section>
    </div>
  );
}
