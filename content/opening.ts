/** Words and settings for the opening shot. Change these to restyle it; nothing here is code. */
export const opening = {
  /** Two lines: one above the core of the galaxy, one below it. */
  headline: ["Busywork", "ends here."],
  role: "AI automation and full-stack developer, based in the Philippines.",
  place: "Philippines",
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
  /** Where the camera comes down: Manila. */
  land: { lat: 14.6, lon: 121 },
  /** Whole globe. R: surface, G: clouds, B: city lights. */
  earth: { large: "/opening/earth-4k-v1.webp", small: "/opening/earth-2k-v1.webp" },
  /** The Philippines and the seas around it, much sharper. R: surface, G and B: slope to the east and north. */
  region: { large: "/opening/philippines-large-v1.webp", small: "/opening/philippines-small-v1.webp", lon: [103, 141], lat: [-6, 32] },
  /** Letters of the headline as 3D meshes. After changing the headline, run blender/type/build.py again; until then the page shows it flat. */
  type: "/opening/type-v1.bin",
  /** Logos that circle the core as 3D tiles, in the order they sit in the picture (three to a row). */
  logos: "/opening/logos-v1.webp",
  tiles: ["PlayVault", "Shadeline", "Mark Chester Santos", "Kanto Lights", "Sari-Sari Rush"],
  dust: { large: 90000, small: 42000 },
  lines: { large: 7000, small: 3200 },
} as const;

export type ShotContent = {
  id: string;
  project: string;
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
  /** Takes over from the opening while that is still pinned, so white meets white. */
  follows?: boolean;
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
    version: "v1",
    stills: ["0055", "0179"],
    screens: 7,
    follows: true,
  },
  {
    // Through the keyhole of its own logo, into a vault of games.
    id: "playvault",
    project: "playvault-game-store",
    title: "PlayVault",
    note: "My own shop for pre-owned game discs. The vault is a 3D scene made for this site.",
    clip: "/opening/play",
    version: "v1",
    stills: ["0062", "0119"],
    screens: 5,
  },
  {
    // A clock comes apart, one booking passes through its layers, and it closes and rings.
    id: "booking",
    statement:
      "One request goes in. It gets checked, set to everyone's own timezone and saved. Then three alerts go out, so nobody has to chase.",
    project: "ai-appointment-assistant",
    title: "AI Appointment Assistant",
    note: "A working build, being reworked. The clock is a 3D scene made for this site.",
    clip: "/opening/booking",
    version: "v2",
    stills: ["0093", "0179"],
    screens: 6,
  },
];
