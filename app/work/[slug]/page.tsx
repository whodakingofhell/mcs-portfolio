import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, isDraft, projects } from "@/content/projects";
import { draftProjects } from "@/content/drafts";
import { ArchitectureFlow } from "@/components/work/ArchitectureFlow";
import { MediaSlot } from "@/components/work/MediaSlot";
import { TimeSavedCalc } from "@/components/work/TimeSavedCalc";
import { clip } from "@/lib/text";
import { Tag } from "@/components/ui/Tag";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [...projects, ...draftProjects].map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return {
    title: project.title,
    description: clip(project.teardown.summary),
    alternates: { canonical: `/work/${project.slug}` },
    // Unlisted drafts can be opened by link but stay out of search.
    ...(isDraft(project.slug) ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function TeardownPage({ params }: Params) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const t = project.teardown;
  const index = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(index + 1) % projects.length];
  const draft = isDraft(project.slug);

  const sectionCls = "grid gap-6 border-t border-border py-14 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-12";

  return (
    <article className="container-page pb-20">
      <header className="grid gap-6 pt-14 pb-12 md:pt-20">
        <Link href="/#work" className="text-link tap w-fit text-sm">
          ← All projects
        </Link>
        {draft && (
          <p className="w-fit rounded-sm border border-border px-2 py-1 font-mono text-xs text-ink-muted">
            Unlisted draft. Not linked from the site yet.
          </p>
        )}
        <h1 className="max-w-[24ch] text-3xl font-semibold">{project.title}</h1>
        <p className="prose-measure text-lg text-ink-muted">{t.summary}</p>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Role</dt>
            <dd className="text-sm">{t.role}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Year</dt>
            <dd className="text-sm">{t.year}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="font-mono text-xs text-ink-muted">Stack</dt>
            <dd className="flex flex-wrap gap-2">
              {project.stack.map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </dd>
          </div>
        </dl>
      </header>

      <MediaSlot title={project.title} stack={project.stack} media={project.media} watch={project.media ? `/watch/${project.slug}-render` : undefined} />

      <section aria-labelledby="bottleneck" className={`${sectionCls} mt-16`}>
        <h2 id="bottleneck" className="text-xl font-semibold">
          The bottleneck
        </h2>
        <div className="prose-measure grid gap-4 text-ink-muted">
          {t.bottleneck.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>
      </section>

      <section aria-labelledby="architecture" className={sectionCls}>
        <h2 id="architecture" className="text-xl font-semibold">
          System architecture
        </h2>
        <ArchitectureFlow steps={t.flow} label={`${project.title} system flow`} />
      </section>

      <section aria-labelledby="execution" className={sectionCls}>
        <h2 id="execution" className="text-xl font-semibold">
          Execution details
        </h2>
        <ul className="grid gap-6 md:grid-cols-2">
          {t.execution.map((e) => (
            <li key={e.title} className="grid gap-1.5">
              <p className="font-semibold">{e.title}</p>
              <p className="text-ink-muted">{e.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      {project.estimator && (
        <section aria-labelledby="time-saved" className={sectionCls}>
          <h2 id="time-saved" className="text-xl font-semibold">
            What this saves your team
          </h2>
          <TimeSavedCalc preset={project.estimator} />
        </section>
      )}

      <section aria-labelledby="outcome" className={sectionCls}>
        <h2 id="outcome" className="text-xl font-semibold">
          Outcome and status
        </h2>
        <dl className="border-t border-border">
          {t.outcomes.map((o) => (
            <div key={o.label} className="grid gap-1 border-b border-border py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
              <dt className="text-ink-muted">{o.label}</dt>
              <dd className="font-mono text-sm">{o.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Next project" className="border-t border-border pt-10">
        <Link href={`/work/${next.slug}`} className="work-row group !px-0">
          <span className="font-mono text-xs text-ink-muted">Next</span>
          <span className="text-xl font-semibold">{next.title}</span>
          <span className="work-row-arrow font-mono text-sm text-ink-muted" aria-hidden="true">
            →
          </span>
        </Link>
      </nav>
    </article>
  );
}
