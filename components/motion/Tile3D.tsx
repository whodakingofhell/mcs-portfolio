"use client";

import { createContext, useContext } from "react";

/** Per-stage id prefix, so gradient and shadow ids stay unique when several studies share a page. */
export const StageIdContext = createContext("m");

/** Gradients and the soft shadow every 3D tile uses. Rendered once inside each study's <svg>. */
export function TileDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--tile-face-top)" }} />
        <stop offset="1" style={{ stopColor: "var(--tile-face-bottom)" }} />
      </linearGradient>
      <linearGradient id={`${id}-accent`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--tile-accent-top)" }} />
        <stop offset="1" style={{ stopColor: "var(--color-accent)" }} />
      </linearGradient>
      <linearGradient id={`${id}-tint`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--tile-face-top)" }} />
        <stop offset="1" style={{ stopColor: "var(--color-accent-tint)" }} />
      </linearGradient>
      <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="160%">
        <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="var(--tile-shadow)" floodOpacity="1" />
      </filter>
    </defs>
  );
}

type Tone = "plain" | "accent" | "tint" | "muted";

/**
 * A raised tile: a side face (depth), a lit top face and a thin highlight on the top edge.
 * Draw text after it, inside the same parent group, so it moves with the tile.
 */
export function Tile({ x, y, w, h, r = 6, tone = "plain", depth = 5 }: { x: number; y: number; w: number; h: number; r?: number; tone?: Tone; depth?: number }) {
  const id = useContext(StageIdContext);
  const face = tone === "accent" ? `url(#${id}-accent)` : tone === "tint" ? `url(#${id}-tint)` : tone === "muted" ? "var(--tile-muted)" : `url(#${id}-face)`;
  const side = tone === "accent" ? "var(--tile-accent-side)" : tone === "tint" ? "var(--tile-tint-side)" : "var(--tile-side)";
  const stroke = tone === "accent" || tone === "tint" ? "var(--color-accent)" : "var(--tile-edge)";
  return (
    <g filter={tone === "muted" ? undefined : `url(#${id}-shadow)`}>
      <rect x={x} y={y + depth} width={w} height={h} rx={r} style={{ fill: side }} />
      <rect x={x} y={y} width={w} height={h} rx={r} style={{ fill: face, stroke }} strokeWidth="1" />
      {tone !== "muted" && (
        <line x1={x + r} y1={y + 0.75} x2={x + w - r} y2={y + 0.75} style={{ stroke: "var(--tile-highlight)" }} strokeWidth="1" strokeLinecap="round" />
      )}
    </g>
  );
}

/** Extruded text: stacked copies give the letters a solid side, the top copy is the face. */
export function ExtrudedText({ x, y, depth = 6, children, className, ...rest }: React.SVGProps<SVGTextElement> & { x: number; y: number; depth?: number }) {
  const layers = Array.from({ length: depth }, (_, i) => depth - i);
  return (
    <g>
      {layers.map((d) => (
        <text key={d} x={x + d * 0.5} y={y + d * 0.8} aria-hidden="true" style={{ fill: "var(--tile-text-side)" }} {...rest}>
          {children}
        </text>
      ))}
      <text x={x} y={y} className={className} {...rest}>
        {children}
      </text>
    </g>
  );
}
