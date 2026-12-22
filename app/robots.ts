import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  // AI crawlers are welcome: the plain-text layer exists for them.
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }], sitemap: `${site.url}/sitemap.xml`, host: site.url };
}
