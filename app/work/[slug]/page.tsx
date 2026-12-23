import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { work } from "@/content/home";
import { notes } from "@/content/notes";
import { getProject, isDraft, projects } from "@/content/projects";
import { draftProjects } from "@/content/drafts";
import { designGroups } from "@/content/gallery";
import { screensOf } from "@/content/cases";
import { planets } from "@/content/orrery";
import { dares } from "@/content/proof";
import { WorkMedia } from "@/components/home/WorkMedia";
import { ArchitectureFlow } from "@/components/work/ArchitectureFlow";
import { OrbitFlow } from "@/components/work/OrbitFlow";
import { CaseOpening, NextPlanet } from "@/components/work/CaseOpening";
import { Proof } from "@/components/proof/Proof";
import { TimeSavedCalc } from "@/components/work/TimeSavedCalc";
import { Facts, Items, NextLink, PageHead, Row } from "@/components/page/Page";
import { JsonLd, pageMeta, workLd } from "@/lib/seo";
import { clip } from "@/lib/text";
import "@/components/home/home.css";
import "@/components/work/case.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => [...projects, ...draftProjects].map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  // Unlisted drafts can be opened by link but stay out of search.
  return pageMeta(`/work/${p.slug}`, p.title, clip(p.teardown.summary), isDraft(p.slug) ? { robots: { index: false, follow: false } } : {});
}

/** Points shown before the reader asks for the rest. */
const FIRST = 4;

/** Home order first, then anything not on the home page. */
const order: string[] = [...work.order, ...projects.map((p) => p.slug).filter((s) => !(work.order as readonly string[]).includes(s))];

export default async function CasePage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const t = project.teardown;
  // Planets lead on to planets. The design collection has none, so it leads back to the first one.
  const loop = planets.some((p) => p.project === slug) ? order.filter((s) => planets.some((p) => p.project === s)) : order;
  const next = getProject(loop[(loop.indexOf(slug) + 1) % loop.length])!;
  const note = notes.find((n) => n.project === slug);
  const screens = screensOf[slug]?.map((name) => designGroups.flatMap((g) => g.screens).find((s) => s.name === name)!);

  const points = t.execution.map((e) => [e.title, e.detail] as const);
  const planet = planets.find((p) => p.project === slug), ahead = planets.find((p) => p.project === next.slug);
  const facts: [string, string][] = [["Role", t.role], ["Year", t.year], ["Built with", project.stack.join(", ")]];

  return (
    <article className="cs">
      <JsonLd data={workLd(`/work/${slug}`, project.title, clip(t.summary), project.stack)} />
      {planet ? <CaseOpening planet={planet} /> : null}
      <div className={`container-page ${planet ? "cs-body" : "page"}`}>
      {planet ? (
        <div className="page-head-foot">
          <p className="page-lede">{t.summary}</p>
          <Facts facts={facts} />
        </div>
      ) : (
        <PageHead back={{ href: "/#work", label: "All work" }} sky="nebula" title={project.title} lede={t.summary} badge={isDraft(slug) ? "Unlisted draft. Not linked from the site yet." : undefined} facts={facts} />
      )}

      {screens ? (
        <div className="design-wall cs-shots">
          {screens.map((s, k) => (
            <div key={s.name} style={{ "--ar": s.width / s.height } as React.CSSProperties}>
              <Image quality={90} src={`/design/ui/${s.name}.webp`} alt={s.alt} width={s.width} height={s.height} className="shot" priority={!planet && k === 0} sizes={`(min-width: 48rem) ${s.width > s.height ? 70 : 30}vw, 100vw`} />
            </div>
          ))}
        </div>
      ) : planet?.film ? (
        <div className="cs-visual"><WorkMedia slug={slug} /></div>
      ) : null}

      <Row id="bottleneck" title="What was slow">
        <div className="page-lede grid gap-[0.8em] !max-w-[52ch]">{t.bottleneck.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}</div>
      </Row>
      {planet && dares[slug] ? <Proof dare={dares[slug]} tint={planet.tint} /> : null}
      {planet ? (
        <section aria-labelledby="architecture" className="cs-how">
          <h2 id="architecture" className="display-2">How it works</h2>
          <OrbitFlow steps={t.flow} planet={planet} label={`${project.title}, step by step`} />
        </section>
      ) : (
        <Row id="architecture" title="How it works">
          <ArchitectureFlow steps={t.flow} label={`${project.title}, step by step`} />
        </Row>
      )}
      <Row id="execution" title="What I'd point out">
        <Items items={points.slice(0, FIRST)} />
        {points.length > FIRST && (
          <details className="more">
            <summary><span className="btn-line">{points.length - FIRST} more</span></summary>
            <Items items={points.slice(FIRST)} />
          </details>
        )}
      </Row>
      {project.estimator && (
        <Row id="time-saved" title="What this could save a team">
          <TimeSavedCalc preset={project.estimator} />
        </Row>
      )}
      <Row id="outcome" title="Where it stands">
        <dl className="stats">
          {t.outcomes.map((o) => {
            const [, n, rest] = o.value.match(/^(\d+)[,:]?\s+(.+)$/) ?? (/^\d+$/.test(o.value) ? ["", o.value, ""] : ["", "", o.value]);
            return <div key={o.label}><dt>{o.label}</dt><dd>{n && <b>{n}</b>}{rest && <> <span>{rest}</span></>}</dd></div>;
          })}
        </dl>
        {note && <p className="mt-6">I wrote more about this in <Link href={`/notes/${note.slug}`} className="text-link">{note.title.replace(/\.$/, "")}</Link>.</p>}
        {slug === "ui-ux-brand-graphics" && <p className="mt-6"><Link href="/design" className="text-link">See all the screens</Link></p>}
      </Row>
      {ahead ? null : <NextLink href={`/work/${next.slug}`} title={work.titles[next.slug] ?? next.title} />}
      </div>
      {ahead ? <NextPlanet planet={ahead} /> : null}
    </article>
  );
}
