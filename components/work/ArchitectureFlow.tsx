import type { FlowStep } from "@/lib/types";
import { PlayOnView } from "./PlayOnView";

/** Semantic system diagram: an ordered list of steps joined by hairlines. */
export function ArchitectureFlow({ steps, label }: { steps: FlowStep[]; label: string }) {
  return (
    <PlayOnView>
      <ol aria-label={label} className="flow">
        {steps.map((s, i) => (
          <li key={s.label} style={{ "--i": i } as React.CSSProperties}>
            <strong>{s.label}</strong>
            <span className="text-ink-muted">{s.tool}</span>
            <span>{s.detail}</span>
          </li>
        ))}
      </ol>
    </PlayOnView>
  );
}
