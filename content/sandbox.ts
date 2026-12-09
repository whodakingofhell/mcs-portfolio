import type { SandboxPreset } from "@/lib/types";

// Example inputs only. Visitors change every value; nothing here is a claim.
export const sandboxPresets: SandboxPreset[] = [
  { id: "support-triage", label: "Support ticket triage", runsPerWeek: 40, minutesPerRun: 4, people: 3, coverage: 70 },
  { id: "appointment-booking", label: "Appointment booking", runsPerWeek: 30, minutesPerRun: 6, people: 1, coverage: 80 },
  { id: "listing-data-entry", label: "Listing data entry", runsPerWeek: 20, minutesPerRun: 10, people: 2, coverage: 60 },
  { id: "design-handoff", label: "Design handoff review", runsPerWeek: 5, minutesPerRun: 45, people: 1, coverage: 40 },
];

export const currencies = {
  USD: { symbol: "$", label: "USD", defaultRate: 10 },
  PHP: { symbol: "₱", label: "PHP", defaultRate: 300 },
} as const;

export type CurrencyCode = keyof typeof currencies;

export const WEEKS_PER_MONTH = 52 / 12;

export function estimate(input: {
  runsPerWeek: number;
  minutesPerRun: number;
  people: number;
  coverage: number;
  hourlyRate: number;
}) {
  const hoursPerMonthNow = (input.runsPerWeek * input.people * input.minutesPerRun * WEEKS_PER_MONTH) / 60;
  const hoursSaved = hoursPerMonthNow * (input.coverage / 100);
  return {
    hoursPerMonthNow,
    hoursSavedPerMonth: hoursSaved,
    costSavedPerMonth: hoursSaved * input.hourlyRate,
    costSavedPerYear: hoursSaved * input.hourlyRate * 12,
  };
}
