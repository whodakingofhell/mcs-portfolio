import { TokenPile, type Token } from "./TokenPile";

/** The jobs I take off a team's plate, as a pile you can toss. Linked tokens open the project that shows it. */
const tokens: Token[] = [
  { id: "triage", label: "Ticket triage", kind: "pill" },
  { id: "booking", label: "Booking flows", kind: "pill", href: "/work/ai-appointment-assistant" },
  { id: "follow", label: "Follow-ups", kind: "pill" },
  { id: "m1", label: "M.", kind: "disc" },
  { id: "routing", label: "Lead routing", kind: "tag" },
  { id: "intake", label: "Intake forms", kind: "pill" },
  { id: "alerts", label: "Alerts", kind: "tag" },
  { id: "search", label: "Search and filters", kind: "pill", href: "/work/skyland-real-estate" },
  { id: "dash", label: "Dashboards", kind: "tag" },
  { id: "m2", label: "M.", kind: "disc" },
  { id: "admin", label: "Admin panels", kind: "pill" },
  { id: "sop", label: "SOP checklists", kind: "pill", href: "/work/paios-agent-ops" },
  { id: "system", label: "Design systems", kind: "tag", href: "/work/ui-ux-brand-graphics" },
  { id: "mobile", label: "Mobile-first UI", kind: "pill" },
  { id: "store", label: "Online store", kind: "pill", href: "/work/playvault-game-store" },
  { id: "m3", label: "M.", kind: "disc" },
  { id: "renders", label: "3D renders", kind: "tag", href: "/motion" },
  { id: "esc", label: "Escalation paths", kind: "pill" },
];

export function SkillPile() {
  return (
    <section id="hand-off" aria-labelledby="hand-off-title" className="section pile-section">
      <div className="container-page grid gap-3">
        <h2 id="hand-off-title" className="reveal-up display-h2">Hand me any of these.</h2>
        <p className="prose-measure text-ink-muted">
          It&apos;s the work that eats a support team&apos;s day. Grab a piece and throw it around. The ones that link open the project where I built it.
        </p>
      </div>
      <TokenPile tokens={tokens} label="Jobs I can take off your plate. Linked ones open a project." />
    </section>
  );
}
