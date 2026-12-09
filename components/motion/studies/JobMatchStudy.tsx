"use client";

import { MotionStage } from "../MotionStage";
import { sceneFade, step, track, type Timeline } from "../timeline";

const D = 8600;
const skills = ["n8n", "Next.js", "TypeScript", "Figma"];
const SKY = (i: number) => 48 + i * 50;
const posts = [
  { title: "Automation specialist", match: true },
  { title: "Next.js developer", match: true },
  { title: "Cold calling agent", match: false },
  { title: "Product designer", match: true },
];
const POY = (i: number) => 42 + i * 52;
const links: [number, number][] = [
  [0, 0],
  [1, 1],
  [2, 1],
  [3, 3],
];
const SX = 116;
const PX = 236;

function build(q: (s: string) => Element | null): Timeline {
  const tracks = [sceneFade(q('[data-m="scene"]'), D)];
  skills.forEach((_, i) =>
    tracks.push(track(q(`[data-m="s${i}"]`), { opacity: 0, transform: "translate(-10px, 0px)" }, step(300 + i * 150, 400, { opacity: 1, transform: "translate(0px, 0px)" }))),
  );
  posts.forEach((p, i) => {
    tracks.push(track(q(`[data-m="p${i}"]`), { opacity: 0, transform: "translate(10px, 0px)" }, step(1000 + i * 150, 400, { opacity: 1, transform: "translate(0px, 0px)" }), ...(p.match ? [] : [step(4300, 400, { opacity: 0.4 })])));
    tracks.push(track(q(`[data-m="v${i}"]`), { opacity: 0, transform: "scale(0.8)" }, step(3900 + i * 160, 300, { opacity: 1, transform: "scale(1)" })));
  });
  links.forEach((_, i) =>
    tracks.push(track(q(`[data-m="k${i}"]`), { opacity: 0, transform: "scale(0)" }, step(2300 + i * 300, 450, { opacity: 1, transform: "scale(1)" }))),
  );
  tracks.push(track(q('[data-m="sum"]'), { opacity: 0, transform: "translate(0px, 8px)" }, step(5300, 500, { opacity: 1, transform: "translate(0px, 0px)" })));
  return { duration: D, stillAt: 7700, tracks };
}

export function JobMatchStudy() {
  return (
    <MotionStage label="Four skills are matched against four job posts from OnlineJobs.ph. Three posts match and go to the shortlist, one cold calling post is skipped." build={build}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink-muted font-mono" fontSize="12">job-locator.flow</text>
        <text x="384" y="30" textAnchor="end" className="fill-ink-muted font-mono" fontSize="12">source: onlinejobs.ph</text>

        {links.map(([s, p], i) => {
          const y1 = SKY(s) + 13;
          return (
            <line
              key={i}
              data-m={`k${i}`}
              x1={SX}
              y1={y1}
              x2={PX}
              y2={POY(p) + 22}
              className="stroke-accent"
              strokeWidth="1"
              style={{ transformBox: "view-box", transformOrigin: `${SX}px ${y1}px` }}
            />
          );
        })}

        {skills.map((s, i) => (
          <g key={s} data-m={`s${i}`}>
            <rect x="20" y={SKY(i)} width="96" height="26" rx="4" className="fill-bg stroke-border" />
            <text x="30" y={SKY(i) + 17} className="fill-ink font-mono" fontSize="12">{s}</text>
          </g>
        ))}

        {posts.map((p, i) => (
          <g key={p.title}>
            <g data-m={`p${i}`} opacity={p.match ? undefined : 0.4}>
              <rect x={PX} y={POY(i)} width="148" height="44" rx="4" className="fill-bg stroke-border" />
              <text x={PX + 10} y={POY(i) + 19} className="fill-ink font-sans" fontSize="12" fontWeight="600">{p.title}</text>
            </g>
            <text data-m={`v${i}`} x={PX + 10} y={POY(i) + 35} className={p.match ? "fill-accent font-mono" : "fill-ink-muted font-mono"} fontSize="11">
              {p.match ? "match: shortlist" : "skip: off my list"}
            </text>
          </g>
        ))}

        <g data-m="sum">
          <rect x="20" y="254" width="364" height="32" rx="4" className="fill-accent-tint stroke-accent" />
          <text x="32" y="275" className="fill-accent font-sans" fontSize="12.5" fontWeight="600">3 shortlisted. I review each one before anything is sent.</text>
        </g>
      </g>
    </MotionStage>
  );
}
