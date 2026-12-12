import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getConcept } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";
import { ConceptReel } from "@/components/lab/ConceptReel";

const c = getConcept("sari-sari-rush")!;

export const metadata: Metadata = {
  title: "Sari-Sari Rush (concept game)",
  description:
    "Concept project: a pixel-art corner-store game with three modes, earned perks, utang choices and restocking, built light enough to run as an HTML5 playable ad, inside a hub that works offline and installs like an app.",
  alternates: { canonical: "/lab/sari-sari-rush" },
};

const DECISIONS = [
  ["One verb first, choices later", "The first customer teaches the game: tap what they want. Everything else arrives while you play. Pandesal and kape are delivered mid-shift, shelves empty and need a refill tap, and later customers order two things at once."],
  ["Customers who talk back", "People say \"Pabili po!\" when they arrive and get impatient when you are slow. Some ask for utang, and you decide: lend it, and most pay you back later with a little extra, or point at the \"Bawal ang utang\" sign. The receipt shows who still owes you."],
  ["Perks you earn, never buy", "Before each shift you pick one perk: a fan that keeps customers patient, a radio that brings more suki, a bigger shelf, a helper who refills, or a charm that forgives one wrong tap. They unlock with lifetime tips and are never sold."],
  ["Three ways to play", "Shift is the 30-second classic. Daily Route gives everyone the same customers each day, with no perks, and only your first try counts. Fiesta Weekend runs 45 seconds with double tips and a busier crowd."],
  ["A real place, not a cartoon", "Pixel people at real proportions, string lights, sachets on a wire, a passing jeepney and a hand-lettered \"Bawal ang utang\" sign. The sky moves from dusk to night as the shift runs, and the soundtrack is made live in the browser."],
  ["Small enough for an ad network", "The whole game is one HTML file of about 70 KB with its pixel font inlined, far under the size limits ad networks set for playables."],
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

      {c.reel && (
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <ConceptReel {...c.reel} />
          <div className="prose-measure grid gap-3 text-ink-muted">
            <h2 className="text-xl font-semibold text-ink">What you&apos;re watching</h2>
            <ul className="grid list-disc gap-2 pl-5">
              <li>A perk picked before the shift, here Si Kuya, who refills empty shelves.</li>
              <li>Orders for one or two items, with a check mark as each one is handed over.</li>
              <li>A shelf that runs out (&quot;Ubos!&quot;) and fills back up.</li>
              <li>Pandesal and kape arriving partway through the shift.</li>
              <li>A customer asking for utang, and the choice to lend.</li>
              <li>The fiesta bonus, nightfall and the printed receipt at the end.</li>
            </ul>
          </div>
        </div>
      )}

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
