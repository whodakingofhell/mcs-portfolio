"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import { sortProjects } from "@/lib/lens";
import { useLens } from "@/components/lens/LensProvider";
import { getGsap, MOTION_OK, DESKTOP, PHONE } from "./gsap";

const cover: Record<string, string> = {
  "skyland-real-estate": "/flash/search-light.webp",
  "ai-appointment-assistant": "/flash/book-light.webp",
  "paios-agent-ops": "/flash/flow-light.webp",
  "ui-ux-brand-graphics": "/flash/design-light.webp",
  "playvault-game-store": "/flash/playvault-home.webp",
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
            <Link href={`/work/${p.slug}`} className="hwork-media" aria-label={`Read the teardown: ${p.title}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover[p.slug] ?? "/flash/portfolio.webp"} alt="" loading="lazy" />
              <span data-stamp className="hwork-stamp" aria-hidden="true">
                Built.
              </span>
            </Link>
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
