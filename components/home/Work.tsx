import Link from "next/link";
import { work } from "@/content/home";
import { shots } from "@/content/opening";
import { getProject } from "@/content/projects";
import { SectionHead } from "./Rise";
import { WorkMedia } from "./WorkMedia";

// A project with its own rendered shot above has just been shown full screen, so it gets no second card.
const filmed = new Set<string>(shots.flatMap((s) => s.project ?? []));
const cards = work.order.filter((slug) => !filmed.has(slug));

/** Stacked case cards. Each one pins, and the next slides over it. */
export function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="sec on-light" data-tone="white">
      <SectionHead id="work-title" name={work.name} headline={work.headline} right />
      <ol className="stack">
        {cards.map((slug) => {
          const p = getProject(slug)!;
          return (
            <li key={slug} className="case">
              <article className="case-in" aria-labelledby={`case-${slug}`}>
                <div className="case-media"><WorkMedia slug={slug} /></div>
                <div className="case-copy">
                  <p className="case-kind">{work.kinds[slug]}</p>
                  <h3 id={`case-${slug}`} className="display-2">{work.titles[slug]}</h3>
                  <div className="case-text">
                    <p>{p.bottleneck}</p>
                    <p>{p.outcome}</p>
                  </div>
                  <div className="case-foot">
                    <Link href={`/work/${slug}`} className="text-link tap" aria-label={`See the case: ${work.titles[slug]}`}>See the case</Link>
                    <span>{p.stack.slice(0, 4).join(", ")}</span>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      <ul className="also">
        <li><Link href="/design"><strong>Screens and brand work</strong><span>Shops, tools and logos I designed</span></Link></li>
        <li><Link href="/lab"><strong>The Lab</strong><span>Games you can play and concept sites</span></Link></li>
        <li><Link href="/notes"><strong>Field notes</strong><span>What broke, why, and what I changed</span></Link></li>
      </ul>
    </section>
  );
}
