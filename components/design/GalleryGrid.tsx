import { gallery, RENDERED } from "@/content/gallery";
import { StageRender } from "@/components/work/StageRender";

/** Hairline grid of looping design pieces. Each loop pauses off screen and holds still under reduced motion. */
export function GalleryGrid({ limit }: { limit?: number }) {
  const ready = gallery.filter((g) => !g.render || RENDERED.has(g.render));
  const items = limit ? ready.slice(0, limit) : ready;
  return (
    <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug} className="grid content-start gap-3 bg-bg p-4">
          <div className="overflow-hidden rounded-sm">
            {item.render ? (
              <StageRender name={item.render} label={item.label} caption={item.caption} />
            ) : item.clip ? (
              <StageRender clip={item.clip} label={item.label} caption={item.caption} plain />
            ) : item.image ? (
              <figure className="grid gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/design/${item.image}-light.jpg`} alt={item.label} width={800} height={600} loading="lazy" className="only-light block aspect-[4/3] h-auto w-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/design/${item.image}-dark.jpg`} alt={item.label} width={800} height={600} loading="lazy" className="only-dark block aspect-[4/3] h-auto w-full object-cover" />
                <figcaption className="font-mono text-xs text-ink-muted">{item.caption}</figcaption>
              </figure>
            ) : null}
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-semibold text-ink">{item.title}</p>
            <p className="font-mono text-xs text-ink-muted">{item.tools.join(", ")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
