import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { projects } from "@/content/projects";
import { MEDIA } from "@/content/media";
import { concepts } from "@/content/concepts";
import { notes } from "@/content/notes";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${site.url}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${site.url}/design`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site.url}/lab`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...concepts.filter((c) => c.status === "live").map((c) => ({ url: `${site.url}/lab/${c.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${site.url}/notes`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...notes.map((n) => ({ url: `${site.url}/notes/${n.slug}`, lastModified: new Date(n.date), changeFrequency: "yearly" as const, priority: 0.6 })),
    { url: `${site.url}/motion`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...MEDIA.map((m) => ({ url: `${site.url}/watch/${m.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.4 })),
    { url: `${site.url}/watch/live-stage`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.4 },
    ...projects.map((p) => ({
      url: `${site.url}/work/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
