"use client";

import { MotionStage } from "../MotionStage";
import { sceneFade, step, track, type Timeline } from "../timeline";

const D = 8800;
const fields = [
  { y: 44, label: "service", value: "Consultation" },
  { y: 86, label: "day", value: "Thursday" },
  { y: 128, label: "time", value: "2:30 PM, Manila" },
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
    ...[0, 1, 2].map((i) => track(q(`[data-m="a${i}"]`), { opacity: 0, transform: "scale(0.85)" }, step(6100 + i * 220, 300, { opacity: 1, transform: "scale(1)" }))),
  ];
  return { duration: D, stillAt: 7900, tracks };
}

export function BookingStudy() {
  return (
    <MotionStage label="A client fills in service, day, and time. Two open Thursday slots are checked, 2:30 is booked and stored in UTC, and the team is alerted on Discord, email, and in-app." build={build}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink-muted font-mono" fontSize="12">booking-assistant.flow</text>

        {fields.map((f, i) => (
          <g key={f.label} data-m={`b${i}`}>
            <rect x="20" y={f.y} width="184" height="32" rx="4" className={i === 2 ? "fill-bg stroke-accent" : "fill-bg stroke-border"} />
            <text x="30" y={f.y + 20} className="fill-ink-muted font-mono" fontSize="11">{f.label}</text>
            <text x="90" y={f.y + 20} className={i === 2 ? "fill-accent font-sans" : "fill-ink font-sans"} fontSize="12.5" fontWeight="600">{f.value}</text>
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
          <text data-m="r0" x="32" y="225" className="fill-ink-muted font-mono" fontSize="11">stored in UTC, shown in local time</text>
        </g>

        <text x="20" y="270" className="fill-ink-muted font-mono" fontSize="11">team alerted:</text>
        {["Discord", "Email", "In-app"].map((c, i) => (
          <g key={c} data-m={`a${i}`}>
            <rect x={116 + i * 90} y="252" width="80" height="28" rx="14" className="fill-accent-tint stroke-accent" />
            <text x={156 + i * 90} y="270" textAnchor="middle" className="fill-accent font-sans" fontSize="12" fontWeight="600">{c}</text>
          </g>
        ))}
      </g>
    </MotionStage>
  );
}
