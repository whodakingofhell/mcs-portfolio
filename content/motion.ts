/**
 * Motion studies: animated pieces I designed and built myself.
 * These are personal studies, never client work. Each one draws on a real project.
 */
export type MotionStudy = {
  slug: "type" | "triage" | "booking" | "property-filter";
  title: string;
  summary: string;
  project?: { label: string; href: string };
  tools: string[];
};

export const motionStudies: MotionStudy[] = [
  {
    slug: "triage",
    title: "Support triage",
    summary:
      "Customer messages arrive mixed together. An AI helper reads each one, sorts it into billing, bugs or how-to, and drafts a reply. A person still checks and sends it. Your team stops sorting the inbox by hand and answers customers sooner.",
    tools: [],
  },
  {
    slug: "booking",
    title: "Booking without the back-and-forth",
    summary:
      "A client picks a service, a day and a time. The assistant checks what's free, books the right hour for both sides even across time zones, and tells your team by chat, email and in-app notice at once. No more five-message threads to set one meeting, and no missed bookings.",
    project: { label: "AI Appointment Assistant", href: "/work/ai-appointment-assistant" },
    tools: [],
  },
  {
    slug: "property-filter",
    title: "Finding the right listing fast",
    summary:
      "Two taps cut six homes down to the three that fit, and they slide into place. Buyers find what they want before they lose interest, which means more enquiries for the seller.",
    project: { label: "Philippine Skyland", href: "/work/skyland-real-estate" },
    tools: [],
  },
  {
    slug: "type",
    title: "Who I am, in motion",
    summary: "My name and the three things I do, set on raised tiles. Short lines, one accent color, nothing extra.",
    tools: [],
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
      "A 30-second cut of the four projects, each as a small ceramic object I modelled and lit myself, with big type and an original track. It's the same set of loops you see on the home page.",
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
      "A five-second loop for PlayVault, my game store rework: the case opens, the disc lifts out and spins, then everything closes. I modelled, lit and animated it myself. No covers or console branding.",
    tools: ["Blender", "Cycles", "Python", "FFmpeg"],
    label: "3D render I made for this site",
  },
];
