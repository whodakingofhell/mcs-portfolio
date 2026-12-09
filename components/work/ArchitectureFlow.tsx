import type { FlowStep } from "@/lib/types";
import { PlayOnView } from "./PlayOnView";

/** Semantic system diagram: an ordered list of steps joined by hairlines. */
export function ArchitectureFlow({ steps, label }: { steps: FlowStep[]; label: string }) {
  return (
    <PlayOnView>
      <ol aria-label={label} className="flow">
        {steps.map((s, i) => (
          <li key={s.label} className="flow-step" style={{ "--i": i } as React.CSSProperties}>
            <span className="flow-index font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>
            <span className="font-mono text-xs text-accent">{s.tool}</span>
            <span className="text-base font-semibold text-ink">{s.label}</span>
            <span className="text-sm text-ink-muted">{s.detail}</span>
          </li>
        ))}
      </ol>
    </PlayOnView>
  );
}
