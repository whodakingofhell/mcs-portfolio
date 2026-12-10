/**
 * Motion studies: animated pieces coded by hand (SVG + Web Animations API).
 * These are personal studies, never client work. Each one draws on a real project.
 */
export type MotionStudy = {
  slug: "type" | "triage" | "booking" | "job-match" | "property-filter";
  title: string;
  summary: string;
  project?: { label: string; href: string };
  tools: string[];
};

export const motionStudies: MotionStudy[] = [
  {
    slug: "triage",
    title: "Support ticket triage",
    summary:
      "Tickets come in, an agent tags them, and each one lands in the right queue. I've sorted support queues by hand, so I wanted to see that sorting happen in one glance.",
    tools: ["SVG", "Web Animations API", "TypeScript"],
  },
  {
    slug: "booking",
    title: "Booking without the back-and-forth",
    summary:
      "A client picks a service and a time, the slot is checked, and the booking saves in UTC. Then the team hears about it on Discord, email, and in-app at once, so nobody waits on an inbox.",
    project: { label: "AI Appointment Assistant", href: "/work/ai-appointment-assistant" },
    tools: ["SVG", "Web Animations API", "TypeScript"],
  },
  {
    slug: "job-match",
    title: "Matching skills to job posts",
    summary:
      "Skills on the left, posts on the right. Lines draw where they fit, and anything outside my rules gets skipped. Nothing is sent until I've read it.",
    project: { label: "Job-Locator", href: "/work/job-locator-system" },
    tools: ["SVG", "Web Animations API", "TypeScript"],
  },
  {
    slug: "property-filter",
    title: "Filtering property listings",
    summary:
      "Two filter taps cut six listings to three, and the survivors slide into place. It's the moment a search page should feel quick.",
    project: { label: "Philippine Skyland", href: "/work/skyland-real-estate" },
    tools: ["SVG", "Web Animations API", "TypeScript"],
  },
  {
    slug: "type",
    title: "Name and roles in type",
    summary: "A kinetic type piece. Clean masks, one cobalt rule, and three short lines about the work I do.",
    tools: ["SVG", "clipPath", "Web Animations API"],
  },
];

/**
 * Rendered video pieces (Blender renders, PlayVault footage). Empty until real files exist:
 * add { src: "/motion/<file>.mp4", poster: "/motion/<file>.webp", title, summary, tools }.
 * The section stays hidden while this list is empty.
 */
export type MotionReel = {
  src: string;
  /** Optional WebM version, tried before src. */
  webm?: string;
  poster: string;
  title: string;
  summary: string;
  tools: string[];
  /** True when the file has a soundtrack. It stays muted until the visitor presses "Sound on". */
  audio?: boolean;
  /** Small caption under the video, such as "Motion study". */
  label: string;
};
export const motionReels: MotionReel[] = [
  {
    src: "/motion/showreel.mp4",
    webm: "/motion/showreel.webm",
    poster: "/motion/showreel-poster.jpg",
    title: "Showreel: four projects in 3D",
    summary:
      "A 30-second cut of the four projects, each as a small ceramic object I modelled and rendered in Blender, with big type and an original track. It's the same set of loops you see on the home page.",
    tools: ["Blender", "Cycles", "Python", "FFmpeg"],
    audio: true,
    label: "3D render made for this site. Original music.",
  },
  {
    src: "/motion/playvault-case-render.mp4",
    webm: "/motion/playvault-case-render.webm",
    poster: "/motion/playvault-case-render-poster.webp",
    title: "Game case opening",
    summary:
      "A five-second loop for PlayVault, my game store rework: the case opens, the disc lifts out and spins, then everything closes. Modelled and rendered in Blender. No covers or console branding.",
    tools: ["Blender", "Cycles", "Python", "FFmpeg"],
    label: "3D render made for this site",
  },
];
