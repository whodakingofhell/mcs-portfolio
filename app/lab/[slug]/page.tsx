import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getConcept } from "@/content/concepts";
import { getLab, labs, type LabImage } from "@/content/labs";
import { ConceptReel } from "@/components/lab/ConceptReel";
import { Inline, Items, NextLink, PageHead, Row } from "@/components/page/Page";
import { JsonLd, pageMeta, workLd } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => labs.map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lab = getLab((await params).slug);
  return lab ? pageMeta(`/lab/${lab.slug}`, lab.metaTitle, lab.description) : {};
}

function Fig({ img, priority = false }: { img: LabImage; priority?: boolean }) {
  return (
    <figure className="grid content-start gap-2" style={{ flex: `${img.width / img.height} 1 0` }}>
      <Image quality={90} src={img.src} alt={img.alt} width={img.width} height={img.height} className="shot" priority={priority} sizes={priority ? "100vw" : "(min-width: 60rem) 66vw, 100vw"} />
      {img.caption && <figcaption className="text-sm text-ink-muted">{img.caption}</figcaption>}
    </figure>
  );
}

export default async function LabCase({ params }: Params) {
  const { slug } = await params;
  const lab = getLab(slug), c = getConcept(slug);
  if (!lab || !c) notFound();
  const opening = c.film ? { ...c.film, loop: false } : c.reel;
  const at = labs.indexOf(lab), next = getConcept(labs[(at + 1) % labs.length].slug)!;
  return (
    <article className="container-page page">
      <JsonLd data={workLd(`/lab/${slug}`, c.title, lab.description, c.skills)} />
      <PageHead back={{ href: "/lab", label: "All of the Lab" }} title={c.title} lede={c.summary} badge="Concept project, not a client"
        facts={[["Brand", c.brand], ["Kind", c.kind], ["Skills", c.skills.join(", ")], ["Year", "2026"]]} stage={opening && <ConceptReel {...opening} glow />}>
        {(c.demo.endsWith(".html") ? <a className="btn-primary" href={c.demo}>{lab.open}</a> : <Link className="btn-primary" href={c.demo}>{lab.open}</Link>)}
        {c.figma && <a className="text-link tap" href={c.figma} target="_blank" rel="noopener noreferrer">See the Figma file</a>}
      </PageHead>
      {(c.film && c.reel) || lab.hero ? (
        <div className="my-14 md:my-24">{c.film && c.reel ? <ConceptReel {...c.reel} /> : <Fig img={lab.hero!} />}</div>
      ) : null}
      {lab.blocks.map((b, i) => (
        <Row key={b.heading} id={`s${i}`} title={b.heading}>
          {"items" in b && <Items items={b.items} />}
          {"list" in b && <ul className="prose-measure grid list-disc gap-2 pl-5">{b.list.map((l) => <li key={l}>{l}</li>)}</ul>}
          {"paras" in b && b.paras.length > 0 && (
            <div className="prose-measure grid gap-4">{b.paras.map((p) => <p key={p.slice(0, 30)}><Inline text={p} /></p>)}</div>
          )}
          {"swatches" in b && (
            <ul className="mt-8 grid grid-cols-3 gap-4 sm:grid-cols-5">
              {b.swatches.map((s) => (
                <li key={s.hex} className="grid content-start gap-1 text-sm">
                  <span className="mb-1 block aspect-square border border-border" style={{ background: s.hex }} aria-hidden="true" />
                  <strong className="font-medium">{s.name}</strong>
                  <span>{s.hex}</span>
                  <span className="text-ink-muted">{s.note}</span>
                </li>
              ))}
            </ul>
          )}
          {"images" in b && <div className={`flex flex-col gap-5 sm:flex-row sm:items-start${b.paras.length ? " mt-8" : ""}${b.images.length === 1 && b.images[0].height > b.images[0].width ? " max-w-xs" : ""}`}>{b.images.map((img) => <Fig key={img.src} img={img} />)}</div>}
        </Row>
      ))}
      <NextLink href={`/lab/${next.slug}`} title={next.title.split(":")[0]} picture={next.film ?? next.reel ? { ...(next.film ?? next.reel)!, src: `${(next.film ?? next.reel)!.src}-poster.webp` } : undefined} />
    </article>
  );
}
