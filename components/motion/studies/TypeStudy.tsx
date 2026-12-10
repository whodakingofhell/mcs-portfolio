"use client";

import { useId } from "react";
import { MotionStage } from "../MotionStage";
import { ExtrudedText, Tile } from "../Tile3D";
import { sceneFade, step, track, EASE_IN_OUT, type Timeline } from "../timeline";

const D = 9000;
const roles = ["I build automations.", "I ship full-stack apps.", "I design interfaces."];

function build(q: (s: string) => Element | null): Timeline {
  const tracks = [
    sceneFade(q('[data-m="scene"]'), D),
    track(q('[data-m="name"]'), { transform: "translate(0px, 52px)" }, step(300, 750, { transform: "translate(0px, 0px)" })),
    track(q('[data-m="rule"]'), { transform: "scale(0, 1)" }, step(1000, 600, { transform: "scale(1, 1)" }, EASE_IN_OUT)),
    track(q('[data-m="where"]'), { opacity: 0 }, step(6300, 500, { opacity: 1 })),
  ];
  roles.forEach((_, i) => {
    const inAt = 1500 + i * 1600;
    const steps = [step(inAt, 550, { transform: "translate(0px, 0px)" })];
    if (i < roles.length - 1) steps.push(step(inAt + 1250, 450, { transform: "translate(0px, -40px)" }, EASE_IN_OUT));
    tracks.push(track(q(`[data-m="r${i}"]`), { transform: "translate(0px, 40px)" }, ...steps));
  });
  return { duration: D, stillAt: 8100, tracks };
}

export function TypeStudy() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <MotionStage label="Kinetic type: the name Mark Chester Santos rises into view, followed by three lines in turn: I build automations, I ship full-stack apps, I design interfaces." build={build}>
      <defs>
        <clipPath id={`${id}n`}>
          <rect x="0" y="80" width="400" height="76" />
        </clipPath>
        <clipPath id={`${id}r`}>
          <rect x="0" y="180" width="400" height="44" />
        </clipPath>
      </defs>
      <g data-m="scene" className="m-scene">
        <Tile x={16} y={72} w={368} h={92} r={10} depth={9} />
        <Tile x={16} y={176} w={368} h={52} r={10} depth={6} tone="tint" />
        <g clipPath={`url(#${id}n)`}>
          <g data-m="name">
            <ExtrudedText x={32} y={132} depth={4} className="fill-ink font-sans" fontSize="33" fontWeight="700" letterSpacing="-0.6">
              Mark Chester Santos
            </ExtrudedText>
          </g>
        </g>
        <rect data-m="rule" x="32" y="146" width="96" height="3" className="fill-accent" style={{ transformOrigin: "left center" }} />
        <g clipPath={`url(#${id}r)`}>
          {roles.map((r, i) => (
            <text
              key={r}
              data-m={`r${i}`}
              x="32"
              y="210"
              className={i === roles.length - 1 ? "fill-accent font-sans" : "fill-ink-muted font-sans"}
              fontSize="22"
              fontWeight="500"
              transform={i < roles.length - 1 ? "translate(0 -40)" : undefined}
            >
              {r}
            </text>
          ))}
        </g>
        <text data-m="where" x="24" y="266" className="fill-ink-muted font-sans" fontSize="12.5">Based in the Philippines. Open to remote work.</text>
      </g>
    </MotionStage>
  );
}
