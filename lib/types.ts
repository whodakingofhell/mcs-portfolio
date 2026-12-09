export type LensId = "all" | "automation" | "fullstack" | "design";

export interface Lens {
  id: LensId;
  label: string;
  pitch: string;
  tools: string[];
  /** Default preset for the Ops Sandbox. */
  sandboxPreset: SandboxPresetId;
}

export interface FlowStep {
  label: string;
  tool: string;
  detail: string;
}

export interface Teardown {
  summary: string;
  role: string;
  year: string;
  bottleneck: string[];
  flow: FlowStep[];
  execution: { title: string; detail: string }[];
  outcomes: { label: string; value: string }[];
}

export interface Project {
  slug: string;
  title: string;
  /** One short verb shown huge on the home work stage. */
  stageWord: string;
  bottleneck: string;
  outcome: string;
  stack: string[];
  /** Lower number = listed earlier under that lens. */
  order: Record<LensId, number>;
  teardown: Teardown;
  /** Optional looping clip for the teardown media slot. Files live in public/work/<slug>/. */
  media?: { mp4: string; webm?: string; poster: string; label: string; caption: string };
}

export interface ExperienceItem {
  dates: string;
  role: string;
  company: string;
  client?: string;
  did: string;
  learned: string;
}

export type SandboxPresetId = "support-triage" | "appointment-booking" | "listing-data-entry" | "design-handoff";

export interface SandboxPreset {
  id: SandboxPresetId;
  label: string;
  runsPerWeek: number;
  minutesPerRun: number;
  people: number;
  coverage: number; // 0 to 100, share of the task the automation removes
}
