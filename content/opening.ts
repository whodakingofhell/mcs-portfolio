/** Words and settings for the opening shot. Change these to restyle it; nothing here is code. */
export const opening = {
  /** Two lines: one above the core of the galaxy, one below it. */
  headline: ["Busywork", "ends here."],
  role: "AI automation and full-stack developer, based in the Philippines.",
  /** These circle the core at the speed of the stars and fall in first. */
  orbiting: ["copy and paste", "chasing replies", "manual reports", "double bookings", "missed leads", "data entry"],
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
  dust: { large: 90000, small: 42000 },
  lines: { large: 7000, small: 3200 },
} as const;

/** Shot 4 and the first project: the clouds open over night islands and the camera lands at a house. */
export const night = {
  statement:
    "Support taught me where the hours go: the same reply typed again and again, the booking nobody saw. I build that work away.",
  project: "skyland-real-estate",
  title: "Philippine Skyland",
  /** The house must never read as a real listing. */
  note: "Live as a portfolio demo. The house is a 3D scene made for this site, not a listing.",
  clip: "/opening/night",
  version: "v0",
  /** Frames also used as stills, before the clip loads and for reduced motion. */
  stills: ["0055", "0179"],
} as const;
