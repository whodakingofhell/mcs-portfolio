"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { projects } from "@/content/projects";
import { lenses } from "@/content/lenses";
import { sortProjects } from "@/lib/lens";
import { useLens } from "@/components/lens/LensProvider";
import { Tag } from "@/components/ui/Tag";

/** Lens-ordered teardown rows. Reorders with a FLIP transform when the lens changes. */
export function WorkList() {
  const { lens } = useLens();
  const ordered = sortProjects(projects, lens);
  const tools = new Set<string>(lens === "all" ? [] : lenses.find((l) => l.id === lens)?.tools ?? []);

  const rows = useRef(new Map<string, HTMLLIElement>());
  const prev = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rows.current.forEach((el, slug) => {
      const top = el.getBoundingClientRect().top;
      const before = prev.current.get(slug);
      if (!reduce && before !== undefined && before !== top) {
        el.animate(
          [{ transform: `translateY(${before - top}px)` }, { transform: "translateY(0)" }],
          { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        );
      }
      prev.current.set(slug, top);
    });
  }, [lens]);

  return (
    <ol className="border-t border-border">
      {ordered.map((p, i) => (
        <li
          key={p.slug}
          ref={(el) => {
            if (el) rows.current.set(p.slug, el);
            else rows.current.delete(p.slug);
          }}
          className="border-b border-border bg-bg"
        >
          <Link href={`/work/${p.slug}`} className="work-row group">
            <span className="font-mono text-xs text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
            <span className="grid gap-2">
              <span className="text-xl font-semibold text-ink">{p.title}</span>
              <span className="prose-measure text-ink-muted">{p.bottleneck}</span>
              <span className="flex flex-wrap gap-2 pt-1">
                {p.stack.map((t) => (
                  <Tag key={t} active={tools.has(t)}>
                    {t}
                  </Tag>
                ))}
              </span>
            </span>
            <span className="work-row-arrow font-mono text-sm text-ink-muted" aria-hidden="true">
              Read teardown →
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
