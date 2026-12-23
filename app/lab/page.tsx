import Image from "next/image";
import Link from "next/link";
import { concepts, doorbell } from "@/content/concepts";
import { ConceptReel } from "@/components/lab/ConceptReel";
import { PageHead } from "@/components/page/Page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/lab", "The Lab: games and concept sites", "Playable games and concept sites by Mark Chester Santos. Made-up brands built end to end, each with a working demo and a write-up.");

/** Games first: they are the part people can play. */
const pieces = [...concepts].sort((a, b) => Number(b.demo.endsWith(".html")) - Number(a.demo.endsWith(".html")));

export default function LabPage() {
  return (
    <div className="container-page page">
      <PageHead back={{ href: "/", label: "Home" }} sky="star" title="The Lab" lede="Two games you can play in the browser, two concept sites, and a product film. None of it is client work, and every number inside is sample data." />
      <ul className="lab-list">
        {pieces.map((c) => {
          const game = c.demo.endsWith(".html");
          return (
            <li key={c.slug}>
              <span className="rule" aria-hidden="true" />
              {c.reel ? <ConceptReel {...c.reel} /> : (
                <Link href={`/lab/${c.slug}`} className="lab-shot" tabIndex={-1} aria-hidden="true">
                  <Image quality={90} src={c.cover} alt="" width={1440} height={900} className="shot" sizes="(min-width: 60rem) 58vw, 100vw" />
                </Link>
              )}
              <div>
                <p className="text-ink-muted">{c.kind}. {game ? "Original game." : "Concept brand."}</p>
                <h2 className="display-2"><Link href={`/lab/${c.slug}`}>{c.title.split(":")[0]}</Link></h2>
                <p>{c.summary}</p>
                <p className="flex flex-wrap gap-x-6">
                  {game ? <a href={c.demo} className="text-link tap">Play it</a> : <Link href={c.demo} className="text-link tap">Open the demo</Link>}
                  <Link href={`/lab/${c.slug}`} className="text-link tap">Read the write-up<span className="sr-only"> for {c.title.split(":")[0]}</span></Link>
                </p>
              </div>
            </li>
          );
        })}
        <li>
          <span className="rule" aria-hidden="true" />
          <ConceptReel {...doorbell.film} loop={false} />
          <div>
            <p className="text-ink-muted">{doorbell.kind}</p>
            <h2 className="display-2">{doorbell.title}</h2>
            <p>{doorbell.text}</p>
          </div>
        </li>
      </ul>
    </div>
  );
}
