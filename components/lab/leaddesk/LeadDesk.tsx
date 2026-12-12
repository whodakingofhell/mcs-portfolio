"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FLOW, STAGES, ago, clock, dur, newId, randomCaller, replyFor, seed, symptomLabel, textBack, webLeads, windowFor,
  type FlowId, type Lead, type Stage,
} from "./data";
import { SYMPTOMS } from "@/components/lab/shadeline/data";

/** Seconds of the real flow, compressed so a whole rescue plays in about 12 seconds. */
const PLAN: { at: number; flow: FlowId; say: string }[] = [
  { at: 0, flow: "trigger", say: "The line rang out. Missed call logged." },
  { at: 1800, flow: "wait", say: "Waiting 20 seconds in case the office calls back first." },
  { at: 4200, flow: "text", say: "Nobody called back, so the text went out." },
  { at: 5200, flow: "log", say: "Lead added to the sheet." },
  { at: 8200, flow: "ping", say: "They replied. The dispatch chat was pinged so a person takes over." },
  { at: 11600, flow: "ping", say: "Booked an arrival window." },
];

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const on = () => setR(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return r;
}

export function LeadDesk() {
  const [now, setNow] = useState(() => Date.now());
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [active, setActive] = useState<FlowId | null>(null);
  const [running, setRunning] = useState(false);
  const [say, setSay] = useState("");
  const runs = useRef(0);
  const timers = useRef<number[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    const t = Date.now();
    const start = [...webLeads(), ...seed(t)];
    setLeads(start);
    setSel(start.find((l) => l.stage === "talking")?.id ?? start[0]?.id ?? null);
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    const list = timers.current;
    return () => { window.clearInterval(iv); list.forEach(clearTimeout); };
  }, []);

  const patch = useCallback((id: string, f: (l: Lead) => Lead) => setLeads((ls) => ls.map((l) => (l.id === id ? f(l) : l))), []);

  const ring = useCallback(() => {
    if (running) return;
    const i = 7 + runs.current++;
    const c = randomCaller(i);
    const first = c.name.split(" ")[0];
    const id = newId();
    const t0 = Date.now();
    const lead: Lead = { id, name: c.name, source: "call", symptom: c.symptom, urgency: SYMPTOMS.find((s) => s.id === c.symptom)?.urgency ?? 3, zip: c.zip, stage: "missed", firstAt: t0, messages: [], steps: [{ label: "Missed call", at: t0 }], sample: true };
    setLeads((ls) => [lead, ...ls]);
    setSel(id);
    setRunning(true);
    const k = reduce ? 0 : 1;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms * k));
    PLAN.forEach((p) => at(p.at, () => { setActive(p.flow); setSay(p.say); }));
    // The real wait is 20 seconds; the demo shows it compressed but stamps the real gap.
    at(4200, () => patch(id, (l) => ({ ...l, stage: "texted", textedAt: l.firstAt + 20_000, messages: [{ from: "desk", text: textBack(first), at: l.firstAt + 20_000 }], steps: [...l.steps, { label: "Text sent", at: l.firstAt + 20_000 }] })));
    at(5200, () => patch(id, (l) => ({ ...l, steps: [...l.steps, { label: "Logged to lead sheet", at: l.firstAt + 21_000 }] })));
    at(8200, () => patch(id, (l) => ({ ...l, stage: "talking", messages: [...l.messages, { from: "lead", text: replyFor(l.symptom), at: l.firstAt + 140_000 }], steps: [...l.steps, { label: "Customer replied, team pinged", at: l.firstAt + 140_000 }] })));
    at(10000, () => patch(id, (l) => ({ ...l, messages: [...l.messages, { from: "desk", text: `Thanks ${first}. A tech can be there ${windowFor(i).toLowerCase()}. Does that work?`, at: l.firstAt + 260_000 }] })));
    at(11600, () => patch(id, (l) => ({ ...l, stage: "booked", bookedWindow: windowFor(i), messages: [...l.messages, { from: "lead", text: "Perfect, see you then.", at: l.firstAt + 300_000 }], steps: [...l.steps, { label: "Window booked", at: l.firstAt + 300_000 }] })));
    at(12800, () => { setActive(null); setRunning(false); });
  }, [running, reduce, patch]);

  const detail = useRef<HTMLElement>(null);
  const choose = (id: string) => {
    setSel(id);
    // On narrow screens the thread sits under the board, so bring it into view.
    if (window.innerWidth < 1200) detail.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const by = useMemo(() => Object.fromEntries(STAGES.map((s) => [s.id, leads.filter((l) => l.stage === s.id)])) as Record<Stage, Lead[]>, [leads]);
  const calls = leads.filter((l) => l.source === "call");
  const texted = calls.filter((l) => l.textedAt);
  const fast = texted.filter((l) => l.textedAt! - l.firstAt <= 60_000).length;
  const median = (() => {
    const xs = texted.map((l) => l.textedAt! - l.firstAt).sort((a, b) => a - b);
    return xs.length ? xs[Math.floor(xs.length / 2)] : 0;
  })();
  const current = leads.find((l) => l.id === sel) ?? null;
  const web = leads.filter((l) => l.source === "web").length;

  return (
    <div className="ld-app">
      <header className="ld-top">
        <div className="ld-brand">
          <span className="ld-mark" aria-hidden="true" />
          <div>
            <p className="ld-brand__name">Shadeline Lead Desk</p>
            <p className="ld-brand__sub">Dispatch, sample day</p>
          </div>
        </div>
        <div className="ld-top__actions">
          <p className="ld-live" aria-live="polite">{say || "Ready. Ring the line to watch a missed call get rescued."}</p>
          <button type="button" className="ld-btn" onClick={ring} disabled={running}>
            <PhoneGlyph /> {running ? "Rescue in progress…" : "Ring the line"}
          </button>
        </div>
      </header>

      <section aria-label="Today at a glance" className="ld-stats">
        <Stat k="Missed calls" v={String(calls.length)} s="sample day, including any you ring" />
        <Stat k="Texted back within a minute" v={`${fast} of ${texted.length}`} s="the goal is every one" accent />
        <Stat k="Median time to first text" v={texted.length ? dur(median) : "none yet"} s="from ring to reply" />
        <Stat k="Booked" v={String(by.booked.length)} s={web ? `${web} came from the Shadeline quote form` : "book a quote on Shadeline to add one"} />
      </section>

      <div className="ld-main">
        <section className="ld-board" aria-label="Lead board">
          {STAGES.map((s) => (
            <div key={s.id} className={`ld-col ld-col--${s.id}`}>
              <h2 className="ld-col__head">
                <span>{s.label}</span>
                <span className="ld-count">{by[s.id].length}</span>
              </h2>
              <p className="ld-col__hint">{s.hint}</p>
              <ul className="ld-cards">
                {by[s.id].map((l) => (
                  <li key={l.id} className={reduce ? "" : "ld-in"}>
                    <button type="button" className="ld-card" aria-pressed={sel === l.id} onClick={() => choose(l.id)}>
                      <span className="ld-card__row">
                        <b>{l.name}</b>
                        <span className={`ld-src ld-src--${l.source}`}>{l.source === "web" ? "Web quote" : "Call"}</span>
                      </span>
                      <span className="ld-card__sym">{symptomLabel(l.symptom)}</span>
                      <span className="ld-card__row ld-card__meta">
                        <span>{l.zip}</span>
                        {l.textedAt ? (
                          <span className={l.textedAt - l.firstAt <= 60_000 ? "ld-ok" : "ld-late"}>Texted in {dur(l.textedAt - l.firstAt)}</span>
                        ) : l.source === "call" ? (
                          <span className="ld-wait">Waiting · {ago(l.firstAt, now)}</span>
                        ) : (
                          <span>{l.bookedWindow}</span>
                        )}
                      </span>
                      {l.bookedWindow && l.source === "call" && <span className="ld-card__win">{l.bookedWindow}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {s.id === "booked" && !web && (
                <Link className="ld-addweb" href="/lab/shadeline/site/quote">
                  Book a quote on the Shadeline site and it lands here →
                </Link>
              )}
            </div>
          ))}
        </section>

        <aside className="ld-detail" aria-label="Selected lead" ref={detail}>
          {current ? (
            <>
              <div className="ld-detail__head">
                <p className="ld-kicker">{current.source === "web" ? `Website quote ${current.ref ?? ""}` : "Missed call"} · {clock(current.firstAt)}</p>
                <h2>{current.name}</h2>
                <p className="ld-muted">
                  {symptomLabel(current.symptom)} · ZIP {current.zip} · urgency {current.urgency} of 5
                </p>
              </div>
              <div className="ld-phone" aria-label="Text thread">
                {current.messages.length === 0 ? (
                  <p className="ld-muted ld-phone__empty">No texts yet. The automation waits 20 seconds first.</p>
                ) : (
                  current.messages.map((m, i) => (
                    <div key={i} className={`ld-msg ld-msg--${m.from}`}>
                      <p>{m.text}</p>
                      <span>{clock(m.at)}</span>
                    </div>
                  ))
                )}
              </div>
              <h3 className="ld-h3">What happened</h3>
              <ol className="ld-steps">
                {current.steps.map((s, i) => (
                  <li key={i}>
                    <span>{s.label}</span>
                    <span className="ld-mono">{i === 0 ? clock(s.at) : `+${dur(s.at - current.firstAt)}`}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="ld-muted">Pick a lead to see its texts.</p>
          )}
        </aside>
      </div>

      <section className="ld-flow" aria-labelledby="ld-flow-h">
        <h2 id="ld-flow-h">The automation behind it</h2>
        <ol className="ld-nodes">
          {FLOW.map((f, i) => (
            <li key={f.id} className={`ld-node${active === f.id ? " is-on" : ""}`} aria-current={active === f.id ? "step" : undefined}>
              <span className="ld-node__n">0{i + 1}</span>
              <b>{f.label}</b>
              <p>{f.detail}</p>
            </li>
          ))}
        </ol>
        <p className="ld-note">
          In a real setup this runs on a workflow tool the business owns, connected to its phone number, a lead sheet and a team chat. In this demo it runs in your
          browser and nothing is sent.
        </p>
      </section>
    </div>
  );
}

function Stat({ k, v, s, accent }: { k: string; v: string; s: string; accent?: boolean }) {
  return (
    <div className={`ld-stat${accent ? " ld-stat--accent" : ""}`}>
      <p className="ld-stat__k">{k}</p>
      <p className="ld-stat__v">{v}</p>
      <p className="ld-stat__s">{s}</p>
    </div>
  );
}

function PhoneGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
    </svg>
  );
}
