import type { LensId } from "@/lib/types";

/** Roles a visitor can pick in the brief form. The API route validates against the same list. */
export const briefRoles = ["Automation & AI", "Full-Stack Dev", "UI/UX & Graphics", "Virtual Assistant"] as const;
export type BriefRole = (typeof briefRoles)[number];

export const roleForLens: Record<LensId, BriefRole> = {
  all: "Virtual Assistant",
  automation: "Automation & AI",
  fullstack: "Full-Stack Dev",
  design: "UI/UX & Graphics",
};
