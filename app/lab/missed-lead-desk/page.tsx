import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getConcept } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";

const c = getConcept("missed-lead-desk")!;

export const metadata: Metadata = {
  title: "Shadeline Lead Desk (concept)",
  description:
    "Concept project: a missed-call text-back automation and the dashboard that shows it working, built for the fictional Shadeline Air Co.",
  alternates: { canonical: "/lab/missed-lead-desk" },
};

const SWATCHES = [
  { name: "Ledger 50", hex: "#f8f7f1", note: "Background" },
  { name: "Graphite 950", hex: "#1b1915", note: "Text, 16.4:1 on background" },
  { name: "Answer green 800", hex: "#294d37", note: "Every action. White on it: 9.5:1" },
  { name: "Answer green 100", hex: "#e4f2ea", note: "The one number that matters" },
  { name: "Missed red 500", hex: "#ed4f44", note: "Only for calls nobody answered" },
];

const DECISIONS = [
  ["Show the rescue, not a chart", "A dashboard of numbers doesn't prove an automation works. \"Ring the line\" plays a full missed call in about 12 seconds: the card moves across the board, the text appears in the thread and each step of the flow lights up as it runs."],
  ["One number up top", "The highlighted stat is \"texted back within a minute\". It's the promise the automation makes, so it's the first thing the owner sees."],
  ["A person's name on every text", "The reply is signed by a real first name and asks one plain question. It's written to sound like the office, not like a bot."],
  ["Wait before texting", "The flow waits 20 seconds so a person in the office can call back first. If someone does, the text never goes out."],
  ["Hand off to a human fast", "As soon as the customer replies, the team chat gets a ping. The automation starts the conversation and a person finishes it."],
] as const;

const sectionCls = "grid gap-6 border-t border-border py-14 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12";

export default function LeadDeskCase() {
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
          <Link className="btn-primary" href="/lab/missed-lead-desk/site">
            Open the live board
          </Link>
          {c.figma && (
            <a className="text-link tap" href={c.figma} target="_blank" rel="noopener noreferrer">
              View the Figma file
            </a>
          )}
        </div>
      </header>

      <figure className="grid gap-3">
        <Image
          src="/lab/missed-lead-desk/board.webp"
          alt="The Lead Desk mid-rescue: a new missed call has just moved to Texted back, the thread shows the text that went out, and step 3 of the automation is lit."
          width={1440}
          height={900}
          className="w-full border border-border"
          priority
        />
        <figcaption className="font-mono text-xs text-ink-muted">Mid-rescue, about 4 seconds after pressing &quot;Ring the line&quot;. Every lead is sample data.</figcaption>
      </figure>

      <section aria-labelledby="brief" className={`${sectionCls} mt-16`}>
        <h2 id="brief" className="text-xl font-semibold">
          The brief I set
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            A small trades business misses calls all day: the owner is on a roof, the office is on another line. A caller who hears voicemail often just calls the next
            company on the list.
          </p>
          <p>
            The automation answers every missed call with a text inside a minute, logs it and tells the team. The dashboard exists so the owner can trust it is working,
            and it&apos;s the same board where website quotes from{" "}
            <Link className="text-link" href="/lab/shadeline">
              Concept 01
            </Link>{" "}
            show up.
          </p>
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
            Generated as OKLCH ramps: ledger paper and graphite for the desk, a deep answer green for everything you can press, and a missed red kept for one job only.
            Every text pairing was measured against WCAG AA first.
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

      <section aria-labelledby="phone" className={sectionCls}>
        <h2 id="phone" className="text-xl font-semibold">
          On a phone
        </h2>
        <div className="grid gap-6 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:items-start">
          <Image src="/lab/missed-lead-desk/phone.webp" alt="The Lead Desk on a phone: stats in two columns, then the board stacked by stage." width={585} height={1266} className="w-full border border-border" />
          <div className="prose-measure grid gap-4 text-ink-muted">
            <p>Owners check this from a truck, so the board stacks by stage on a phone, and tapping a lead scrolls straight to its texts.</p>
            <p>Status changes are announced to screen readers through a polite live region, and everything works with a keyboard.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="measure" className={sectionCls}>
        <h2 id="measure" className="text-xl font-semibold">
          What I&apos;d measure with a real client
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            There are no results here, because a concept has no real callers. With a real business I&apos;d track missed calls per week, how many get a text inside a
            minute, how many reply, and how many of those turn into a booked visit.
          </p>
          <p>In this demo nothing is sent and nothing leaves your browser.</p>
        </div>
      </section>

      <nav className="flex flex-wrap gap-6 border-t border-border pt-10" aria-label="Concept navigation">
        <Link className="btn-primary" href="/lab/missed-lead-desk/site">
          Ring the line yourself
        </Link>
        <Link className="text-link tap" href="/lab">
          All concepts
        </Link>
      </nav>
    </article>
  );
}
