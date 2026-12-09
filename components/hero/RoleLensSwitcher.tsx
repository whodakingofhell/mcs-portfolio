"use client";

import { useState } from "react";
import { lenses } from "@/content/lenses";
import { projects } from "@/content/projects";
import { isLensId } from "@/lib/lens";
import { Tag } from "@/components/ui/Tag";
import { useLens } from "@/components/lens/LensProvider";

/** Hero control: the four lenses as a segmented radio group. */
export function LensControl() {
  const { lens, setLens } = useLens();
  const [announcement, setAnnouncement] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    if (!isLensId(next)) return;
    setLens(next);
    const label = lenses.find((l) => l.id === next)?.label ?? "";
    setAnnouncement(
      next === "all"
        ? `Showing all ${projects.length} projects.`
        : `Showing ${projects.length} projects. ${label} work is listed first.`,
    );
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-sm font-semibold text-ink">What are you hiring for?</legend>
      <div className="lens-options">
        {lenses.map((l) => (
          <label key={l.id} className="lens-option">
            <input
              type="radio"
              name="role-lens"
              value={l.id}
              checked={lens === l.id}
              onChange={handleChange}
              className="sr-only"
            />
            {l.label}
          </label>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </fieldset>
  );
}

/** Shown above the work list: what the active lens focuses on. */
export function LensSummary() {
  const { lens } = useLens();
  const active = lenses.find((l) => l.id === lens) ?? lenses[0];
  return (
    <div key={lens} className="swap-in grid gap-3">
      <p className="prose-measure text-lg text-ink">{active.pitch}</p>
      <ul className="flex flex-wrap gap-2" aria-label={`Tools for ${active.label}`}>
        {active.tools.map((tool) => (
          <li key={tool}>
            <Tag active={lens !== "all"}>{tool}</Tag>
          </li>
        ))}
      </ul>
    </div>
  );
}
