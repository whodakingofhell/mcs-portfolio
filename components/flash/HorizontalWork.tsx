"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import { sortProjects } from "@/lib/lens";
import { useLens } from "@/components/lens/LensProvider";
import { getGsap, MOTION_OK, DESKTOP, PHONE } from "./gsap";
import { HoverDepth } from "@/components/motion/HoverDepth";

/* Studio renders of a laptop or phone showing each project's real screens (blender/devices.py). */
const cover: Record<string, string> = {
  "skyland-real-estate": "skyland-phone",
  "ai-appointment-assistant": "appointment-laptop",
  "paios-agent-ops": "paios-laptop",
  "ui-ux-brand-graphics": "uiux-laptop",
  "playvault-game-store": "playvault-duo",
};

/**
 * Pinned sideways scroll of project cards on a light band, each stamped "BUILT.".
 * Desktop: pinned and scroll-scrubbed. Phones: the same cards as a native swipe strip,
 * each stamp landing as its card snaps into view. Reduced motion gets the plain list (CSS decides).
 */
export function HorizontalWork() {
  const { lens } = useLens();
  const ordered = sortProjects(projects, lens);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { gsap, ScrollTrigger } = getGsap();
    const mm = gsap.matchMedia();
    mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
      const track = el.querySelector<HTMLElement>("[data-track]")!;
      const distance = () => track.scrollWidth - el.clientWidth;
      const move = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: () => `+=${distance()}`, scrub: 0.6, pin: true, invalidateOnRefresh: true },
      });
      el.querySelectorAll<HTMLElement>("[data-stamp]").forEach((s) => {
        gsap.fromTo(
          s,
          { scale: 1.8, rotate: -24, opacity: 0 },
          { scale: 1, rotate: -8, opacity: 1, ease: "back.out(2)", scrollTrigger: { trigger: s, containerAnimation: move, start: "left 75%", end: "left 55%", scrub: 0.4 } },
        );
      });
      // Each render drifts inside its frame as the row slides past, so the photo reads deeper than the card.
      el.querySelectorAll<HTMLElement>("[data-par]").forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: 6 },
          { xPercent: -6, ease: "none", scrollTrigger: { trigger: img.parentElement, containerAnimation: move, start: "left right", end: "right left", scrub: true } },
        );
      });
      return () => ScrollTrigger.refresh();
    });
    mm.add(`${MOTION_OK} and ${PHONE}`, () => {
      const cards = el.querySelectorAll<HTMLElement>(".hwork-card");
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.target.classList.toggle("is-in", e.intersectionRatio > 0.6)),
        { root: el, threshold: [0, 0.6, 1] },
      );
      cards.forEach((c) => io.observe(c));
      const onScroll = () => {
        const max = el.scrollWidth - el.clientWidth;
        el.style.setProperty("--hwork-p", String(max > 0 ? el.scrollLeft / max : 0));
      };
      el.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        io.disconnect();
        el.removeEventListener("scroll", onScroll);
      };
    });
    return () => mm.revert();
  }, [lens]);

  return (
    <div ref={root} className="hwork band-light">
      <div data-track className="hwork-track">
        <div className="hwork-intro">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Selected work</p>
          <h2 className="hwork-intro-title">Projects I built, written up as teardowns</h2>
          <p className="text-ink-muted">
            <span className="hwork-hint-desk">Scroll sideways through them.</span>
            <span className="hwork-hint-phone">Swipe through them.</span> Each card opens the full story.
          </p>
        </div>
        {ordered.map((p) => (
          <article key={p.slug} className="hwork-card">
            <HoverDepth>
              <Link href={`/work/${p.slug}`} className="hwork-media" aria-label={`Read the teardown: ${p.title}`}>
                <span data-par className="hwork-par">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/scenes/${cover[p.slug] ?? "playvault-duo"}-960.webp`}
                    srcSet={`/scenes/${cover[p.slug] ?? "playvault-duo"}-960.webp 960w, /scenes/${cover[p.slug] ?? "playvault-duo"}-1920.webp 1920w`}
                    sizes="(min-width: 64rem) 44vw, 82vw"
                    width={1920}
                    height={1200}
                    alt=""
                    loading="lazy"
                  />
                </span>
                <span className="hdepth-glare" aria-hidden="true" />
                <span data-stamp className="hwork-stamp" aria-hidden="true">
                  Built.
                </span>
              </Link>
            </HoverDepth>
            <div className="grid gap-1">
              <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">{p.stageWord}</p>
              <h3 className="text-2xl font-semibold text-ink">{p.title}</h3>
              <p className="text-ink-muted">{p.outcome}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="hwork-progress" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
