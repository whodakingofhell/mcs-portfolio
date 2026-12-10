import type { Metadata } from "next";
import Link from "next/link";
import { GalleryGrid, HOME_GALLERY, readyGallery } from "@/components/design/GalleryGrid";

export const metadata: Metadata = {
  title: "Design work",
  description: "Interface redesigns, design systems, and brand graphics by Mark Chester Santos.",
  alternates: { canonical: "/design" },
};

export default function DesignPage() {
  return (
    <div className="container-page grid gap-10 pt-14 pb-20 md:pt-20">
      <div className="grid gap-4">
        <Link href="/#design" className="text-link tap w-fit text-sm">
          ← Back to home
        </Link>
        <h1 className="text-3xl font-semibold">Design work</h1>
        <p className="prose-measure text-lg text-ink-muted">
          Interface redesigns, small design systems, and brand graphics. I start with hierarchy: what someone needs to
          see first, second, and third.
        </p>
      </div>
      <p className="text-sm text-ink-muted">
        Also in the set, shown on the home page:{" "}
        {readyGallery().slice(0, HOME_GALLERY).map((g, i) => (
          <span key={g.slug}>
            {i > 0 && ", "}
            <Link href={`/watch/design-${g.slug}`} className="text-link">{g.title}</Link>
          </span>
        ))}
        .
      </p>
      <GalleryGrid part="rest" />
    </div>
  );
}
