import type { ExperienceItem } from "@/lib/types";

// IBEX and IGT dates confirmed by Mark in chat (they differ from the Drive resume). Go Outsourcing dates: [CONFIRM].
export const experience: ExperienceItem[] = [
  {
    dates: "Jun 2026 to Sep 2026",
    role: "Customer Service Representative, Tier 2 Escalations and Retention",
    company: "IBEX Global Philippines",
    client: "Walmart",
    did: "Handled escalated cases and retention calls that frontline agents couldn't close.",
    learned: "How to calm a frustrated customer and still fix the actual problem.",
  },
  {
    dates: "Mar 2025 to Oct 2025",
    role: "Travel Associate",
    company: "IGT Solutions",
    client: "American Airlines [CONFIRM: resume says Atain]",
    did: "Supported travelers with bookings, changes, and travel issues.",
    learned: "How much a clear process matters when people are stressed and short on time.",
  },
  {
    dates: "[CONFIRM dates]",
    role: "Technical Supporter",
    company: "Go Outsourcing LLC",
    client: "Battlelog.co",
    did: "High-volume ticket triage, troubleshooting, and workflow support for users and internal teams. [ADD VERIFIED METRIC]",
    learned: "Where users drop off, and which internal steps slow every reply down.",
  },
];
