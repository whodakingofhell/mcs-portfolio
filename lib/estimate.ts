/** Time-saved maths for the case study calculator. Pure, so it's easy to check by hand. */

export const WEEKS_PER_MONTH = 52 / 12;

export interface EstimateInput {
  runsPerWeek: number;
  minutesPerRun: number;
  people: number;
  /** Percent of the task the automation removes, 0 to 100. */
  coverage: number;
  hourlyRate: number;
}

function clean(n: number, max: number) {
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
}

export function estimate(input: EstimateInput) {
  const runs = clean(input.runsPerWeek, 10_000);
  const minutes = clean(input.minutesPerRun, 600);
  const people = clean(input.people, 1_000);
  const coverage = clean(input.coverage, 100);
  const rate = clean(input.hourlyRate, 100_000);
  const hoursNow = (runs * people * minutes * WEEKS_PER_MONTH) / 60;
  const hoursBack = hoursNow * (coverage / 100);
  return {
    hoursPerMonthNow: hoursNow,
    hoursSavedPerMonth: hoursBack,
    costSavedPerMonth: hoursBack * rate,
    costSavedPerYear: hoursBack * rate * 12,
  };
}

export const currencies = {
  USD: { symbol: "$", label: "USD", defaultRate: 10 },
  PHP: { symbol: "₱", label: "PHP", defaultRate: 300 },
} as const;

export type CurrencyCode = keyof typeof currencies;

/**
 * Slot for a live n8n or Make demo. Leave it null and the calculator stays fully client-side.
 * Set it to a public webhook URL later and the calculator shows a button that posts the inputs there.
 */
export const LIVE_DEMO_WEBHOOK: string | null = null;
