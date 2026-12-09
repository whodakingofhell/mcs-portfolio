"use client";

import { MotionStage } from "../MotionStage";
import { sceneFade, step, track, type Timeline } from "../timeline";

const D = 8800;
const bubbles = [
  { x: 20, y: 44, w: 150, text: "Can I book Thursday?", who: "client" },
  { x: 36, y: 86, w: 170, text: "Thursday: 10:00 or 2:30.", who: "assistant" },
  { x: 20, y: 128, w: 96, text: "2:30 works.", who: "client" },
];
const days = ["M", "T", "W", "T", "F"];
const COL = (i: number) => 224 + i * 33;
const ROW = (r: number) => 62 + r * 32;
const busy = [
  [0, 0], [1, 1], [2, 0], [2, 2], [4, 1], [0, 2], [3, 1],
];

function build(q: (s: string) => Element | null): Timeline {
  const up = { opacity: 0, transform: "translate(0px, 8px)" };
  const shown = { opacity: 1, transform: "translate(0px, 0px)" };
  const tracks = [
    sceneFade(q('[data-m="scene"]'), D),
    track(q('[data-m="cal"]'), { opacity: 0 }, step(200, 500, { opacity: 1 })),
    track(q('[data-m="b0"]'), up, step(500, 400, shown)),
    track(q('[data-m="b1"]'), up, step(1700, 400, shown)),
    track(q('[data-m="opt0"]'), { opacity: 0, transform: "scale(0.7)" }, step(2100, 300, { opacity: 1, transform: "scale(1)" }), step(4100, 300, { opacity: 0 })),
    track(q('[data-m="opt1"]'), { opacity: 0, transform: "scale(0.7)" }, step(2200, 300, { opacity: 1, transform: "scale(1)" })),
    track(q('[data-m="b2"]'), up, step(3300, 400, shown)),
    track(q('[data-m="pick"]'), { opacity: 0, transform: "scale(0.4)" }, step(4000, 450, { opacity: 1, transform: "scale(1)" })),
    track(q('[data-m="ok"]'), { opacity: 0, transform: "translate(0px, 16px)" }, step(4900, 550, shown)),
    track(q('[data-m="r0"]'), { opacity: 0 }, step(5600, 300, { opacity: 1 })),
    track(q('[data-m="r1"]'), { opacity: 0 }, step(5900, 300, { opacity: 1 })),
  ];
  return { duration: D, stillAt: 7900, tracks };
}

export function BookingStudy() {
  return (
    <MotionStage label="A client asks to book Thursday, the assistant offers two open slots, the client picks 2:30, and the slot is booked with an invite and reminder." build={build}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink-muted font-mono" fontSize="12">booking-assistant.flow</text>

        {bubbles.map((b, i) => (
          <g key={i} data-m={`b${i}`}>
            <rect x={b.x} y={b.y} width={b.w} height="32" rx="4" className={b.who === "assistant" ? "fill-bg stroke-accent" : "fill-bg stroke-border"} />
            <text x={b.x + 10} y={b.y + 20} className={b.who === "assistant" ? "fill-accent font-sans" : "fill-ink font-sans"} fontSize="12.5" fontWeight="500">{b.text}</text>
          </g>
        ))}

        <g data-m="cal">
          {days.map((d, i) => (
            <text key={i} x={COL(i) + 14} y="54" textAnchor="middle" className={i === 3 ? "fill-ink font-mono" : "fill-ink-muted font-mono"} fontSize="11">{d}</text>
          ))}
          {days.map((_, c) =>
            [0, 1, 2].map((r) => {
              const isBusy = busy.some(([bc, br]) => bc === c && br === r);
              return <rect key={`${c}${r}`} x={COL(c)} y={ROW(r)} width="28" height="26" rx="3" className={isBusy ? "fill-border" : "fill-bg stroke-border"} />;
            }),
          )}
        </g>
        <rect data-m="opt0" opacity="0" x={COL(3)} y={ROW(0)} width="28" height="26" rx="3" fill="none" className="stroke-accent" strokeWidth="1.5" />
        <rect data-m="opt1" x={COL(3)} y={ROW(2)} width="28" height="26" rx="3" fill="none" className="stroke-accent" strokeWidth="1.5" />
        <rect data-m="pick" x={COL(3) + 3} y={ROW(2) + 3} width="22" height="20" rx="2" className="fill-accent" />

        <g data-m="ok">
          <rect x="20" y="184" width="364" height="52" rx="4" className="fill-bg stroke-border" />
          <text x="32" y="206" className="fill-ink font-sans" fontSize="14" fontWeight="600">Booked: Thursday, 2:30 PM</text>
          <text data-m="r0" x="32" y="225" className="fill-ink-muted font-mono" fontSize="11">calendar invite sent</text>
          <text data-m="r1" x="196" y="225" className="fill-accent font-mono" fontSize="11">reminder set, 1 hour before</text>
        </g>

        <text x="20" y="272" className="fill-ink-muted font-sans" fontSize="12.5">No back-and-forth over email to find a time.</text>
      </g>
    </MotionStage>
  );
}
