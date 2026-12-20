import type { Project } from "@/lib/types";

/**
 * Unlisted case studies. They build at /work/<slug> so they can be previewed, but they are not in the
 * home list, the lens order, the "next project" loop or the sitemap, and they are marked noindex.
 * Move an entry into projects.ts to publish it.
 */
export const draftProjects: Project[] = [
];
