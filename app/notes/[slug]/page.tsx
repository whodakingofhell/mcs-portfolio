import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNote, notes } from "@/content/notes";
import { getProject } from "@/content/projects";
import { shareImage, shareSize } from "@/lib/share";
import { site } from "@/content/site";
import { NoteFigure } from "@/components/notes/NoteFigure";
import { NextLink, PageHead } from "@/components/page/Page";
import { crumbs, JsonLd, pageMeta, personId } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => notes.map((n) => ({ slug: n.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const n = getNote((await params).slug);
  if (!n) return {};
  const path = `/notes/${n.slug}`;
  return pageMeta(path, n.title, n.summary, {
    openGraph: { type: "article", title: n.title, description: n.summary, publishedTime: n.date, url: path, siteName: site.name, images: [{ url: shareImage(path), ...shareSize, alt: n.title }] },
  });
}

const fmt = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d));

export default async function NotePage({ params }: Params) {
  const note = getNote((await params).slug);
  if (!note) notFound();
  const project = getProject(note.project);
  const next = notes[(notes.indexOf(note) + 1) % notes.length];
  const path = `/notes/${note.slug}`;
  return (
    <article className="container-page page">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article", headline: note.title, description: note.summary, datePublished: note.date, mainEntityOfPage: `${site.url}${path}`,
            image: `${site.url}${shareImage(`/notes/${note.slug}`)}`, author: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
          },
          crumbs(["Home", "/"], ["Field notes", "/notes"], [note.title, path]),
        ],
      }} />
      <PageHead back={{ href: "/notes", label: "All field notes" }} title={note.title} lede={note.summary}
        facts={[["Date", fmt(note.date)], ["Length", `${note.minutes} minutes`], ...(project ? [["Project", project.title] as [string, string]] : [])]} />
      <div className="note-figure"><NoteFigure slug={note.slug} /></div>
      <div className="my-16 grid gap-12 md:my-28 md:ml-[33.333%]">
        {note.body.map((b, i) => (
          <section key={i} className="prose-measure grid gap-4 text-lg">
            {b.heading && <h2 className="text-2xl">{b.heading}</h2>}
            {b.paras.map((p) => <p key={p.slice(0, 32)}>{p}</p>)}
          </section>
        ))}
        {project && <p>From the project: <Link href={`/work/${project.slug}`} className="text-link">{project.title}</Link></p>}
      </div>
      <NextLink href={`/notes/${next.slug}`} title={next.title} />
    </article>
  );
}
