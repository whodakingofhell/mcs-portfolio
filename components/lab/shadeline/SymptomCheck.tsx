"use client";

import Link from "next/link";
import { useState } from "react";
import { SYMPTOMS, URGENCY_LABEL, usd, type SymptomId } from "./data";
import { SymptomIcon } from "./icons";

/** Six symptoms, one answer card. The answer card's button carries the symptom into the quote form. */
export function SymptomCheck() {
  const [id, setId] = useState<SymptomId>("warm");
  const s = SYMPTOMS.find((x) => x.id === id)!;

  return (
    <section className="sl-check sl-wrap" id="check" aria-labelledby="sl-check-title">
      <div className="sl-check__picker">
        <p className="sl-eyebrow">Symptom check</p>
        <h2 id="sl-check-title" className="sl-h2">
          What&apos;s your AC doing?
        </h2>
        <div className="sl-tiles" role="group" aria-label="Pick the closest symptom">
          {SYMPTOMS.map((x) => (
            <button
              key={x.id}
              type="button"
              className="sl-tile"
              aria-pressed={x.id === id}
              onClick={() => setId(x.id)}
            >
              <SymptomIcon id={x.id} />
              <span>{x.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sl-answer" aria-live="polite">
        <p className="sl-mono">Likely cause</p>
        <h3 key={s.id} className="sl-answer__cause">{s.cause}</h3>
        <p className="sl-answer__why">{s.why}</p>
        <div className="sl-answer__first">
          <span className="sl-mono">Check this first</span>
          <p>{s.checkFirst}</p>
        </div>
        <div className="sl-meter">
          <span>Urgency</span>
          <b>{URGENCY_LABEL[s.urgency]}</b>
          <span className="sl-meter__bars" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <i key={n} data-on={n <= s.urgency} />
            ))}
          </span>
        </div>
        <p className="sl-answer__range">
          <b>
            {usd(s.range[0])}–{usd(s.range[1])}
          </b>
          <span>typical range, sample data</span>
        </p>
        <Link className="sl-btn sl-btn--call sl-btn--block" href={`/lab/shadeline/site/quote?symptom=${s.id}`}>
          Send this to a tech
        </Link>
        <p className="sl-fine">Prefills your quote. The final price is confirmed on site before any work.</p>
      </div>
    </section>
  );
}
