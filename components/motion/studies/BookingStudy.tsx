"use client";

import { MotionStage } from "../MotionStage";
import { Tile } from "../Tile3D";
import { sceneFade, step, track, type Timeline } from "../timeline";

const D = 8800;
const fields = [
  { y: 44, label: "Service", value: "Consultation" },
  { y: 86, label: "Day", value: "Thursday" },
  { y: 128, label: "Time", value: "2:30 PM, Manila" },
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
    <MotionStage label="A client fills in service, day, and time. Two open Thursday slots are checked, 2:30 is booked at the right time for both sides, and the team is told by chat, email, and in-app notice." build={build}>
      <g data-m="scene" className="m-scene">
        <text x="20" y="30" className="fill-ink font-sans" fontSize="14" fontWeight="600">Booking assistant</text>

        {fields.map((f, i) => (
          <g key={f.label} data-m={`b${i}`}>
            <Tile x={20} y={f.y} w={184} h={32} tone={i === 2 ? "tint" : "plain"} depth={4} />
            <text x="30" y={f.y + 20} className="fill-ink-muted font-sans" fontSize="11.5">{f.label}</text>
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
              return <Tile key={`${c}${r}`} x={COL(c)} y={ROW(r)} w={28} h={24} r={4} depth={3} tone={isBusy ? "muted" : "plain"} />;
            }),
          )}
        </g>
        <rect data-m="opt0" opacity="0" x={COL(3)} y={ROW(0)} width="28" height="24" rx="4" fill="none" className="stroke-accent" strokeWidth="1.5" />
        <rect data-m="opt1" x={COL(3)} y={ROW(2)} width="28" height="24" rx="4" fill="none" className="stroke-accent" strokeWidth="1.5" />
        <g data-m="pick"><Tile x={COL(3) + 2} y={ROW(2) - 2} w={24} h={22} r={4} depth={4} tone="accent" /></g>

        <g data-m="ok">
          <Tile x={20} y={180} w={364} h={54} r={8} depth={6} />
          <text x="32" y="202" className="fill-ink font-sans" fontSize="14" fontWeight="600">Booked: Thursday, 2:30 PM</text>
          <text data-m="r0" x="32" y="221" className="fill-ink-muted font-sans" fontSize="11.5">Right time for you and your client, in any time zone</text>
        </g>

        <text x="20" y="270" className="fill-ink-muted font-sans" fontSize="11.5">Team told on</text>
        {["Chat", "Email", "In-app"].map((c, i) => (
          <g key={c} data-m={`a${i}`}>
            <Tile x={116 + i * 90} y={250} w={80} h={28} r={14} depth={4} tone="tint" />
            <text x={156 + i * 90} y="270" textAnchor="middle" className="fill-accent font-sans" fontSize="12" fontWeight="600">{c}</text>
          </g>
        ))}
      </g>
    </MotionStage>
  );
}
