import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNote, notes } from "@/content/notes";
import { getProject } from "@/content/projects";
import { site } from "@/content/site";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return notes.map((n) => ({ slug: n.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const note = getNote((await params).slug);
  if (!note) return {};
  return {
    title: note.title,
    description: note.summary,
    alternates: { canonical: `/notes/${note.slug}` },
    openGraph: { type: "article", title: note.title, description: note.summary, publishedTime: note.date },
  };
}

const fmt = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));

export default async function NotePage({ params }: Params) {
  const note = getNote((await params).slug);
  if (!note) notFound();
  const project = getProject(note.project);
  const index = notes.findIndex((n) => n.slug === note.slug);
  const next = notes[(index + 1) % notes.length];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: note.title,
    description: note.summary,
    datePublished: note.date,
    author: { "@type": "Person", name: site.name, url: site.url },
    mainEntityOfPage: `${site.url}/notes/${note.slug}`,
  };

  return (
    <article className="container-page pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="grid gap-5 pt-14 pb-10 md:pt-20">
        <Link href="/notes" className="text-link tap w-fit text-sm">
          ← All field notes
        </Link>
        <h1 className="max-w-[24ch] text-3xl font-semibold md:text-4xl">{note.title}</h1>
        <p className="prose-measure text-lg text-ink-muted">{note.summary}</p>
        <p className="font-mono text-xs text-ink-muted">
          <time dateTime={note.date}>{fmt(note.date)}</time>, {note.minutes} min read
        </p>
      </header>

      <div className="grid gap-10 border-t border-border pt-10">
        {note.body.map((b, i) => (
          <section key={i} className="prose-measure grid gap-4">
            {b.heading && <h2 className="text-xl font-semibold">{b.heading}</h2>}
            {b.paras.map((p) => (
              <p key={p.slice(0, 32)} className="text-ink-muted leading-relaxed">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      {project && (
        <aside className="mt-14 grid gap-2 border-t border-border pt-8">
          <p className="font-mono text-xs text-ink-muted">From the project</p>
          <Link href={`/work/${project.slug}`} className="text-link tap w-fit text-lg font-semibold">
            {project.title}
          </Link>
          <p className="prose-measure text-ink-muted">{project.outcome}</p>
        </aside>
      )}

      {next.slug !== note.slug && (
        <nav aria-label="Next note" className="mt-10 border-t border-border pt-10">
          <Link href={`/notes/${next.slug}`} className="work-row group !px-0">
            <span className="font-mono text-xs text-ink-muted">Next</span>
            <span className="text-xl font-semibold">{next.title}</span>
            <span className="work-row-arrow font-mono text-sm text-ink-muted" aria-hidden="true">
              →
            </span>
          </Link>
        </nav>
      )}
    </article>
  );
}
