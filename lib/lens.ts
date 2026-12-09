import type { LensId, Project } from "./types";

export const LENS_IDS: readonly LensId[] = ["all", "automation", "fullstack", "design"];
export const DEFAULT_LENS: LensId = "all";

export function isLensId(value: unknown): value is LensId {
  return typeof value === "string" && (LENS_IDS as readonly string[]).includes(value);
}

export function parseLens(value: string | null | undefined): LensId {
  return isLensId(value) ? value : DEFAULT_LENS;
}

export function sortProjects(projects: readonly Project[], lens: LensId): Project[] {
  return [...projects].sort((a, b) => a.order[lens] - b.order[lens]);
}
