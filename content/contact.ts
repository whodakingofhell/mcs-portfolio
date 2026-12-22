/** What a visitor can pick in the contact form. The API route validates against the same list. */
export const briefRoles = ["A role on your team", "A freelance project", "Something else"] as const;
export type BriefRole = (typeof briefRoles)[number];
