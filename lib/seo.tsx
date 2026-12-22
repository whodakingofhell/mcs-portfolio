import type { Metadata } from "next";
import { site } from "@/content/site";
import { shareImage, shareSize } from "@/lib/share";

/** Title, description, canonical, share card and Markdown twin for one page. */
export function pageMeta(path: string, title: string, description: string, extra: Metadata = {}): Metadata {
  const images = [{ url: shareImage(path), ...shareSize, alt: `${title}, by ${site.shortName}` }];
  return {
    title,
    description,
    alternates: { canonical: path, types: { "text/markdown": `${path === "/" ? "" : path}/index.md` } },
    openGraph: { type: "website", title, description, url: path, siteName: site.name, images },
    twitter: { card: "summary_large_image", title, description, images },
    ...extra,
  };
}

/** Structured data. `<` is escaped so no string can close the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export const personId = `${site.url}/#person`;

export const personLd = {
  "@type": "Person",
  "@id": personId,
  name: site.name,
  alternateName: site.shortName,
  url: site.url,
  image: `${site.url}/me/portrait-1152.webp`,
  email: `mailto:${site.email}`,
  address: { "@type": "PostalAddress", addressCountry: "PH" },
  jobTitle: site.role,
  description: site.description,
  knowsAbout: ["Workflow automation", "AI agents", "n8n", "Make", "Zapier", "Next.js", "TypeScript", "PostgreSQL", "Prisma", "Design systems", "Figma"],
  sameAs: [site.github, site.linkedin],
};

export function crumbs(...trail: [string, string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site.url}${path}` })),
  };
}

export function workLd(path: string, name: string, description: string, keywords: string[]) {
  const lab = path.startsWith("/lab");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CreativeWork", name, description, url: `${site.url}${path}`, keywords: keywords.join(", "), dateCreated: "2026", creator: { "@id": personId }, author: { "@type": "Person", "@id": personId, name: site.name } },
      crumbs(["Home", "/"], lab ? ["The Lab", "/lab"] : ["Work", "/#work"], [name, path]),
    ],
  };
}
