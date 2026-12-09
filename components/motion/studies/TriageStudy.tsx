"use client";

import { MotionStage } from "../MotionStage";
import { sceneFade, step, track, EASE_IN_OUT, type Timeline } from "../timeline";

const D = 10000;
const tickets = [
  { y: 64, title: "Charged twice", lane: 0, tag: "billing" },
  { y: 122, title: "How do I export?", lane: 2, tag: "how-to" },
  { y: 180, title: "App crashes", lane: 1, tag: "bug" },
];
const lanes = ["Billing", "Bug report", "How-to"];
const laneY = [60, 124, 188];
const AGENT = { x: 206, y: 140 };

function build(q: (s: string) => Element | null): Timeline {
  const tracks = [sceneFade(q('[data-m="scene"]'), D)];

  tickets.forEach((t, i) => {
    const el = q(`[data-m="t${i}"]`);
    const base = 1900 + i * 1900;
    tracks.push(
      track(
        el,
        { opacity: 0, transform: "translate(-16px, 0px) scale(1)" },
        step(300 + i * 180, 500, { opacity: 1, transform: "translate(0px, 0px) scale(1)" }),
        step(base, 650, { transform: `translate(${AGENT.x - 76}px, ${AGENT.y - (t.y + 19)}px) scale(0.5)` }, EASE_IN_OUT),
        step(base + 650, 200, { opacity: 0 }),
      ),
      track(
        q(`[data-m="tag${i}"]`),
        { opacity: 0, transform: "translate(0px, 6px)" },
        step(base + 700, 220, { opacity: 1, transform: "translate(0px, 0px)" }),
        step(base + 1500, 200, { opacity: 0 }),
      ),
      track(
        q(`[data-m="dot${i}"]`),
        { opacity: 0, transform: "translate(0px, 0px)" },
        step(base + 950, 120, { opacity: 1 }),
        step(base + 1000, 600, { transform: `translate(${296 - AGENT.x - 34}px, ${laneY[t.lane] + 22 - AGENT.y}px)` }, EASE_IN_OUT),
        step(base + 1600, 150, { opacity: 0 }),
      ),
      track(q(`[data-m="c${t.lane}a"]`), { opacity: 1 }, step(base + 1550, 150, { opacity: 0 })),
      track(q(`[data-m="c${t.lane}b"]`), { opacity: 0 }, step(base + 1600, 200, { opacity: 1 })),
    );
  });

  const agent = q('[data-m="agent"]');
  const pulses = tickets.map((_, i) => 1900 + i * 1900 + 550);
  tracks.push(
    track(
      agent,
      { opacity: 0, transform: "scale(0.9)" },
      step(700, 450, { opacity: 1, transform: "scale(1)" }),
      ...pulses.flatMap((p) => [step(p, 180, { transform: "scale(1.06)" }), step(p + 180, 260, { transform: "scale(1)" })]),
    ),
  );
  lanes.forEach((_, i) => {
    tracks.push(
      track(q(`[data-m="l${i}"]`), { opacity: 0, transform: "translate(12px, 0px)" }, step(900 + i * 140, 450, { opacity: 1, transform: "translate(0px, 0px)" })),
      track(q(`[data-m="w${i}"]`), { opacity: 0, transform: "scale(0, 1)" }, step(1200 + i * 120, 400, { opacity: 1, transform: "scale(1, 1)" })),
    );
  });
  tracks.push(track(q('[data-m="done"]'), { opacity: 0, transform: "translate(0px, 8px)" }, step(7700, 500, { opacity: 1, transform: "translate(0px, 0px)" })));

  return { duration: D, stillAt: 9100, tracks };
}

export function TriageStudy({ aside }: { aside?: React.ReactNode }) {
  return (
    <MotionStage label="Three support tickets enter an AI agent, get tagged, and are routed to billing, bug report, and how-to lanes. A reply is drafted for a person to send." build={build} aside={aside}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink-muted font-mono" fontSize="12">support-triage.flow</text>

        {lanes.map((_, i) => (
          <line
            key={i}
            data-m={`w${i}`}
            x1={AGENT.x + 34}
            y1={AGENT.y}
            x2={296}
            y2={laneY[i] + 22}
            className="stroke-border"
            strokeWidth="1"
            style={{ transformBox: "view-box", transformOrigin: `${AGENT.x + 34}px ${AGENT.y}px` }}
          />
        ))}

        {tickets.map((t, i) => (
          <g key={i} data-m={`t${i}`} opacity="0">
            <rect x="20" y={t.y} width="112" height="38" rx="4" className="fill-bg stroke-border" />
            <text x="30" y={t.y + 24} className="fill-ink font-sans" fontSize="12.5" fontWeight="600">{t.title}</text>
          </g>
        ))}

        <g data-m="agent">
          <rect x={AGENT.x - 34} y={AGENT.y - 24} width="68" height="48" rx="4" className="fill-bg stroke-accent" />
          <text x={AGENT.x} y={AGENT.y + 4} textAnchor="middle" className="fill-accent font-mono" fontSize="12">AI agent</text>
        </g>

        {tickets.map((t, i) => (
          <text key={i} data-m={`tag${i}`} opacity="0" x={AGENT.x} y={AGENT.y + 46} textAnchor="middle" className="fill-ink-muted font-mono" fontSize="11.5">
            tag: {t.tag}
          </text>
        ))}

        {lanes.map((l, i) => (
          <g key={l} data-m={`l${i}`}>
            <rect x="296" y={laneY[i]} width="88" height="44" rx="4" className="fill-bg stroke-border" />
            <text x="306" y={laneY[i] + 19} className="fill-ink font-sans" fontSize="12.5" fontWeight="600">{l}</text>
            <text data-m={`c${i}a`} opacity="0" x="306" y={laneY[i] + 35} className="fill-ink-muted font-mono" fontSize="11">0 open</text>
            <text data-m={`c${i}b`} x="306" y={laneY[i] + 35} className="fill-accent font-mono" fontSize="11">1 open</text>
          </g>
        ))}

        {tickets.map((_, i) => (
          <circle key={i} data-m={`dot${i}`} opacity="0" cx={AGENT.x + 34} cy={AGENT.y} r="4.5" className="fill-accent" />
        ))}

        <g data-m="done">
          <rect x="20" y="248" width="364" height="34" rx="4" className="fill-accent-tint stroke-accent" />
          <text x="32" y="270" className="fill-accent font-sans" fontSize="12.5" fontWeight="600">Replies drafted. A person reviews and sends.</text>
        </g>
      </g>
    </MotionStage>
  );
}
