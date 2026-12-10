// Design gallery. Each item is a looping piece; nothing here is client work.
// render: Blender loop in public/3d/<render>-<light|dark>.{webm,mp4,jpg}
// clip:   a single video (for footage with its own background)
export interface GalleryItem {
  slug: string;
  title: string;
  kind: "Interface redesign" | "Design system" | "Brand graphics" | "Motion study";
  tools: string[];
  /** Accessible description of what the loop shows. */
  label: string;
  /** Honest source line shown under the loop. */
  caption: string;
  render?: string;
  clip?: { mp4: string; webm?: string; poster: string };
  /** Still image in public/design/<image>-<light|dark>.jpg */
  image?: string;
}

/** Blender loops that exist in public/3d. Items waiting on a render stay hidden. */
export const RENDERED = new Set<string>(["desktop", "mobile", "system", "components", "flow"]);

export const gallery: GalleryItem[] = [
  {
    slug: "playvault-desktop",
    title: "PlayVault home, desktop",
    kind: "Interface redesign",
    tools: ["Next.js", "Blender"],
    render: "desktop",
    label: "3D render: the PlayVault store home page on a slowly turning monitor",
    caption: "My PlayVault rework, shown in a 3D render made for this site",
  },
  {
    slug: "playvault-mobile",
    title: "PlayVault home, mobile",
    kind: "Interface redesign",
    tools: ["Next.js", "Blender"],
    render: "mobile",
    label: "3D render: the PlayVault store home page on a phone, gently turning",
    caption: "My PlayVault rework, shown in a 3D render made for this site",
  },
  {
    slug: "mcs-logo",
    title: "M. logo in 3D",
    kind: "Brand graphics",
    tools: ["Blender"],
    clip: { mp4: "/design/logo-3d.mp4", webm: "/design/logo-3d.webm", poster: "/design/logo-3d.jpg" },
    label: "My M. logo as a glossy black tile with a white M and a cobalt dot, spinning in and landing on a cloud",
    caption: "3D render made for this site",
  },
  {
    slug: "portfolio-system",
    title: "This site's design system",
    kind: "Design system",
    tools: ["Blender", "Design tokens"],
    render: "system",
    label: "3D render: the six colour tokens of this site as floating tiles, with an Aa type sample",
    caption: "3D render made for this site",
  },
  {
    slug: "components",
    title: "Buttons, toggle, tags",
    kind: "Design system",
    tools: ["Blender"],
    render: "components",
    label: "3D render: a cobalt button presses, a toggle slides, and three tags sit beside them",
    caption: "3D render made for this site",
  },
  {
    slug: "workflow",
    title: "Workflow in motion",
    kind: "Motion study",
    tools: ["Blender", "Python"],
    render: "flow",
    label: "3D render: four ceramic nodes linked by tubes, with cobalt pulses moving through them",
    caption: "Motion study, 3D render made for this site",
  },
  {
    slug: "booking-flow",
    title: "Booking flow in 3D",
    kind: "Motion study",
    tools: ["Blender", "Python"],
    clip: {
      mp4: "/work/ai-appointment-assistant/booking-flow-4x3.mp4",
      webm: "/work/ai-appointment-assistant/booking-flow-4x3.webm",
      poster: "/work/ai-appointment-assistant/booking-flow-4x3-poster.webp",
    },
    label: "3D render: a cobalt token hops through Intake, Check, UTC, Save and Alert blocks, then splits to Chat, Email and In-app tiles",
    caption: "My AI Appointment Assistant flow, 3D render made for this site",
  },
  {
    slug: "mascot",
    title: "Halo knight mascot",
    kind: "Motion study",
    tools: ["3D", "Motion"],
    clip: { mp4: "/design/mascot.mp4", webm: "/design/mascot.webm", poster: "/design/mascot.jpg" },
    label: "An original 3D mascot in a cobalt hood with a golden halo and a glowing red blade spins in, bobs and swings on a cyan halftone backdrop",
    caption: "Original character, 3D render made for this site",
  },
  {
    slug: "interface-portfolio",
    title: "This portfolio, desktop and phone",
    kind: "Interface redesign",
    tools: ["UI design"],
    image: "interface",
    label: "3D render: this portfolio's home page on a monitor and a phone",
    caption: "3D render made for this site",
  },
  {
    slug: "playvault-brand",
    title: "PlayVault keyhole mark",
    kind: "Brand graphics",
    tools: ["Brand"],
    image: "brand",
    label: "3D render: the PlayVault keyhole tile in black and orange with three colour swatch chips",
    caption: "My PlayVault logo, shown in a 3D render made for this site",
  },
];
