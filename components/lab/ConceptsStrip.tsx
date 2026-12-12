import Link from "next/link";
import { concepts } from "@/content/concepts";
import { ConceptBadge } from "./ConceptBadge";
import { ConceptReel } from "./ConceptReel";

/** Home-page strip under Work: concept pieces, kept apart from real projects. */
export function ConceptsStrip() {
  // Pieces with a screen recording lead, full width, so the strip opens on something moving.
  const live = concepts.filter((c) => c.status === "live").sort((a, b) => Number(!!b.reel) - Number(!!a.reel));
  const next = concepts.filter((c) => c.status === "next");
  return (
    <section id="concepts" aria-labelledby="concepts-title" className="section">
      <div className="container-page grid gap-8">
        <div className="grid gap-3">
          <h2 id="concepts-title" className="display-h2">
            Concepts
          </h2>
          <p className="prose-measure text-ink-muted">
            Made-up brands, built end to end to show a skill: a Figma file, a working demo and a write-up. None of them are clients.
          </p>
        </div>
        <ul className="grid gap-4 md:grid-cols-2">
          {live.map((c) => (
            <li key={c.slug} className={`grid content-start gap-3 border border-border p-6 ${c.reel ? `md:col-span-2 md:gap-x-8 ${c.reel.height > c.reel.width ? "md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]" : "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"}` : ""}`}>
              {c.reel && (
                <div className="md:row-span-6">
                  <ConceptReel {...c.reel} />
                </div>
              )}
              <ConceptBadge />
              <p className="font-mono text-xs text-ink-muted">
                {c.number} · {c.kind}
              </p>
              <h3 className="text-xl font-semibold">{c.title}</h3>
              <p className="text-ink-muted">{c.summary}</p>
              <div className="flex flex-wrap gap-4">
                <Link className="text-link tap" href={`/lab/${c.slug}`}>
                  Read the write-up
                </Link>
                {c.demo &&
                  (c.demo.endsWith(".html") ? (
                    <a className="text-link tap" href={c.demo}>
                      Play the demo
                    </a>
                  ) : (
                    <Link className="text-link tap" href={c.demo}>
                      Open the demo
                    </Link>
                  ))}
              </div>
            </li>
          ))}
          <li className="grid content-start gap-3 border border-dashed border-border p-6">
            <p className="font-mono text-xs text-ink-muted">Coming next</p>
            <ul className="grid gap-2">
              {next.map((c) => (
                <li key={c.slug} className="text-ink-muted">
                  <span className="font-mono text-xs">{c.number}</span> {c.title}
                </li>
              ))}
            </ul>
            <Link className="text-link tap w-fit" href="/lab">
              All concepts
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
