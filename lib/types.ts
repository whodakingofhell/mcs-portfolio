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

export interface EstimatorPreset {
  /** The manual task this project replaces, e.g. "Booking one appointment by message". */
  task: string;
  runsPerWeek: number;
  minutesPerRun: number;
  people: number;
  coverage: number;
}

export interface Project {
  slug: string;
  title: string;
  bottleneck: string;
  outcome: string;
  stack: string[];
  teardown: Teardown;
  /** Optional time-saved calculator with example inputs for this kind of task. */
  estimator?: EstimatorPreset;
}

export interface ExperienceItem {
  dates: string;
  role: string;
  company: string;
  client?: string;
  did: string;
  learned: string;
}

