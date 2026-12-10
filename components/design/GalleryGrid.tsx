import { gallery, RENDERED } from "@/content/gallery";
import { HOME_GALLERY } from "@/content/media";
export { HOME_GALLERY };
import Link from "next/link";
import { StageRender } from "@/components/work/StageRender";

/** Hairline grid of looping design pieces. Each loop pauses off screen and holds still under reduced motion. */
export const readyGallery = () => gallery.filter((g) => !g.render || RENDERED.has(g.render));

/** `part="home"` shows the first few pieces; `part="rest"` shows the others, so no piece appears twice. */
export function GalleryGrid({ part }: { part: "home" | "rest" }) {
  const ready = readyGallery();
  const items = part === "home" ? ready.slice(0, HOME_GALLERY) : ready.slice(HOME_GALLERY);
  return (
    <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug} id={item.slug} className="grid scroll-mt-24 content-start gap-3 bg-bg p-4">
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
          <Link href={`/watch/design-${item.slug}`} className="text-link tap w-fit text-sm">Open on its own page</Link>
        </li>
      ))}
    </ul>
  );
}
