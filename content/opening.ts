/** Words and settings for the opening shot. Change these to restyle it; nothing here is code. */
export const opening = {
  /** The page heading. Search engines and screen readers get it; the opening itself shows only the galaxy. */
  heading: "Mark Chester Santos, AI automation and full-stack developer in the Philippines",
  place: "NCR, Philippines",
} as const;

/** Visitors with a private link see the stars spell this first. Links come from Ches's own link maker; this public half of its key only checks them. */
export const greeting = {
  /** Stands on its own line above the company. */
  hello: "Hello,",
  key: { x: "VJatOHPlPwktKJJMrmtqm3S1-OcciPyHWGLqsJh1yLc", y: "7_sBQO_Aw_hsUYu2pryWwEhg4OMcva7UZ898KDEAkF8" },
} as const;

/** Real screens that fly past between the core and Earth. */
export const screens = [
  { name: "skyland", tall: true },
  { name: "leaddesk", tall: false },
  { name: "kanto", tall: true },
  { name: "playvault", tall: false },
  { name: "shadeline", tall: true },
  { name: "street", tall: false },
] as const;

export const scene = {
  /** The camera turns to the middle of the Philippines. The light and the satellite fix wait at Metro Manila: the city in general, not an address. */
  look: { lat: 12.6, lon: 122.3 },
  land: { lat: 14.6, lon: 120.98 },
  /** Whole globe. R: surface, G: clouds, B: city lights. */
  /** The satellite's turn: rendered by blender/satellite/scene.py. */
  satellite: { frames: 40, large: "/opening/satellite-v2", small: "/opening/satellite-v2-small" },
  earth: { large: "/opening/earth-4k-v1.webp", small: "/opening/earth-2k-v1.webp" },
  /** The Philippines and the seas around it, much sharper. R: surface, G and B: slope to the east and north. */
  region: { large: "/opening/philippines-large-v2.webp", small: "/opening/philippines-small-v2.webp", lon: [103, 141], lat: [-6, 32] },
  dust: { large: 90000, small: 42000 },
  lines: { large: 7000, small: 3200 },
} as const;

export type ShotContent = {
  id: string;
  /** Slug of the project it shows. Without one, `text` and `link` stand in. */
  project?: string;
  text?: string;
  link?: { href: string; label: string };
  title: string;
  note: string;
  clip: string;
  version: string;
  /** Frames also used as stills, before the clip loads and for reduced motion. */
  stills: readonly [string, string];
  /** Lights up word by word over the first half. */
  statement?: string;
  /** Height of the section in screens: more is slower. */
  screens: number;
  /** Takes over while the shot before is still pinned, so black meets black with no empty scroll between. */
  follows?: boolean;
  /** How the picture leaves: only its lights stay on, or it closes like the keyhole or like a dial. */
  leaves: "lights" | "keyhole" | "dial";
};

/** Rendered camera shots, one per project. Their scenes are in blender/ on the render branches. */
export const shots: readonly ShotContent[] = [
  {
    // The clouds open over night islands and the camera lands at a house.
    id: "night",
    statement:
      "Support taught me where the hours go: the same reply typed again and again, the booking nobody saw. I build that work away.",
    project: "skyland-real-estate",
    title: "Philippine Skyland",
    // The house must never read as a real listing.
    note: "Live as a portfolio demo. The house is a 3D scene made for this site, not a listing.",
    clip: "/opening/night",
    version: "v2",
    stills: ["0055", "0179"],
    screens: 7,
    leaves: "lights",
  },
  {
    // Through the keyhole of its own logo, into the shop, up to the disc on the counter. It leaves the way it came.
    id: "playvault",
    follows: true,
    leaves: "keyhole",
    project: "playvault-game-store",
    title: "PlayVault",
    note: "My own shop for pre-owned game discs. The shop is a 3D scene made for this site, and every cover in it is invented.",
    clip: "/opening/play",
    version: "v3",
    stills: ["0062", "0119"],
    screens: 5,
  },
  {
    // A clock comes apart, one booking passes through its layers, and it closes and rings.
    id: "booking",
    follows: true,
    leaves: "dial",
    statement:
      "One request goes in. It gets checked, set to everyone's own timezone and saved. Then three alerts go out, so nobody has to chase.",
    project: "ai-appointment-assistant",
    title: "AI Appointment Assistant",
    note: "A working build, being reworked. The clock is a 3D scene made for this site.",
    clip: "/opening/booking",
    version: "v3",
    stills: ["0093", "0179"],
    screens: 6,
  },
  {
    // A black sphere opens on a clockwork planetarium: the coordinator in the middle, the nine other agents around it.
    id: "paios",
    follows: true,
    leaves: "lights",
    project: "paios-agent-ops",
    title: "PAIOS",
    // 601 lights are modelled, 47 of them bright. The figures are the ones on the project page.
    note: "Each light on the walls is one of 601 scheduled runs. The bright 7.8% finished. Free model limits stopped the rest.",
    clip: "/opening/paios",
    version: "v1",
    stills: ["0056", "0119"],
    screens: 5,
  },
];

/** The last shot, before the contact section: back from the screen to the desk, then out of the window to the galaxy. */
export const closing: ShotContent = {
  id: "desk",
  leaves: "lights",
  title: "It all starts at one desk.",
  text: "The house, the shop, the clock and the planetarium are on it. There is room for your project.",
  note: "The desk is a 3D scene made for this site.",
  link: { href: "#contact", label: "Write to me" },
  clip: "/opening/desk",
  version: "v1",
  stills: ["0052", "0119"],
  screens: 3.6,
};
