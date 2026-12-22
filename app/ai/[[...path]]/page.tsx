import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AsciiStar } from "@/components/layout/AsciiStar";
import { getPage, mdUrl, pages } from "@/lib/markdown";
import { site } from "@/content/site";

type Params = { params: Promise<{ path?: string[] }> };
export const dynamicParams = false;
export const generateStaticParams = () => pages.map((p) => ({ path: p.path.split("/").filter(Boolean) }));

const find = async (params: Params["params"]) => getPage(`/${((await params).path ?? []).join("/")}`);
const aiPath = (p: string) => (p === "/" ? "/ai" : `/ai${p}`);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await find(params);
  // The human page is the one to index. This view repeats its words.
  return p ? { title: `${p.title} (plain text)`, description: p.description, alternates: { canonical: p.path }, robots: { index: false, follow: true } } : {};
}

/** [label](href) links only. Pages that have a plain-text view stay inside it. */
function Text({ line }: { line: string }) {
  return line.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return part;
    return getPage(m[2]) ? <Link key={i} href={aiPath(m[2])}>{m[1]}</Link> : <a key={i} href={m[2]}>{m[1]}</a>;
  });
}

export default async function AiPage({ params }: Params) {
  const page = await find(params);
  if (!page) notFound();
  return (
    <div className="ai">
      <div className="ai-grid">
        <div className="ai-side">
          <AsciiStar />
          <p>This is what an AI assistant reads. Same words, no pictures.</p>
          <nav aria-label="Plain-text pages">
            <ul>
              {pages.map((p) => <li key={p.path}><Link href={aiPath(p.path)} aria-current={p.path === page.path ? "page" : undefined}>{p.path === "/" ? "index" : p.path.slice(1)}</Link></li>)}
            </ul>
          </nav>
          <ul>
            <li><a href={mdUrl(page.path)}>This page as Markdown</a></li>
            <li><a href="/llms.txt">llms.txt</a></li>
            <li><a href="/llms-full.txt">llms-full.txt</a></li>
          </ul>
        </div>
        <article className="md">
          {page.body.split("\n").map((l, i) => {
            const h = l.match(/^(#{1,3}) /);
            if (!h) return <span key={i}><Text line={l} />{"\n"}</span>;
            const H = `h${h[1].length}` as "h1" | "h2" | "h3";
            return <H key={i}><Text line={l} />{"\n"}</H>;
          })}
          {`\nSource: ${site.url}${page.path}`}
        </article>
      </div>
    </div>
  );
}
