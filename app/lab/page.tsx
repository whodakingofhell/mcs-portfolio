import type { Metadata } from "next";
import Link from "next/link";
import { concepts } from "@/content/concepts";
import { ConceptBadge } from "@/components/lab/ConceptBadge";
import { Tag } from "@/components/ui/Tag";

export const metadata: Metadata = {
  title: "Concepts",
  description: "Concept projects by Mark Chester Santos: made-up brands built end to end, each with a Figma file, a working demo and a write-up.",
  alternates: { canonical: "/lab" },
};

export default function LabPage() {
  return (
    <div className="container-page grid gap-10 pt-14 pb-20 md:pt-20">
      <header className="grid gap-4">
        <Link href="/#concepts" className="text-link tap w-fit text-sm">
          ← Home
        </Link>
        <h1 className="text-3xl font-semibold">Concepts</h1>
        <p className="prose-measure text-lg text-ink-muted">
          Each concept is a made-up brand with a real problem to solve. I design it in Figma, build it, and write up the decisions. None of
          them are client work, and every number in them is sample data.
        </p>
      </header>
      <ul className="grid gap-6">
        {concepts.map((c) => (
          <li key={c.slug} className="grid gap-3 border-t border-border pt-6 md:grid-cols-[6rem_minmax(0,1fr)_auto] md:gap-8">
            <p className="font-mono text-sm text-ink-muted">{c.number}</p>
            <div className="grid gap-2">
              <h2 className="text-xl font-semibold">{c.status === "live" ? <Link href={`/lab/${c.slug}`}>{c.title}</Link> : c.title}</h2>
              <p className="prose-measure text-ink-muted">{c.summary}</p>
              <div className="flex flex-wrap gap-2">
                {c.skills.map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </div>
            </div>
            <div className="grid content-start gap-2">
              {c.status === "live" ? <ConceptBadge /> : <span className="font-mono text-xs text-ink-muted">In progress</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
