"use client";

import { MotionStage } from "../MotionStage";
import { sceneFade, step, track, EASE_IN_OUT, type Timeline } from "../timeline";

const D = 8600;
const chips = [
  { label: "Quezon City", x: 20, w: 96 },
  { label: "3 bedrooms", x: 124, w: 90 },
];
const COLX = [20, 142, 264];
const ROWY = [92, 186];
const W = 120;
const H = 84;
// tile index -> slot it moves to after filtering (null = filtered out)
const tiles = [
  { col: 0, row: 0, to: 0, out: null },
  { col: 1, row: 0, to: null, out: 1 },
  { col: 2, row: 0, to: 1, out: null },
  { col: 0, row: 1, to: 2, out: null },
  { col: 1, row: 1, to: null, out: 1 },
  { col: 2, row: 1, to: null, out: 2 },
] as const;

function build(q: (s: string) => Element | null): Timeline {
  const tracks = [sceneFade(q('[data-m="scene"]'), D)];
  const outAt = [0, 2300, 3500];
  tiles.forEach((t, i) => {
    const steps = [step(300 + i * 110, 450, { opacity: 1, transform: "translate(0px, 0px) scale(1)" })];
    if (t.out) steps.push(step(outAt[t.out], 350, { opacity: 0, transform: "translate(0px, 0px) scale(0.92)" }));
    if (t.to !== null) {
      const dx = COLX[t.to] - COLX[t.col];
      const dy = ROWY[0] - ROWY[t.row];
      if (dx || dy) steps.push(step(4500, 800, { transform: `translate(${dx}px, ${dy}px) scale(1)` }, EASE_IN_OUT));
    }
    tracks.push(track(q(`[data-m="tile${i}"]`), { opacity: 0, transform: "translate(0px, 8px) scale(1)" }, ...steps));
  });
  chips.forEach((_, i) => tracks.push(track(q(`[data-m="on${i}"]`), { opacity: 0 }, step(2000 + i * 1200, 250, { opacity: 1 }))));
  tracks.push(
    track(q('[data-m="n6"]'), { opacity: 1 }, step(2350, 150, { opacity: 0 })),
    track(q('[data-m="n4"]'), { opacity: 0 }, step(2400, 200, { opacity: 1 }), step(3550, 150, { opacity: 0 })),
    track(q('[data-m="n3"]'), { opacity: 0 }, step(3600, 200, { opacity: 1 })),
    track(q('[data-m="foot"]'), { opacity: 0, transform: "translate(0px, 8px)" }, step(5600, 500, { opacity: 1, transform: "translate(0px, 0px)" })),
  );
  return { duration: D, stillAt: 7700, tracks };
}

function Tile({ i, x, y }: { i: number; x: number; y: number }) {
  return (
    <g data-m={`tile${i}`}>
      <rect x={x} y={y} width={W} height={H} rx="4" className="fill-bg stroke-border" />
      <rect x={x + 8} y={y + 8} width={W - 16} height="40" rx="2" className="fill-surface" />
      <rect x={x + 8} y={y + 58} width="64" height="6" rx="1" className="fill-ink-muted" opacity="0.7" />
      <rect x={x + 8} y={y + 70} width="40" height="5" rx="1" className="fill-border" />
    </g>
  );
}

export function PropertyFilterStudy() {
  return (
    <MotionStage label="Six property listings are filtered by city and bedroom count. Three remain and slide into a single row." build={build}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink-muted font-mono" fontSize="12">property-search.ui</text>

        {chips.map((c, i) => (
          <g key={c.label}>
            <rect x={c.x} y="46" width={c.w} height="28" rx="14" className="fill-bg stroke-border" />
            <text x={c.x + c.w / 2} y="64" textAnchor="middle" className="fill-ink-muted font-sans" fontSize="12">{c.label}</text>
            <g data-m={`on${i}`}>
              <rect x={c.x} y="46" width={c.w} height="28" rx="14" className="fill-accent-tint stroke-accent" />
              <text x={c.x + c.w / 2} y="64" textAnchor="middle" className="fill-accent font-sans" fontSize="12" fontWeight="600">{c.label}</text>
            </g>
          </g>
        ))}
        <text data-m="n6" opacity="0" x="384" y="64" textAnchor="end" className="fill-ink-muted font-mono" fontSize="11.5">6 homes</text>
        <text data-m="n4" opacity="0" x="384" y="64" textAnchor="end" className="fill-ink-muted font-mono" fontSize="11.5">4 homes</text>
        <text data-m="n3" x="384" y="64" textAnchor="end" className="fill-accent font-mono" fontSize="11.5">3 homes</text>

        {tiles.map((t, i) => (
          <Tile key={i} i={i} x={COLX[t.col]} y={ROWY[t.row]} />
        ))}

        <text data-m="foot" x="20" y="272" className="fill-ink-muted font-sans" fontSize="12.5">Results update on every tap.</text>
      </g>
    </MotionStage>
  );
}
