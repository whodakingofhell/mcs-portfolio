import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SERVICES, getService } from "@/components/lab/shadeline/data";
import { Check } from "@/components/lab/shadeline/icons";

type Params = { params: Promise<{ service: string }> };

export function generateStaticParams() {
  return SERVICES.map((s) => ({ service: s.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = getService((await params).service);
  return s ? { title: s.title, description: s.lede, alternates: { canonical: `/lab/shadeline/site/${s.slug}` } } : {};
}

export default async function ServicePage({ params }: Params) {
  const s = getService((await params).service);
  if (!s) notFound();
  const others = SERVICES.filter((x) => x.slug !== s.slug);
  return (
    <div id="sl-main">
      <section className="sl-svc-hero sl-wrap">
        <Link className="sl-back" href="/lab/shadeline/site">
          ← Home
        </Link>
        <p className="sl-eyebrow">
          {s.number} · {s.title}
        </p>
        <h1 className="sl-h1 sl-h1--md">{s.hero}</h1>
        <p className="sl-lede">{s.lede}</p>
        <div className="sl-actions">
          <Link className="sl-btn sl-btn--primary" href="/lab/shadeline/site/quote">
            Get a quote
          </Link>
          <Link className="sl-btn sl-btn--ghost" href="/lab/shadeline/site#check">
            Check my AC first
          </Link>
        </div>
      </section>
      <section className="sl-svc sl-wrap">
        <div className="sl-card">
          <h2 className="sl-h3">What&apos;s included</h2>
          <ul className="sl-list">
            {s.included.map((i) => (
              <li key={i}>
                <Check /> {i}
              </li>
            ))}
          </ul>
        </div>
        <div className="sl-card sl-card--ink">
          <h2 className="sl-h3">Typical prices</h2>
          <table className="sl-table">
            <caption className="sl-sr">Sample price ranges for {s.title}</caption>
            <tbody>
              {s.prices.map((p) => (
                <tr key={p.item}>
                  <th scope="row">{p.item}</th>
                  <td>{p.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sl-fine">Sample data for a concept project.</p>
        </div>
      </section>
      <section className="sl-faq sl-wrap" aria-labelledby="sl-faq-title">
        <h2 id="sl-faq-title" className="sl-h2">
          Questions people ask
        </h2>
        {s.faq.map((q) => (
          <details key={q.q}>
            <summary>{q.q}</summary>
            <p>{q.a}</p>
          </details>
        ))}
        <p className="sl-muted">
          Also see:{" "}
          {others.map((o, i) => (
            <span key={o.slug}>
              <Link className="sl-link" href={`/lab/shadeline/site/${o.slug}`}>
                {o.title}
              </Link>
              {i < others.length - 1 ? " · " : ""}
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
