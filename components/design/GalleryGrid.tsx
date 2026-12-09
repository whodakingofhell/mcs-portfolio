import Image from "next/image";
import { gallery } from "@/content/gallery";

/** Hairline grid of design work. Items without an image render a finished typographic frame. */
export function GalleryGrid({ limit }: { limit?: number }) {
  const items = limit ? gallery.slice(0, limit) : gallery;
  return (
    <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug} className="group grid gap-3 bg-bg p-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface">
            {item.image ? (
              <Image
                src={item.image}
                alt={item.alt ?? item.title}
                fill
                sizes="(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div aria-hidden="true" className="grid h-full content-end p-5">
                <span className="text-2xl font-semibold text-ink-muted">{item.title}</span>
              </div>
            )}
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
