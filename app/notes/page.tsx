import Link from "next/link";
import { notes } from "@/content/notes";
import { NoteFigure } from "@/components/notes/NoteFigure";
import { PageHead } from "@/components/page/Page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/notes", "Field notes", "Short write-ups from building automations, apps and interfaces: what broke, why, and what I changed.");

const fmt = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));

export default function NotesPage() {
  return (
    <div className="container-page page">
      <PageHead back={{ href: "/", label: "Home" }} sky="comet" title="Field notes" lede="What broke, why it hid, and what I changed. Each one takes a few minutes." />
      <ol className="note-list">
        {notes.map((n) => (
          <li key={n.slug}>
            <Link href={`/notes/${n.slug}`}>
              <h2 className="display-2">{n.title}</h2>
              <span className="grid content-start gap-2">
                <span>{n.summary}</span>
                <span className="text-sm text-ink-muted">{fmt(n.date)}, {n.minutes} minutes</span>
              </span>
              <NoteFigure slug={n.slug} bare />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
