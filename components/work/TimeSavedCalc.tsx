"use client";

import { useId, useMemo, useState } from "react";
import { currencies, estimate, LIVE_DEMO_WEBHOOK, type CurrencyCode } from "@/lib/estimate";
import type { EstimatorPreset } from "@/lib/types";

const hoursFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const moneyFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Small, client-side "what would this save you" calculator for a case study page. */
export function TimeSavedCalc({ preset }: { preset: EstimatorPreset }) {
  const id = useId();
  const [runs, setRuns] = useState(preset.runsPerWeek);
  const [minutes, setMinutes] = useState(preset.minutesPerRun);
  const [people, setPeople] = useState(preset.people);
  const [coverage, setCoverage] = useState(preset.coverage);
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [rate, setRate] = useState<number>(currencies.USD.defaultRate);
  const [demo, setDemo] = useState<"idle" | "sending" | "done" | "error">("idle");

  const r = useMemo(
    () => estimate({ runsPerWeek: runs, minutesPerRun: minutes, people, coverage, hourlyRate: rate }),
    [runs, minutes, people, coverage, rate],
  );
  const sym = currencies[currency].symbol;

  function num(set: (n: number) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => set(Math.max(0, Number(e.target.value) || 0));
  }

  async function sendToDemo() {
    if (!LIVE_DEMO_WEBHOOK) return;
    setDemo("sending");
    try {
      const res = await fetch(LIVE_DEMO_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runsPerWeek: runs, minutesPerRun: minutes, people, coverage, hourlyRate: rate, currency }),
      });
      setDemo(res.ok ? "done" : "error");
    } catch {
      setDemo("error");
    }
  }

  const input =
    "w-full rounded-sm border border-border bg-bg px-3 py-2.5 font-mono text-sm text-ink tabular-nums hover:border-ink-muted";
  const label = "text-sm font-medium text-ink";

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <form className="grid content-start gap-5" onSubmit={(e) => e.preventDefault()} aria-describedby={`${id}-note`}>
        <p className="text-ink-muted">
          Task: <span className="text-ink">{preset.task}</span>
        </p>
        <div className="grid grid-cols-2 gap-5">
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-runs`} className={label}>Times a week, per person</label>
            <input id={`${id}-runs`} type="number" min={0} max={10000} inputMode="numeric" className={input} value={runs} onChange={num(setRuns)} />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-mins`} className={label}>Minutes each time</label>
            <input id={`${id}-mins`} type="number" min={0} max={600} inputMode="numeric" className={input} value={minutes} onChange={num(setMinutes)} />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-people`} className={label}>People doing it</label>
            <input id={`${id}-people`} type="number" min={0} max={1000} inputMode="numeric" className={input} value={people} onChange={num(setPeople)} />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-rate`} className={label}>Hourly cost ({currency})</label>
            <input id={`${id}-rate`} type="number" min={0} inputMode="decimal" className={input} value={rate} onChange={num(setRate)} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-cov`} className={label}>
            Share of the task the automation removes: <span className="font-mono tabular-nums">{coverage}%</span>
          </label>
          <input id={`${id}-cov`} type="range" min={0} max={100} step={5} value={coverage} onChange={(e) => setCoverage(Number(e.target.value))} className="range" />
        </div>
        <fieldset className="grid gap-2">
          <legend className={`${label} mb-2`}>Currency</legend>
          <div className="lens-options !grid-cols-2 max-w-60">
            {(Object.keys(currencies) as CurrencyCode[]).map((c) => (
              <label key={c} className="lens-option">
                <input type="radio" name={`${id}-cur`} value={c} checked={currency === c} className="sr-only"
                  onChange={() => { setCurrency(c); setRate(currencies[c].defaultRate); }} />
                {currencies[c].label}
              </label>
            ))}
          </div>
        </fieldset>
        <p id={`${id}-note`} className="text-sm text-ink-muted">
          Example inputs, not results from a client. Change them to match your team.
        </p>
      </form>

      <div className="grid content-start gap-6">
        <dl className="border-t border-border" aria-live="polite">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4">
            <dt className="text-ink-muted">Hours on it now, per month</dt>
            <dd className="font-mono text-lg tabular-nums">{hoursFmt.format(r.hoursPerMonthNow)} h</dd>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4">
            <dt className="text-ink-muted">Hours back, per month</dt>
            <dd className="font-mono text-2xl font-semibold text-accent tabular-nums">{hoursFmt.format(r.hoursSavedPerMonth)} h</dd>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4">
            <dt className="text-ink-muted">Cost saved, per month</dt>
            <dd className="font-mono text-lg tabular-nums">{sym}{moneyFmt.format(r.costSavedPerMonth)}</dd>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4">
            <dt className="text-ink-muted">Cost saved, per year</dt>
            <dd className="font-mono text-lg tabular-nums">{sym}{moneyFmt.format(r.costSavedPerYear)}</dd>
          </div>
        </dl>
        <p className="text-sm text-ink-muted">
          Hours now = times a week × people × minutes × 4.33 weeks ÷ 60. Hours back is that times the share removed.
        </p>
        {LIVE_DEMO_WEBHOOK && (
          <div className="grid gap-2">
            <div>
              <button type="button" onClick={sendToDemo} disabled={demo === "sending"} className="btn-primary">
                {demo === "sending" ? "Sending…" : "Send to the live workflow"}
              </button>
            </div>
            <p className="text-sm text-ink-muted" aria-live="polite">
              {demo === "done" && "The workflow got your numbers."}
              {demo === "error" && "The workflow didn't answer. Try again in a moment."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
