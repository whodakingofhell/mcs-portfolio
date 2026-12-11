import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getConcept } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";

const c = getConcept("sari-sari-rush")!;

export const metadata: Metadata = {
  title: "Sari-Sari Rush (concept game)",
  description:
    "Concept project: a 30-second pixel-art corner-store game built as an HTML5 playable ad, with a game hub that works offline and installs like an app.",
  alternates: { canonical: "/lab/sari-sari-rush" },
};

const DECISIONS = [
  ["Thirty seconds, one verb", "Playable ads get a few seconds of attention, so the whole game is one action: tap the item the customer asks for. A shift lasts 30 seconds and ends on a receipt."],
  ["A real place, not a cartoon", "Pixel people at real proportions, string lights, sachets on a wire, a passing jeepney and a hand-lettered \"Bawal ang utang\" sign. The sky moves from dusk to night as the shift runs."],
  ["Sound made in the browser", "The lo-fi soundtrack is generated live with Web Audio: keys, bass, swung drums and crickets once night falls. No audio files to download."],
  ["Small enough for an ad network", "The game is one HTML file under 60 KB with its pixel font inlined, far under the size limits ad networks set for playables."],
  ["Fair by design", "Tips are earned only by playing. The store in the hub is a cosmetic preview with no real payments, no loot boxes and no timers that pressure you to pay."],
] as const;

const sectionCls = "grid gap-6 border-t border-border py-14 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12";

export default function SariSariCase() {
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
          <a className="btn-primary" href={c.demo}>
            Play it now
          </a>
          <a className="text-link tap" href={c.figma} target="_blank" rel="noopener noreferrer">
            View the Figma file
          </a>
        </div>
      </header>

      <figure className="grid gap-3">
        <Image
          src="/lab/sari-sari-rush/play.webp"
          alt="Pixel-art sari-sari store at night: three customers at the counter asking for ice and phone load, a Fiesta tips x2 banner and a jeepney passing behind."
          width={1170}
          height={996}
          className="w-full max-w-3xl border border-border"
          priority
        />
        <figcaption className="font-mono text-xs text-ink-muted">Mid-shift, during a Fiesta bonus. Drawn at 180 × 320 and scaled up pixel for pixel.</figcaption>
      </figure>

      <section aria-labelledby="brief" className={`${sectionCls} mt-16`}>
        <h2 id="brief" className="text-xl font-semibold">
          The brief I set
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            Build a playable ad, the small interactive games that run inside mobile ads, from scratch: something a studio could drop into an
            ad network as is. It had to load fast, teach itself in one second and end on a clear call to action.
          </p>
          <p>
            Then wrap it in a hub so it also stands alone as a game you can come back to: modes, a record of your shifts and an install
            button, all without an account.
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

      <section aria-labelledby="hub" className={sectionCls}>
        <h2 id="hub" className="text-xl font-semibold">
          The hub, in Figma and in code
        </h2>
        <div className="grid gap-6">
          <p className="prose-measure text-ink-muted">
            The hub was designed in Figma first, as editable frames built from components: a rail tab set, stat cards and icons. The coded
            version keeps your shifts in this browser only, works offline once loaded and can be installed to a phone&apos;s home screen.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <Image src="/lab/sari-sari-rush/figma-hub-home.webp" alt="Figma frame of the hub home: a side rail, the headline 'Tonight's shift is waiting.', a glowing orb timer and four stat cards." width={1440} height={900} className="w-full border border-border" />
            <Image src="/lab/sari-sari-rush/hub-home.webp" alt="The coded hub home in the browser, matching the Figma frame, with tips per shift shown as a bar chart." width={1440} height={900} className="w-full border border-border" />
          </div>
        </div>
      </section>

      <section aria-labelledby="measure" className={sectionCls}>
        <h2 id="measure" className="text-xl font-semibold">
          What I&apos;d measure with a real studio
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            There are no results here, because nobody has run it as an ad yet. In a real campaign I&apos;d track how many people start a shift,
            how many finish it, taps on the end card&apos;s call to action, and load time on slow phones.
          </p>
          <p>Numbers you see in the hub come from your own play on this device. Nothing is sent anywhere.</p>
        </div>
      </section>

      <nav className="flex flex-wrap gap-6 border-t border-border pt-10" aria-label="Concept navigation">
        <a className="btn-primary" href={c.demo}>
          Play a shift
        </a>
        <Link className="text-link tap" href="/lab">
          All concepts
        </Link>
      </nav>
    </article>
  );
}
