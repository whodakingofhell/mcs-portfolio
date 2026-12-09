/**
 * Hero visual: a small workflow diagram that plays once on load, then rests.
 * This box is the client slot for the hero motion graphic (planned after launch).
 * Swap the inner <div> for <video autoPlay muted loop playsInline poster="..."> with a pause control.
 */
const lanes = ["Billing", "Bug report", "How-to"];

export function HeroFlow() {
  return (
    <div data-slot="hero-motion" className="hero-flow rounded-sm border border-border bg-surface p-6" aria-hidden="true">
      <p className="font-mono text-xs text-ink-muted">support-triage.workflow</p>
      <div className="mt-6 grid gap-3">
        <div className="hero-node" style={{ "--d": "300ms" } as React.CSSProperties}>
          <span className="font-mono text-xs text-ink-muted">Trigger</span>
          <span className="text-sm font-semibold">New ticket arrives</span>
        </div>
        <div className="hero-line" style={{ "--d": "450ms" } as React.CSSProperties} />
        <div className="hero-node" style={{ "--d": "600ms" } as React.CSSProperties}>
          <span className="font-mono text-xs text-accent">AI agent</span>
          <span className="text-sm font-semibold">Read, tag, and route</span>
        </div>
        <div className="hero-line" style={{ "--d": "750ms" } as React.CSSProperties} />
        <div className="grid grid-cols-3 gap-3">
          {lanes.map((l, i) => (
            <div key={l} className="hero-node" style={{ "--d": `${900 + i * 120}ms` } as React.CSSProperties}>
              <span className="font-mono text-xs text-ink-muted">Lane {i + 1}</span>
              <span className="text-sm font-semibold">{l}</span>
            </div>
          ))}
        </div>
        <div className="hero-line" style={{ "--d": "1300ms" } as React.CSSProperties} />
        <div className="hero-node hero-node-accent" style={{ "--d": "1450ms" } as React.CSSProperties}>
          <span className="font-mono text-xs">Done</span>
          <span className="text-sm font-semibold">Reply drafted for a person to send</span>
        </div>
      </div>
    </div>
  );
}
