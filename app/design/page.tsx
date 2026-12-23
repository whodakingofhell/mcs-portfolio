import Image from "next/image";
import Link from "next/link";
import { designGroups } from "@/content/gallery";
import { ConceptReel } from "@/components/lab/ConceptReel";
import { PageHead } from "@/components/page/Page";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/design", "Design work: real screens", "Real screens designed and built by Mark Chester Santos: shops, tools, games and logos. Every one is a capture of something that runs.");

export default function DesignPage() {
  return (
    <div className="container-page page">
      <PageHead back={{ href: "/", label: "Home" }} sky="rings" title="Screens that run" lede="These are captures of things I designed and then built. I start with what someone needs to see first, second and third, and colour comes last." />
      <div className="mt-16 md:mt-28">
        {designGroups.map((g) => (
          <section key={g.title} className="design-group" aria-labelledby={g.title.replace(/\W+/g, "-")}>
            <span className="rule" aria-hidden="true" />
            <header>
              <h2 id={g.title.replace(/\W+/g, "-")} className="display-2">{g.title}</h2>
              <p className="page-lede">{g.line} {g.href && <Link href={g.href} className="text-link">Read how it was made</Link>}</p>
            </header>
            <div className="design-wall">
              {g.screens.map((s) => (
                <div key={s.name} style={{ "--ar": s.width / s.height } as React.CSSProperties}>
                  {s.clip ? (
                    <ConceptReel src={`/design/ui/${s.name}`} poster={`/design/ui/${s.name}.webp`} label={s.alt} caption="Screen recording" width={s.width} height={s.height} />
                  ) : (
                    <Image quality={90} src={`/design/ui/${s.name}.webp`} alt={s.alt} width={s.width} height={s.height} className="shot" sizes={`(min-width: 48rem) ${s.width > s.height ? 70 : 30}vw, 100vw`} />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
