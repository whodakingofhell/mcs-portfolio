import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getConcept } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";

const c = getConcept("shadeline")!;

export const metadata: Metadata = {
  title: "Shadeline Air Co. (concept)",
  description: "Concept project: an HVAC lead site designed in Figma and built in Next.js, with a symptom check, sample price ranges and a live CSS 3D rooftop.",
  alternates: { canonical: "/lab/shadeline" },
};

const SWATCHES = [
  { name: "Adobe 50", hex: "#fcf6ef", note: "Background" },
  { name: "Adobe 950", hex: "#1d1914", note: "Text, 16.3:1 on background" },
  { name: "Shade teal 800", hex: "#254a50", note: "Every action. White on it: 9.7:1" },
  { name: "Night 950", hex: "#101c1d", note: "Answer and summary cards" },
  { name: "Sun coral 500", hex: "#e65b2d", note: "Heat, urgency and the phone only" },
];

const DECISIONS = [
  ["Answer before asking", "The first thing to tap is a symptom, not a contact form. The visitor gets a likely cause and a thing to check before anyone asks for their number."],
  ["Show a price range up front", "Each answer shows a typical range, clearly marked as sample data. A range sets expectations without promising a price nobody has quoted yet."],
  ["One color means heat", "Sun coral is reserved for the outside temperature, urgency and the phone number. Everything else that's clickable is shade teal, so the eye always finds the call button."],
  ["Windows, not callbacks", "The quote form ends with real arrival windows instead of \"we'll call you\". Full and past windows are shown as closed, the way a dispatcher's board would."],
  ["Thumbs first", "On phones a dock with Call and Get a quote stays at the bottom of the screen. Every target is at least 44px tall."],
] as const;

const sectionCls = "grid gap-6 border-t border-border py-14 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12";

export default function ShadelineCase() {
  return (
    <article className="container-page pb-20">
      <header className="grid gap-6 pt-14 pb-12 md:pt-20">
        <Link href="/lab" className="text-link tap w-fit text-sm">
          ← All concepts
        </Link>
        <ConceptBadge />
        <h1 className="max-w-[24ch] text-3xl font-semibold">{c.title}</h1>
        <p className="prose-measure text-lg text-ink-muted">{c.summary}</p>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Brand</dt>
            <dd className="text-sm">{c.brand}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Year</dt>
            <dd className="text-sm">2026</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Skills</dt>
            <dd className="flex flex-wrap gap-2">
              {c.skills.map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-6">
          <Link className="btn-primary" href="/lab/shadeline/site">
            Open the live demo
          </Link>
          <a className="text-link tap" href={c.figma} target="_blank" rel="noopener noreferrer">
            View the Figma file
          </a>
        </div>
      </header>

      <figure className="grid gap-3">
        <Image
          src="/lab/shadeline/desktop-home.webp"
          alt="Shadeline home page: headline 'It's 112° out. Let's make it 76° in.', a rooftop scene with an AC unit, and a thermostat card."
          width={1440}
          height={900}
          className="w-full border border-border"
          priority
        />
        <figcaption className="font-mono text-xs text-ink-muted">The live demo at desktop width. The rooftop is CSS 3D, not a video.</figcaption>
      </figure>

      <section aria-labelledby="brief" className={`${sectionCls} mt-16`}>
        <h2 id="brief" className="text-xl font-semibold">
          The brief I set
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            Someone in Phoenix opens an AC company&apos;s site because their house is getting hot. They want to know three things: what&apos;s
            wrong, roughly what it costs, and when someone can come. Most trades sites ask for their details before answering any of that.
          </p>
          <p>Shadeline answers first. The goal of every screen is a booked arrival window, reached without a phone call if the visitor prefers.</p>
        </div>
      </section>

      <section aria-labelledby="decisions" className={sectionCls}>
        <h2 id="decisions" className="text-xl font-semibold">
          Design decisions
        </h2>
        <ol className="grid gap-6">
          {DECISIONS.map(([h, p], i) => (
            <li key={h} className="grid gap-1">
              <p className="font-mono text-xs text-ink-muted">0{i + 1}</p>
              <h3 className="font-semibold">{h}</h3>
              <p className="prose-measure text-ink-muted">{p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="palette" className={sectionCls}>
        <h2 id="palette" className="text-xl font-semibold">
          A palette of its own
        </h2>
        <div className="grid gap-6">
          <p className="prose-measure text-ink-muted">
            The colors were generated as OKLCH ramps (sun-bleached adobe neutrals, a deep shade teal and a sun coral), then every text pairing
            was measured against WCAG AA before any screen was drawn.
          </p>
          <ul className="grid gap-3 sm:grid-cols-5">
            {SWATCHES.map((s) => (
              <li key={s.hex} className="grid gap-2">
                <span className="block aspect-square border border-border" style={{ background: s.hex }} aria-hidden="true" />
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="font-mono text-xs text-ink-muted">{s.hex}</span>
                <span className="text-xs text-ink-muted">{s.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="figma" className={sectionCls}>
        <h2 id="figma" className="text-xl font-semibold">
          In Figma
        </h2>
        <div className="grid gap-6">
          <p className="prose-measure text-ink-muted">
            Colors live in a variables collection, and every screen is built from components: Button (primary, secondary, call), Symptom
            tile (default, selected, with a swappable icon), Service card and Field. The same names carry over into the code.
          </p>
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
            <Image src="/lab/shadeline/figma-quote.webp" alt="Figma frame of the quote page: a three-step progress bar, address fields and a dark summary card." width={1440} height={791} className="w-full border border-border" />
            <Image src="/lab/shadeline/figma-phone.webp" alt="Figma frame of the phone home page with a sticky Call now and Get a quote bar." width={390} height={844} className="w-full border border-border" />
          </div>
        </div>
      </section>

      <section aria-labelledby="stage" className={sectionCls}>
        <h2 id="stage" className="text-xl font-semibold">
          The live rooftop
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            Drag the indoor temperature and the whole scene answers: the fan speeds up, cold air rises faster, the shade line stretches across
            the roof and the heat rings fade. It&apos;s a few kilobytes of CSS 3D and one animation loop, not a video.
          </p>
          <p>
            Only transform and opacity animate, springs step at a fixed 1/120 s so they feel the same at 60 or 144 Hz, the loop pauses when
            the scene is off screen, and visitors who prefer reduced motion get a still frame.
          </p>
        </div>
      </section>

      <section aria-labelledby="measure" className={sectionCls}>
        <h2 id="measure" className="text-xl font-semibold">
          What I&apos;d measure with a real client
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            There are no results here, because a concept has no real visitors. With a real company I&apos;d track how many visitors use the
            symptom check, where people leave the three-step form, calls from the phone dock, and which symptoms come up most each month.
          </p>
          <p>
            Quotes booked in the demo are saved in your own browser only, and the{" "}
            <Link className="text-link" href="/lab/missed-lead-desk">
              Lead Desk
            </Link>{" "}
            picks them up and shows them on its board.
          </p>
        </div>
      </section>

      <nav className="flex flex-wrap gap-6 border-t border-border pt-10" aria-label="Concept navigation">
        <Link className="btn-primary" href="/lab/shadeline/site">
          Try the demo
        </Link>
        <Link className="text-link tap" href="/lab">
          All concepts
        </Link>
      </nav>
    </article>
  );
}
