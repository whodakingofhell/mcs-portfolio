"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SYMPTOMS, URGENCY_LABEL, getSymptom, inServiceArea, usd, type SymptomId } from "./data";
import { Check, SymptomIcon } from "./icons";

type Step = 0 | 1 | 2 | 3;
const STEPS = ["What's wrong", "Where", "When"] as const;
const SLOTS = ["8–10 AM", "12–2 PM", "2–4 PM", "4–6 PM"] as const;
const SLOT_START = [8, 12, 14, 16];

type Fields = { address: string; zip: string; name: string; phone: string };
type Errors = Partial<Record<keyof Fields | "slot", string>>;

function windows(now: Date) {
  return [0, 1, 2].map((offset) => {
    const day = new Date(now);
    day.setDate(now.getDate() + offset);
    const label = offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : day.toLocaleDateString("en-US", { weekday: "long" });
    return {
      label,
      key: day.toISOString().slice(0, 10),
      slots: SLOTS.map((s, i) => ({
        id: `${day.toISOString().slice(0, 10)}-${i}`,
        text: s,
        // Sample availability: past windows today are closed, and one window per day shows as full.
        open: !(offset === 0 && SLOT_START[i] <= now.getHours() + 1) && (i + offset) % 4 !== 1,
      })),
    };
  });
}

const digits = (v: string) => v.replace(/\D/g, "");

export function QuoteFlow() {
  const [step, setStep] = useState<Step>(0);
  const [symptom, setSymptom] = useState<SymptomId>("warm");
  const [f, setF] = useState<Fields>({ address: "", zip: "", name: "", phone: "" });
  const [slot, setSlot] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [ref, setRef] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const days = useMemo(() => windows(new Date()), []);

  useEffect(() => {
    const s = getSymptom(new URLSearchParams(window.location.search).get("symptom"));
    if (s) setSymptom(s.id);
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const s = getSymptom(symptom)!;
  const zipOk = f.zip.length === 5 && inServiceArea(f.zip);
  const slotText = (() => {
    for (const d of days) for (const x of d.slots) if (x.id === slot) return `${d.label}, ${x.text}`;
    return "";
  })();

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const validate = (): boolean => {
    const e: Errors = {};
    if (step === 1) {
      if (f.address.trim().length < 5) e.address = "Enter the street address.";
      if (!/^\d{5}$/.test(f.zip.trim())) e.zip = "Enter a 5-digit ZIP.";
      else if (!inServiceArea(f.zip)) e.zip = "That ZIP is outside our area. Valley ZIPs start with 850, 852 or 853.";
      if (f.name.trim().length < 2) e.name = "Enter a name we can ask for.";
      if (digits(f.phone).length !== 10) e.phone = "Enter a 10-digit mobile number.";
    }
    if (step === 2 && !slot) e.slot = "Pick an arrival window.";
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`sl-${first}`)?.focus();
    return !first;
  };

  const next = () => {
    if (!validate()) return;
    if (step === 2) {
      const id = `SL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      try {
        const key = "shadeline.leads";
        const list = JSON.parse(localStorage.getItem(key) || "[]");
        list.push({ id, at: Date.now(), symptom, urgency: s.urgency, zip: f.zip, name: f.name.trim(), phoneLast4: digits(f.phone).slice(-4), window: slotText });
        localStorage.setItem(key, JSON.stringify(list.slice(-20)));
      } catch {
        /* storage can be blocked; the confirmation still shows */
      }
      setRef(id);
    }
    setStep((x) => (x + 1) as Step);
  };

  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span className="sl-err" id={`sl-${k}-err`}>
        {errors[k]}
      </span>
    ) : null;
  const described = (k: keyof Errors) => (errors[k] ? `sl-${k}-err` : undefined);

  return (
    <div className="sl-quote sl-wrap">
      <div className="sl-quote__form">
        {step < 3 && (
          <ol className="sl-stepper" aria-label="Progress">
            {STEPS.map((label, i) => (
              <li key={label} data-state={i < step ? "done" : i === step ? "now" : "next"} aria-current={i === step ? "step" : undefined}>
                <i aria-hidden="true" />
                {i + 1} · {label}
              </li>
            ))}
          </ol>
        )}

        {step === 0 && (
          <>
            <h1 className="sl-h1 sl-h1--md" tabIndex={-1} ref={heading}>
              What&apos;s your AC doing?
            </h1>
            <fieldset className="sl-radios">
              <legend className="sl-sr">Symptom</legend>
              {SYMPTOMS.map((x) => (
                <label key={x.id} className="sl-tile sl-tile--radio" data-checked={x.id === symptom}>
                  <input type="radio" name="symptom" value={x.id} checked={x.id === symptom} onChange={() => setSymptom(x.id)} />
                  <SymptomIcon id={x.id} />
                  <span>{x.label}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="sl-h1 sl-h1--md" tabIndex={-1} ref={heading}>
              Where should we send the tech?
            </h1>
            <p className="sl-lede">We only use this to check you&apos;re in our area and to text you arrival updates.</p>
            <div className="sl-fields">
              <label className="sl-field sl-field--wide">
                <span>Street address</span>
                <input id="sl-address" autoComplete="street-address" value={f.address} onChange={set("address")} aria-invalid={!!errors.address} aria-describedby={described("address")} />
                {err("address")}
              </label>
              <label className="sl-field">
                <span>ZIP</span>
                <input id="sl-zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={f.zip} onChange={set("zip")} aria-invalid={!!errors.zip} aria-describedby={described("zip")} />
                {err("zip")}
              </label>
              <label className="sl-field">
                <span>Your name</span>
                <input id="sl-name" autoComplete="name" value={f.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={described("name")} />
                {err("name")}
              </label>
              <label className="sl-field">
                <span>Mobile for text updates</span>
                <input id="sl-phone" type="tel" inputMode="tel" autoComplete="tel-national" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone} aria-describedby={described("phone")} />
                {err("phone")}
              </label>
            </div>
            {zipOk && (
              <p className="sl-area-ok" role="status">
                <Check /> {f.zip} is in our area. Nearest tech is about 25 minutes away (sample).
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="sl-h1 sl-h1--md" tabIndex={-1} ref={heading}>
              Pick an arrival window.
            </h1>
            <p className="sl-lede">Your tech texts you when they&apos;re 20 minutes out.</p>
            <fieldset className="sl-days" aria-describedby={described("slot")}>
              <legend className="sl-sr">Arrival window</legend>
              {days.map((d) => (
                <div key={d.key} className="sl-day">
                  <p className="sl-day__name">{d.label}</p>
                  {d.slots.map((x, i) => (
                    <label key={x.id} className="sl-slot" data-checked={slot === x.id} data-open={x.open}>
                      <input id={i === 0 && d.key === days[0].key ? "sl-slot" : undefined} type="radio" name="slot" value={x.id} disabled={!x.open} checked={slot === x.id} onChange={() => setSlot(x.id)} />
                      {x.text}
                      {!x.open && <small>Full</small>}
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
            {err("slot")}
          </>
        )}

        {step === 3 && (
          <div className="sl-done">
            <span className="sl-done__badge" aria-hidden="true">
              <Check />
            </span>
            <h1 className="sl-h1 sl-h1--md" tabIndex={-1} ref={heading}>
              You&apos;re booked, {f.name.trim().split(" ")[0]}.
            </h1>
            <p className="sl-lede">
              Request <b>{ref}</b> for {slotText}. In a real build the office and your phone would get a text right now. In this concept, nothing leaves your browser.
            </p>
            <div className="sl-actions">
              <Link className="sl-btn sl-btn--primary" href="/lab/shadeline/site">
                Back to the home page
              </Link>
              <Link className="sl-btn sl-btn--ghost" href="/lab/shadeline">
                Read how this was built
              </Link>
            </div>
          </div>
        )}

        {step < 3 && (
          <div className="sl-formnav">
            {step > 0 ? (
              <button type="button" className="sl-back" onClick={() => setStep((x) => (x - 1) as Step)}>
                ← Back
              </button>
            ) : (
              <span />
            )}
            <button type="button" className="sl-btn sl-btn--primary" onClick={next}>
              {step === 0 ? "Next: where" : step === 1 ? "Next: pick a time" : "Book this window"}
            </button>
          </div>
        )}
      </div>

      <aside className="sl-summary" aria-label="Your request">
        <p className="sl-mono">Your request</p>
        <dl>
          <div>
            <dt>Symptom</dt>
            <dd>{s.label}</dd>
          </div>
          <div>
            <dt>Likely cause</dt>
            <dd>{s.cause}</dd>
          </div>
          <div>
            <dt>Typical range</dt>
            <dd className="sl-summary__range">
              {usd(s.range[0])}–{usd(s.range[1])} (sample)
            </dd>
          </div>
          {zipOk && (
            <div>
              <dt>Where</dt>
              <dd>{f.zip}</dd>
            </div>
          )}
          {slotText && (
            <div>
              <dt>When</dt>
              <dd>{slotText}</dd>
            </div>
          )}
        </dl>
        <span className="sl-urgency" data-level={s.urgency}>
          {URGENCY_LABEL[s.urgency]}
        </span>
        <p className="sl-fine">Nothing is charged online. Your tech confirms the price before starting.</p>
      </aside>
    </div>
  );
}
