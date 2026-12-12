import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getConcept } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";

const c = getConcept("kanto-lights")!;

export const metadata: Metadata = {
  title: "Kanto Lights (concept game)",
  description:
    "Concept project: a cozy pixel-art street of Filipino mini-games. Sungka with two bots, a lantern-making puzzle, online rooms with no accounts, and a shop that sells looks only.",
  alternates: { canonical: "/lab/kanto-lights" },
};

const DECISIONS = [
  ["The street is the menu", "There's no dashboard on top of the game. You walk a barrio street, and each house is a game: Lola's porch for Sungka, the lantern workshop, the tiangge for cosmetics. Two lots are still dark and open in later updates."],
  ["Its own clock", "A clock on the street runs one game minute per real second, from Friday at 5:30 PM into the night. The sky, the string lights and the crickets follow it. It doesn't try to match your real time zone."],
  ["Bots with personalities", "Lola looks one move ahead and is sometimes generous. Tito Ben searches several moves deep with minimax and alpha-beta pruning, and still answers in about a tenth of a second."],
  ["A puzzle that is always solvable", "Every lantern is built by scrambling a finished design with legal moves, then a breadth-first search finds the shortest fix. That number is the target you see, so three stars always means you matched the best answer."],
  ["Friends without accounts", "A room is a 4-letter code over Supabase Realtime on the free plan. Moves are checked on both phones before they're applied, so the two boards can't drift apart."],
  ["Game Night for a whole group", "One laptop or TV hosts with a 5-letter code and up to 30 phones join in 2 to 4 teams for Barrio Trivia and a lantern race. Team scores are averages, so a bigger team doesn't win by size. Only first names are used, the host can remove anyone, and nothing is kept after the night."],
  ["A fair shop", "Coins come only from finishing games, prices are printed on every item, and nothing changes the odds of winning. No real money, no loot boxes, no energy timers, no ads."],
] as const;

const sectionCls = "grid gap-6 border-t border-border py-14 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12";

export default function KantoLightsCase() {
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
            Walk the street
          </a>
        </div>
      </header>

      <figure className="grid gap-3">
        <Image
          src="/lab/kanto-lights/street.webp"
          alt="Pixel-art barrio street at night: a nipa house with a Sungka sign, a lantern workshop with four glowing star lanterns, a striped tiangge stall and a dark lot marked Opens soon, under string lights."
          width={1440}
          height={900}
          className="w-full max-w-4xl border border-border"
          priority
        />
        <figcaption className="font-mono text-xs text-ink-muted">The home screen at 8:56 PM, game time. Drawn at low resolution and scaled up pixel for pixel.</figcaption>
      </figure>

      <section aria-labelledby="brief" className={`${sectionCls} mt-16`}>
        <h2 id="brief" className="text-xl font-semibold">
          The brief I set
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            Make a gentle mini-game collection you can play alone, on one phone with someone next to you, or online with a friend far away.
            The games come from Filipino childhood: Sungka, Christmas lanterns, and later Tumbang Preso and a jeepney route puzzle.
          </p>
          <p>
            Design it like a studio would: the world is the interface, the bots feel like people, and the shop never sells an advantage.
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

      <section aria-labelledby="games" className={sectionCls}>
        <h2 id="games" className="text-xl font-semibold">
          The two open houses
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="grid gap-2">
            <Image src="/lab/kanto-lights/sungka.webp" alt="Sungka board on a phone, turned upright: two columns of seven houses with shell counts and a store at each end. The status line reads Lola is thinking." width={780} height={1328} className="w-full border border-border" />
            <figcaption className="font-mono text-xs text-ink-muted">Sungka against Lola, phone layout.</figcaption>
          </figure>
          <figure className="grid gap-2">
            <Image src="/lab/kanto-lights/parol.webp" alt="Lantern puzzle on a phone: a large red and gold star lantern with numbered points, a small order card to match, and Flip and Spin buttons." width={780} height={1328} className="w-full border border-border" />
            <figcaption className="font-mono text-xs text-ink-muted">Lantern 1 at the Parolan, one move in.</figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="measure" className={sectionCls}>
        <h2 id="measure" className="text-xl font-semibold">
          What I&apos;d measure next
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          <p>
            There are no player numbers yet. The first test is simple: how many rooms get a second player, how many games get finished, and whether a group that tries Game Night asks for another one.
            Coins, lanterns and settings stay in your own browser. Online rooms pass moves between two phones and store nothing.
          </p>
        </div>
      </section>

      <nav className="flex flex-wrap gap-6 border-t border-border pt-10" aria-label="Concept navigation">
        <a className="btn-primary" href={c.demo}>
          Play now
        </a>
        <Link className="text-link tap" href="/lab">
          All concepts
        </Link>
      </nav>
    </article>
  );
}
