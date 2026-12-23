import Link from "next/link";
import { Rise } from "@/components/home/Rise";
import { Sky } from "@/components/sky/Sky";
import type { SkyKind } from "@/components/sky/shaders";

/** Top of every inner page: a way back, a big title, a lede, and optional facts. With `sky`, a living scene fills the first screen behind it. */
export function PageHead({ back, title, lede, facts, children, badge, sky, stage }: {
  back: { href: string; label: string };
  title: string;
  lede: string;
  facts?: [string, string][];
  badge?: string;
  sky?: SkyKind;
  /** The work itself, moving, beside the words. */
  stage?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <>
    {sky && <Sky kind={sky} />}
    <header className={stage ? "page-head staged" : "page-head"}>
      <div>
        <Link href={back.href} className="text-link tap page-back">{back.label}</Link>
        <Rise as="h1" className={`page-title${title.length > 34 ? " long" : ""}`}>{title}</Rise>
      </div>
      <div className="page-head-foot">
        <div className="grid content-start gap-7">
          {badge && <span className="badge">{badge}</span>}
          <p className="page-lede">{lede}</p>
          {children && <div className="flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>}
        </div>
        {facts && <Facts facts={facts} />}
      </div>
      {stage && <div className="page-stage">{stage}</div>}
    </header>
    </>
  );
}

export function Facts({ facts }: { facts: [string, string][] }) {
  return <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

/** One chapter of a page: a line, a heading that stays put while its content scrolls, then the content. */
export function Row({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="row">
      <span className="rule row-rule" aria-hidden="true" />
      <h2 id={id}>{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Items({ items }: { items: readonly (readonly [string, string])[] }) {
  return <ul className="big-list">{items.map(([h, p]) => <li key={h}><h3>{h}</h3><p>{p}</p></li>)}</ul>;
}

export function NextLink({ href, title, picture }: { href: string; title: string; picture?: { src: string; width: number; height: number } }) {
  return (
    <nav aria-label="Next">
      <Link href={href} className={picture ? "next-link next-lit" : "next-link"}>
        <span>Next</span><strong className="display-2">{title}</strong>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture && [0, 1].map((k) => <img key={k} src={picture.src} width={picture.width} height={picture.height} alt="" loading="lazy" decoding="async" />)}
      </Link>
    </nav>
  );
}

/** Text with [label](href) links. Content comes from this repo, never from visitors. */
export function Inline({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return m ? <Link key={i} href={m[2]} className="text-link">{m[1]}</Link> : part;
  });
}
