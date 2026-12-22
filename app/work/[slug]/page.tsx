import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { work } from "@/content/home";
import { notes } from "@/content/notes";
import { getProject, isDraft, projects } from "@/content/projects";
import { draftProjects } from "@/content/drafts";
import { designGroups } from "@/content/gallery";
import { WorkMedia } from "@/components/home/WorkMedia";
import { ArchitectureFlow } from "@/components/work/ArchitectureFlow";
import { TimeSavedCalc } from "@/components/work/TimeSavedCalc";
import { Items, NextLink, PageHead, Row } from "@/components/page/Page";
import { JsonLd, pageMeta, workLd } from "@/lib/seo";
import { clip } from "@/lib/text";
import "@/components/home/home.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => [...projects, ...draftProjects].map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  // Unlisted drafts can be opened by link but stay out of search.
  return pageMeta(`/work/${p.slug}`, p.title, clip(p.teardown.summary), isDraft(p.slug) ? { robots: { index: false, follow: false } } : {});
}

/** Home order first, then anything not on the home page. */
const order: string[] = [...work.order, ...projects.map((p) => p.slug).filter((s) => !(work.order as readonly string[]).includes(s))];

export default async function CasePage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const t = project.teardown;
  const next = getProject(order[(order.indexOf(slug) + 1) % order.length])!;
  const note = notes.find((n) => n.project === slug);
  const wall = slug === "ui-ux-brand-graphics" ? designGroups[0].screens.slice(0, 2) : null;

  return (
    <article className="container-page page">
      <JsonLd data={workLd(`/work/${slug}`, project.title, clip(t.summary), project.stack)} />
      <PageHead back={{ href: "/#work", label: "All work" }} title={project.title} lede={t.summary} badge={isDraft(slug) ? "Unlisted draft. Not linked from the site yet." : undefined}
        facts={[["Role", t.role], ["Year", t.year], ["Built with", project.stack.join(", ")]]} />

      {(work.order as readonly string[]).includes(slug) ? (
        <div className="case-visual"><WorkMedia slug={slug} /></div>
      ) : wall ? (
        <div className="design-wall my-14 md:my-24">
          {wall.map((s) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={s.name} src={`/design/ui/${s.name}.webp`} srcSet={`/design/ui/${s.name}-sm.webp 960w, /design/ui/${s.name}.webp 1920w`} sizes="50vw" width={s.width} height={s.height} alt={s.alt} className="shot" />
          ))}
        </div>
      ) : null}

      <Row id="bottleneck" title="What was slow">
        <div className="page-lede grid gap-[0.8em] !max-w-[52ch]">{t.bottleneck.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}</div>
      </Row>
      <Row id="architecture" title="How it works">
        <ArchitectureFlow steps={t.flow} label={`${project.title}, step by step`} />
      </Row>
      <Row id="execution" title="What I'd point out">
        <Items items={t.execution.map((e) => [e.title, e.detail] as const)} />
      </Row>
      {project.estimator && (
        <Row id="time-saved" title="What this could save a team">
          <TimeSavedCalc preset={project.estimator} />
        </Row>
      )}
      <Row id="outcome" title="Where it stands">
        <dl className="big-list">
          {t.outcomes.map((o) => (
            <div key={o.label} className="grid gap-1 border-t border-border py-5 first:border-0 first:pt-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8">
              <dt className="text-ink-muted">{o.label}</dt>
              <dd className="text-xl font-medium" style={{ fontStretch: "88%", letterSpacing: "-0.02em" }}>{o.value}</dd>
            </div>
          ))}
        </dl>
        {note && <p className="mt-6">I wrote more about this in <Link href={`/notes/${note.slug}`} className="text-link">{note.title.replace(/\.$/, "")}</Link>.</p>}
        {slug === "ui-ux-brand-graphics" && <p className="mt-6"><Link href="/design" className="text-link">See all the screens</Link></p>}
      </Row>
      <NextLink href={`/work/${next.slug}`} title={work.titles[next.slug] ?? next.title} />
    </article>
  );
}
