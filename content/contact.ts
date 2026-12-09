import type { LensId } from "@/lib/types";

/** Roles a visitor can pick in the brief form. The API route validates against the same list. */
export const briefRoles = ["Automation & AI", "Full-Stack Dev", "UI/UX & Graphics", "Not sure yet"] as const;
export type BriefRole = (typeof briefRoles)[number];

export const roleForLens: Record<LensId, BriefRole> = {
  all: "Not sure yet",
  automation: "Automation & AI",
  fullstack: "Full-Stack Dev",
  design: "UI/UX & Graphics",
};
