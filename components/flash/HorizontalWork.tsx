"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { projects } from "@/content/projects";
import { sortProjects } from "@/lib/lens";
import { useLens } from "@/components/lens/LensProvider";
import { getGsap, MOTION_OK, DESKTOP } from "./gsap";

const cover: Record<string, string> = {
  "skyland-real-estate": "/flash/search-light.webp",
  "ai-appointment-assistant": "/flash/book-light.webp",
  "paios-agent-ops": "/flash/flow-light.webp",
  "ui-ux-brand-graphics": "/flash/design-light.webp",
  "playvault-game-store": "/flash/playvault-home.webp",
};

/**
 * Pinned sideways scroll of project cards on a light band, each stamped "BUILT.".
 * Desktop with motion only; phones and reduced motion get the plain list (CSS decides).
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
    return () => mm.revert();
  }, [lens]);

  return (
    <div ref={root} className="hwork band-light">
      <div data-track className="hwork-track">
        <div className="hwork-intro">
          <p className="font-mono text-xs uppercase tracking-wider text-accent">Selected work</p>
          <h2 className="hwork-intro-title">Projects I built, written up as teardowns</h2>
          <p className="text-ink-muted">Scroll sideways through them. Each card opens the full story.</p>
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
    </div>
  );
}
