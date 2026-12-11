import type { Metadata } from "next";
import Link from "next/link";
import { RooftopStage } from "@/components/lab/shadeline/RooftopStage";
import { SymptomCheck } from "@/components/lab/shadeline/SymptomCheck";
import { SERVICES } from "@/components/lab/shadeline/data";
import { Check } from "@/components/lab/shadeline/icons";

export const metadata: Metadata = { title: "Same-day AC repair in Phoenix", alternates: { canonical: "/lab/shadeline/site" } };

const PROMISES = ["Price range before we roll", "Text when your tech is 20 min out", "No diagnosis fee with a repair"];
const STEPS = [
  ["01", "Tell us the symptom", "Six taps, no account."],
  ["02", "See the likely cause and range", "Before anyone drives out."],
  ["03", "Pick an arrival window", "We text when the tech is 20 min out."],
] as const;
const PERKS = ["Spring and fall tune-ups", "Front of the line when it's over 110°", "15% off parts and labor", "Filter reminders by text"];

export default function ShadelineHome() {
  return (
    <div id="sl-main">
      <section className="sl-hero sl-wrap">
        <div className="sl-hero__copy">
          <p className="sl-pill">
            <i aria-hidden="true" /> Same-day AC repair across the Valley
          </p>
          <h1 className="sl-h1">
            It&apos;s 112° out.
            <br />
            Let&apos;s make it 76° in.
          </h1>
          <p className="sl-lede">
            Tell us what your AC is doing. You get a likely cause, a price range before anyone drives out, and a text when your tech is on
            the way.
          </p>
          <div className="sl-actions">
            <a className="sl-btn sl-btn--primary" href="#check">
              Check my AC in 30 seconds
            </a>
            <a className="sl-btn sl-btn--ghost" href="#plan">
              See plans
            </a>
          </div>
          <ul className="sl-promises">
            {PROMISES.map((p) => (
              <li key={p}>
                <Check /> {p}
              </li>
            ))}
          </ul>
        </div>
        <RooftopStage />
      </section>

      <ol className="sl-steps sl-wrap">
        {STEPS.map(([n, h, s]) => (
          <li key={n}>
            <span className="sl-mono sl-steps__n">{n}</span>
            <span>
              <b>{h}</b>
              <small>{s}</small>
            </span>
          </li>
        ))}
      </ol>

      <SymptomCheck />

      <section className="sl-services" aria-labelledby="sl-services-title">
        <div className="sl-wrap">
          <div className="sl-services__head">
            <div>
              <p className="sl-eyebrow">What we do</p>
              <h2 id="sl-services-title" className="sl-h2">
                Three jobs, done properly.
              </h2>
            </div>
            <p className="sl-muted">
              Licensed techs. Upfront ranges.
              <br />
              No surprise trip fees.
            </p>
          </div>
          <ul className="sl-cards">
            {SERVICES.map((s) => (
              <li key={s.slug} className="sl-card">
                <span className="sl-mono sl-steps__n">{s.number}</span>
                <h3 className="sl-h3">{s.title}</h3>
                <p className="sl-muted">{s.short}</p>
                <Link className="sl-link" href={`/lab/shadeline/site/${s.slug}`}>
                  {s.link} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sl-plan sl-wrap" id="plan" aria-labelledby="sl-plan-title">
        <div>
          <p className="sl-eyebrow">Maintenance plan</p>
          <h2 id="sl-plan-title" className="sl-h2 sl-h2--xl">
            Join the Shade Club.
          </h2>
          <p className="sl-lede">Two tune-ups a year, priority booking on the hottest days, and 15% off any repair. Cancel any month.</p>
        </div>
        <div className="sl-plan__card">
          <p className="sl-plan__price">
            <b>$19</b> <span>/month, sample price</span>
          </p>
          <ul>
            {PERKS.map((p) => (
              <li key={p}>
                <Check /> {p}
              </li>
            ))}
          </ul>
          <Link className="sl-btn sl-btn--light sl-btn--block" href="/lab/shadeline/site/quote">
            Join the Shade Club
          </Link>
        </div>
      </section>
    </div>
  );
}
