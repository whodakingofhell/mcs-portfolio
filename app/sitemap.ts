import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { pages } from "@/lib/markdown";

/** Every page people can read. Dates appear only where a page has a real one: an always-new date teaches crawlers to ignore it. */
export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: `${site.url}${p.path === "/" ? "/" : p.path}`, ...(p.date ? { lastModified: p.date } : {}) }));
}
