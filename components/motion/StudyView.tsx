"use client";

import type { MotionStudy } from "@/content/motion";
import { TriageStudy } from "./studies/TriageStudy";
import { BookingStudy } from "./studies/BookingStudy";
import { JobMatchStudy } from "./studies/JobMatchStudy";
import { PropertyFilterStudy } from "./studies/PropertyFilterStudy";
import { TypeStudy } from "./studies/TypeStudy";

const registry: Record<MotionStudy["slug"], () => React.JSX.Element> = {
  triage: TriageStudy,
  booking: BookingStudy,
  "job-match": JobMatchStudy,
  "property-filter": PropertyFilterStudy,
  type: TypeStudy,
};

export function StudyView({ slug }: { slug: MotionStudy["slug"] }) {
  const Study = registry[slug];
  return <Study />;
}
