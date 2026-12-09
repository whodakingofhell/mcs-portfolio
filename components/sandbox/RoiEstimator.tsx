"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { currencies, estimate, sandboxPresets, type CurrencyCode } from "@/content/sandbox";
import { lenses } from "@/content/lenses";
import { useLens } from "@/components/lens/LensProvider";
import { runWorkflow, type SandboxResponse } from "./sandbox-adapter";
import type { SandboxPresetId } from "@/lib/types";

const hoursFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const moneyFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function RoiEstimator() {
  const { lens } = useLens();
  const lensPreset = lenses.find((l) => l.id === lens)?.sandboxPreset ?? "support-triage";
  const id = useId();

  const [presetId, setPresetId] = useState<SandboxPresetId>(lensPreset);
  const preset = sandboxPresets.find((p) => p.id === presetId) ?? sandboxPresets[0];
  const [runsPerWeek, setRuns] = useState(preset.runsPerWeek);
  const [minutesPerRun, setMinutes] = useState(preset.minutesPerRun);
  const [people, setPeople] = useState(preset.people);
  const [coverage, setCoverage] = useState(preset.coverage);
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [hourlyRate, setRate] = useState<number>(currencies.USD.defaultRate);
  const [live, setLive] = useState<{ state: "idle" | "sending" | "done" | "error"; data?: SandboxResponse }>({
    state: "idle",
  });

  function applyPreset(next: SandboxPresetId) {
    const p = sandboxPresets.find((x) => x.id === next);
    if (!p) return;
    setPresetId(next);
    setRuns(p.runsPerWeek);
    setMinutes(p.minutesPerRun);
    setPeople(p.people);
    setCoverage(p.coverage);
    setLive({ state: "idle" });
  }

  // Follow the hero lens.
  useEffect(() => {
    applyPreset(lensPreset);
  }, [lensPreset]);

  function changeCurrency(next: CurrencyCode) {
    setCurrency(next);
    setRate(currencies[next].defaultRate);
  }

  const r = useMemo(
    () => estimate({ runsPerWeek, minutesPerRun, people, coverage, hourlyRate }),
    [runsPerWeek, minutesPerRun, people, coverage, hourlyRate],
  );
  const sym = currencies[currency].symbol;

  async function sendToWorkflow() {
    setLive({ state: "sending" });
    try {
      const data = await runWorkflow("roi", { runsPerWeek, minutesPerRun, people, coverage, hourlyRate, currency });
      setLive({ state: "done", data });
    } catch {
      setLive({ state: "error" });
    }
  }

  const field = "grid gap-1.5";
  const input =
    "w-full rounded-sm border border-border bg-bg px-3 py-2.5 font-mono text-sm text-ink tabular-nums hover:border-ink-muted";
  const label = "text-sm font-medium text-ink";

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <form className="grid content-start gap-5" onSubmit={(e) => e.preventDefault()} aria-describedby={`${id}-note`}>
        <div className={field}>
          <label htmlFor={`${id}-preset`} className={label}>
            Task
          </label>
          <select
            id={`${id}-preset`}
            className={input}
            value={presetId}
            onChange={(e) => applyPreset(e.target.value as SandboxPresetId)}
          >
            {sandboxPresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <div className={field}>
            <label htmlFor={`${id}-runs`} className={label}>
              Times per week, per person
            </label>
            <input id={`${id}-runs`} type="number" min={0} inputMode="numeric" className={input} value={runsPerWeek}
              onChange={(e) => setRuns(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className={field}>
            <label htmlFor={`${id}-mins`} className={label}>
              Minutes each time
            </label>
            <input id={`${id}-mins`} type="number" min={0} inputMode="numeric" className={input} value={minutesPerRun}
              onChange={(e) => setMinutes(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className={field}>
            <label htmlFor={`${id}-people`} className={label}>
              People doing it
            </label>
            <input id={`${id}-people`} type="number" min={0} inputMode="numeric" className={input} value={people}
              onChange={(e) => setPeople(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className={field}>
            <label htmlFor={`${id}-rate`} className={label}>
              Hourly cost ({sym})
            </label>
            <input id={`${id}-rate`} type="number" min={0} inputMode="decimal" className={input} value={hourlyRate}
              onChange={(e) => setRate(Math.max(0, Number(e.target.value)))} />
          </div>
        </div>

        <div className={field}>
          <label htmlFor={`${id}-cov`} className={label}>
            Share of the task automation removes: <span className="font-mono tabular-nums">{coverage}%</span>
          </label>
          <input id={`${id}-cov`} type="range" min={0} max={100} step={5} value={coverage}
            onChange={(e) => setCoverage(Number(e.target.value))} className="range" />
        </div>

        <fieldset className="grid gap-2">
          <legend className={`${label} mb-2`}>Currency</legend>
          <div className="lens-options !grid-cols-2 max-w-60">
            {(Object.keys(currencies) as CurrencyCode[]).map((c) => (
              <label key={c} className="lens-option">
                <input type="radio" name={`${id}-cur`} value={c} checked={currency === c}
                  onChange={() => changeCurrency(c)} className="sr-only" />
                {currencies[c].label}
              </label>
            ))}
          </div>
        </fieldset>

        <p id={`${id}-note`} className="text-sm text-ink-muted">
          These are example inputs. Change them to match your team.
        </p>
      </form>

      <div className="grid content-start gap-6">
        <dl className="border-t border-border" aria-live="polite">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b border-border py-4">
            <dt className="text-ink-muted">Hours spent on it now, per month</dt>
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

        <div className="grid gap-3">
          <div>
            <button type="button" onClick={sendToWorkflow} disabled={live.state === "sending"} className="btn-primary">
              {live.state === "sending" ? "Sending…" : "Send to my workflow"}
            </button>
          </div>
          <p className="text-sm text-ink-muted" aria-live="polite">
            {live.state === "idle" && "This posts your numbers to my workflow endpoint and shows exactly what comes back."}
            {live.state === "done" && live.data &&
              `Workflow answered in ${live.data.mode} mode at ${new Date(live.data.receivedAt).toLocaleTimeString()}.`}
            {live.state === "error" && "The workflow didn't answer. Try again in a moment."}
          </p>
          {live.state === "done" && live.data && (
            <pre className="overflow-x-auto rounded-sm border border-border bg-surface p-4 font-mono text-xs text-ink-muted">
              {JSON.stringify(live.data, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
