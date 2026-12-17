import Link from "next/link";
import { GalleryGrid } from "./GalleryGrid";

export function DesignSection() {
  return (
    <section id="design" aria-labelledby="design-title" className="section">
      <div className="container-page grid gap-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-3">
            <h2 id="design-title" className="reveal-up display-h2">
              Interface and brand design
            </h2>
            <p className="prose-measure text-ink-muted">
              Redesigns, design systems, and graphics. Same rule every time: type and spacing do the work before colour
              does.
            </p>
          </div>
          <Link href="/design" className="text-link tap text-sm font-medium">
            See all design work
          </Link>
        </div>
        <div className="gx-home grid gap-3">
          <GalleryGrid part="home" />
          <p className="font-mono text-xs text-ink-muted sm:hidden" aria-hidden="true">
            Swipe for more
          </p>
        </div>
      </div>
    </section>
  );
}
