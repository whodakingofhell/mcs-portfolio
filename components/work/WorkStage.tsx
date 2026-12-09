"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { projects } from "@/content/projects";
import { lenses } from "@/content/lenses";
import { sortProjects } from "@/lib/lens";
import { useLens } from "@/components/lens/LensProvider";
import { Tag } from "@/components/ui/Tag";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PropertyFilterStudy } from "@/components/motion/studies/PropertyFilterStudy";
import { BookingStudy } from "@/components/motion/studies/BookingStudy";
import { JobMatchStudy } from "@/components/motion/studies/JobMatchStudy";
import { TypeStudy } from "@/components/motion/studies/TypeStudy";
import { ViewCursor } from "./ViewCursor";
import { StageRender } from "./StageRender";

/** Blender loop per project (public/3d). Projects without one fall back to their motion study. */
const renders: Record<string, { name: string; label: string }> = {
  "skyland-real-estate": { name: "search", label: "3D render: small ceramic houses on a pedestal with a cobalt magnifier, slowly turning" },
  "ai-appointment-assistant": { name: "book", label: "3D render: a stack of ceramic calendar tiles with a cobalt marker, slowly turning" },
  "job-locator-system": { name: "match", label: "3D render: a white ring and a cobalt ring linked together, slowly turning" },
  "ui-ux-brand-graphics": { name: "design", label: "3D render: a sculpted letter M with a cobalt dot, slowly turning" },
};

/** Loops that have been rendered into public/3d so far. */
const READY = new Set(["search", "book", "match", "design"]);

/** The motion study that stands in for each project's visual until real renders exist. */
const visuals: Record<string, ComponentType> = {
  "skyland-real-estate": PropertyFilterStudy,
  "ai-appointment-assistant": BookingStudy,
  "job-locator-system": JobMatchStudy,
  "ui-ux-brand-graphics": TypeStudy,
};

/**
 * Pinned work stage (desktop, tall screens). The section sticks while you scroll;
 * each project gets one screen of scroll, with a huge verb, its motion study, and
 * a short summary. Phones and short screens get <WorkList> instead (CSS decides).
 */
export function WorkStage() {
  const { lens } = useLens();
  const router = useRouter();
  const ordered = sortProjects(projects, lens);
  const tools = new Set<string>(lens === "all" ? [] : lenses.find((l) => l.id === lens)?.tools ?? []);
  const n = ordered.length;

  const outer = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = outer.current;
    const pin = sticky.current;
    if (!el || !pin) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      const travel = rect.height - pin.offsetHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, (top - rect.top) / travel)) : 0;
      const i = Math.min(n - 1, Math.floor(p * n));
      el.style.setProperty("--stage-p", p.toFixed(4));
      el.style.setProperty("--stage-local", (p * n - i).toFixed(4));
      setActive(i);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [n]);

  /** Jump to a project's slice of the scroll. Keeps keyboard users from tabbing past the stage. */
  function goTo(i: number) {
    const el = outer.current;
    const pin = sticky.current;
    if (!el || !pin) return;
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    const travel = el.offsetHeight - pin.offsetHeight;
    const y = window.scrollY + el.getBoundingClientRect().top - top + ((i + 0.5) / n) * travel;
    window.scrollTo({ top: y });
  }

  function openFromVisual(e: React.MouseEvent, slug: string) {
    if ((e.target as Element).closest("button, a")) return;
    router.push(`/work/${slug}`);
  }

  const state = (i: number) => (i === active ? "active" : i < active ? "before" : "after");

  return (
    <div ref={outer} className="work-stage" style={{ "--stage-n": n } as React.CSSProperties}>
      <div ref={sticky} className="work-stage-pin">
        <nav className="work-stage-index" aria-label="Projects">
          <ol>
            {ordered.map((p, i) => (
              <li key={p.slug}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={i === active ? "true" : undefined}
                  aria-label={`${p.stageWord}: ${p.title}`}
                  className="work-stage-step tap"
                >
                  <span className="font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-sm font-medium">{p.stageWord}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="work-stage-words" aria-hidden="true">
          {ordered.map((p, i) => (
            <span key={p.slug} className="work-stage-word rm-fade" data-state={state(i)}>
              {p.stageWord}
            </span>
          ))}
        </div>

        <div className="work-stage-visuals">
          {ordered.map((p, i) => {
            const Visual = visuals[p.slug];
            const render = renders[p.slug] && READY.has(renders[p.slug].name) ? renders[p.slug] : undefined;
            return (
              <div
                key={p.slug}
                className="work-stage-visual rm-fade"
                data-state={state(i)}
                data-cursor-view=""
                inert={i !== active}
                onClick={(e) => openFromVisual(e, p.slug)}
              >
                {render ? (
                  <StageRender name={render.name} label={render.label} />
                ) : p.media ? (
                  <StageRender clip={p.media} label={p.media.label} caption={p.media.caption} />
                ) : Visual ? (
                  <Visual />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="work-stage-meta">
          {ordered.map((p, i) => (
            <article key={p.slug} className="work-stage-card rm-fade" data-state={state(i)} inert={i !== active}>
              <ul className="work-stage-tags" aria-label="Stack">
                {p.stack.map((t) => (
                  <li key={t}>
                    <Tag active={tools.has(t)}>{t}</Tag>
                  </li>
                ))}
              </ul>
              <div className="work-stage-cta">
                <ButtonLink href={`/work/${p.slug}`}>Read the teardown</ButtonLink>
              </div>
              <div className="work-stage-text">
                <h3 className="text-lg font-semibold text-ink">{p.title}</h3>
                <p className="text-sm text-ink-muted">{p.bottleneck}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="work-stage-progress" aria-hidden="true" />
      </div>
      <ViewCursor />
    </div>
  );
}
