/**
 * Every video, reel and render on this site, each with its own page at /watch/<slug>.
 * Rule: a piece of media appears in exactly one place on the site (`home`) plus its /watch page.
 */
import { gallery, RENDERED } from "./gallery";

/** How many gallery pieces sit on the home page; /design shows the rest. */
export const HOME_GALLERY = 3;
import { motionReels } from "./motion";
import { projects } from "./projects";

export type Media = {
  slug: string;
  title: string;
  alt: string;
  caption: string;
  /** Where the piece lives on the site. */
  home: { label: string; href: string };
  video?: { mp4: string; webm?: string; poster: string; audio?: boolean };
  /** Light and dark versions of the same loop (gallery renders). */
  themed?: string;
  image?: { src: string; small: string; width?: number; height?: number };
  /** Phone-shaped media: shown narrow on its /watch page. */
  tall?: boolean;
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const BAND: Media[] = [
  {
    slug: "band-monogram",
    title: "M. in the studio",
    alt: "A slow 3D loop: a glossy cobalt M. turns on a round plinth in a studio with an arch, ivory clay spheres, stepped blocks and a drifting glass drop",
    caption: "3D loop made for this site in Blender. It's the scene behind the home page hero, in light and dark versions.",
    home: { label: "Home page, behind the hero", href: "/#top" },
    themed: "bground",
  },
  {
    slug: "band-phone",
    title: "Skyland Homes on a phone",
    alt: "Close-up of a tilted phone showing the Skyland Homes search page with its gold-tagged headline",
    caption: "3D render made for this site in Blender. The screen is a real capture of the Skyland Homes demo.",
    home: { label: "Home page, after the hero", href: "/#renders" },
    image: { src: "/band/phone-1920.webp", small: "/band/phone-1080.webp" },
  },
];

export const MEDIA: Media[] = [
  {
    slug: "hero-reel",
    title: "Hero reel",
    alt: "Short 3D reel about my work: a printed page folds into a paper plane and flies through the sky",
    caption: "3D render made for this site in Blender. The voice is AI-generated and stays muted until you turn sound on.",
    home: { label: "Home page hero", href: "/" },
    video: { mp4: "/hero/reel.mp4", webm: "/hero/reel.webm", poster: "/hero/reel-poster.jpg", audio: true },
  },
  ...BAND,
  ...motionReels.map((r) => ({
    slug: slugify(r.title.split(":")[0]),
    title: r.title,
    alt: r.summary,
    caption: r.label,
    home: { label: "Motion page", href: "/motion" },
    video: { mp4: r.src, webm: r.webm, poster: r.poster, audio: r.audio },
  })),
  ...projects.filter((p) => p.media).map((p) => ({
    slug: `${p.slug}-render`,
    title: `${p.title}: 3D render`,
    alt: p.media!.label,
    caption: p.media!.caption ?? "",
    home: { label: `${p.title} teardown`, href: `/work/${p.slug}` },
    video: { mp4: p.media!.mp4, webm: p.media!.webm, poster: p.media!.poster },
  })),
  ...gallery.filter((g) => !g.render || RENDERED.has(g.render)).map((g, i) => ({
    slug: `design-${g.slug}`,
    title: g.title,
    alt: g.label,
    caption: g.caption,
    home: i < HOME_GALLERY ? { label: "Home page, design section", href: "/#design" } : { label: "Design gallery", href: `/design#${g.slug}` },
    tall: g.clip?.phone || g.shot?.frame === "phone",
    ...(g.clip
      ? { video: { mp4: g.clip.mp4, webm: g.clip.webm, poster: g.clip.poster } }
      : g.render
        ? { themed: g.render }
        : g.shot
          ? { image: { src: `/design/ui/${g.shot.name}${g.shot.themed ? "-light" : ""}.webp`, small: `/design/ui/${g.shot.name}${g.shot.themed ? "-light" : ""}-sm.webp` } }
          : { image: { src: `/design/${g.image}-light.jpg`, small: `/design/${g.image}-light.jpg` } }),
  })),
];

export const mediaBySlug = (slug: string) => MEDIA.find((m) => m.slug === slug);
