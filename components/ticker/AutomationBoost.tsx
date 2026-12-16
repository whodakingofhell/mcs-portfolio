"use client";

import { useRef, useState } from "react";

/* Background "market board" for the why-automate section.
   Arrows only, no invented numbers: each tick says which way a business
   signal moves once routine work is automated. */
const ticks: { label: string; up: boolean }[] = [
  { label: "Reply time", up: false },
  { label: "Revenue hours", up: true },
  { label: "Manual data entry", up: false },
  { label: "Orders handled", up: true },
  { label: "Missed bookings", up: false },
  { label: "Customer follow-ups", up: true },
  { label: "Copy-paste errors", up: false },
  { label: "Capacity without hiring", up: true },
  { label: "Overtime", up: false },
  { label: "Leads answered same day", up: true },
];

const benefits = [
  {
    title: "Answer customers sooner",
    body: "Messages get sorted and a reply drafted the moment they land, so nobody waits for someone to open the inbox.",
  },
  {
    title: "Give hours back to selling",
    body: "Copying data between apps, chasing confirmations and building the same report every week run on their own. Your team spends that time on clients.",
  },
  {
    title: "Cut operating costs",
    body: "Repetitive steps stop needing a person in the loop. You handle more work with the team you already have instead of hiring to keep up.",
  },
  {
    title: "Fewer costly mistakes",
    body: "A workflow does the same step the same way every time. No typos in an invoice, no booking lost in a chat thread.",
  },
  {
    title: "Never miss a lead or booking",
    body: "New enquiries are logged, assigned and followed up automatically, day or night, so money stops slipping through the cracks.",
  },
  {
    title: "See what is happening",
    body: "Every request leaves a clear trail and the team gets alerted where they already work, so problems surface before customers notice.",
  },
];

function Arrow({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
      <path d={up ? "M5 1 L9 8 L1 8 Z" : "M5 9 L9 2 L1 2 Z"} fill="currentColor" />
    </svg>
  );
}

function Tape({ reverse = false }: { reverse?: boolean }) {
  const row = [...ticks, ...ticks];
  return (
    <div className={`boost-tape ${reverse ? "boost-tape--rev" : ""}`} aria-hidden="true">
      {row.map((t, i) => (
        <span key={i} className="boost-tick">
          <span className="boost-tick__label">{t.label}</span>
          <span className={t.up ? "boost-up" : "boost-down"}>
            <Arrow up={t.up} />
          </span>
        </span>
      ))}
    </div>
  );
}

export function AutomationBoost() {
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  }

  return (
    <section id="why-automate" aria-labelledby="boost-title" className="section">
      <div className="container-page">
        <div
          ref={ref}
          onPointerMove={onMove}
          className={`boost ${paused ? "boost--paused" : ""}`}
        >
          {/* Background board: decorative, autoplays, pausable */}
          <div className="boost-bg" aria-hidden="true">
            <svg className="boost-chart" viewBox="0 0 1200 400" preserveAspectRatio="none">
              <defs>
                <linearGradient id="boost-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.22" />
                  <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[80, 160, 240, 320].map((y) => (
                <line key={y} x1="0" x2="1200" y1={y} y2={y} className="boost-grid" />
              ))}
              <path
                className="boost-area"
                d="M0 340 L100 330 L180 345 L260 300 L340 310 L420 265 L500 280 L580 230 L660 240 L740 190 L820 200 L900 150 L980 160 L1060 110 L1140 95 L1200 70 L1200 400 L0 400 Z"
                fill="url(#boost-area)"
              />
              <path
                className="boost-line"
                pathLength={1}
                d="M0 340 L100 330 L180 345 L260 300 L340 310 L420 265 L500 280 L580 230 L660 240 L740 190 L820 200 L900 150 L980 160 L1060 110 L1140 95 L1200 70"
              />
              <path
                className="boost-line boost-line--low"
                pathLength={1}
                d="M0 90 L120 100 L220 120 L320 150 L420 170 L520 210 L620 220 L720 260 L820 280 L920 300 L1020 320 L1120 330 L1200 345"
              />
            </svg>
            <div className="boost-tapes">
              <Tape />
              <Tape reverse />
            </div>
          </div>

          {/* Foreground content */}
          <div className="boost-content">
            <div className="grid gap-4 md:max-w-[44rem]">
              <p className="font-mono text-xs text-ink-muted">Why automate</p>
              <h2 id="boost-title" className="display-h2">
                What changes when the repeat work runs itself.
              </h2>
              <p className="prose-measure text-ink-muted">
                I build the systems that take repeat work off a team&apos;s plate: inboxes that sort themselves, bookings
                that confirm themselves, data that moves between apps without anyone copying it. Here is what that means
                for a business.
              </p>
            </div>
            <ul className="boost-grid-cards">
              {benefits.map((b) => (
                <li key={b.title} className="boost-card">
                  <h3 className="font-semibold text-ink">{b.title}</h3>
                  <p className="text-sm text-ink-muted">{b.body}</p>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                className="tap text-sm text-ink-muted underline-offset-4 hover:underline"
                onClick={() => setPaused((p) => !p)}
                aria-pressed={paused}
              >
                {paused ? "Play background" : "Pause background"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
