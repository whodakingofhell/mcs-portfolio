import { gallery, RENDERED } from "@/content/gallery";
import { HOME_GALLERY } from "@/content/media";
import { GalleryBoard } from "./GalleryBoard";
export { HOME_GALLERY };

/** Pieces whose files exist. Blender loops waiting on a render stay hidden. */
export const readyGallery = () => gallery.filter((g) => !g.render || RENDERED.has(g.render));

/** `part="home"` shows the first few pieces; `part="rest"` shows the others with filters, so no piece appears twice. */
export function GalleryGrid({ part }: { part: "home" | "rest" }) {
  const ready = readyGallery();
  const items = part === "home" ? ready.slice(0, HOME_GALLERY) : ready.slice(HOME_GALLERY);
  return <GalleryBoard items={items} filters={part === "rest"} />;
}
