import type { Metadata } from "next";
import Link from "next/link";
import { notes } from "@/content/notes";

export const metadata: Metadata = {
  title: "Field notes",
  description: "Short write-ups from building automations, apps and interfaces: what broke, why, and what I changed.",
  alternates: { canonical: "/notes" },
};

const fmt = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d));

export default function NotesPage() {
  return (
    <div className="container-page grid gap-10 pt-14 pb-20 md:pt-20">
      <div className="grid gap-4">
        <Link href="/" className="text-link tap w-fit text-sm">
          ← Back to home
        </Link>
        <h1 className="text-3xl font-semibold">Field notes</h1>
        <p className="prose-measure text-lg text-ink-muted">
          Short write-ups from the projects on this site. What broke, why it hid, and what I changed. Each one takes a
          few minutes.
        </p>
      </div>
      <ol className="border-t border-border">
        {notes.map((n) => (
          <li key={n.slug} className="border-b border-border">
            <Link href={`/notes/${n.slug}`} className="work-row group">
              <span className="font-mono text-xs text-ink-muted">{n.minutes} min</span>
              <span className="grid gap-2">
                <span className="text-xl font-semibold text-ink">{n.title}</span>
                <span className="prose-measure text-ink-muted">{n.summary}</span>
                <span className="font-mono text-xs text-ink-muted">{fmt(n.date)}</span>
              </span>
              <span className="work-row-arrow font-mono text-sm text-ink-muted" aria-hidden="true">
                Read →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
