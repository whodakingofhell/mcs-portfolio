/** The planets preview: words and settings for every stop. The scenes are in blender/planets. */
export type Stop = {
  id: string;
  /** Path to the clip without its size and version. */
  clip: string;
  version: string;
  /** Frame used as the still, before the clip loads and for reduced motion. */
  still: string;
  /** Where in the clip the flight stops, if before its end (0 to 1). */
  until?: number;
  /** Scroll length in screens: more is slower. */
  screens: number;
  kind: "map" | "sky" | "planet" | "project" | "back";
  title: string;
  text?: string;
  /** What ancient Egyptians called it, or what the carved sign means. */
  old?: string;
  /** How the title's letters arrive: see components/planets/letters.ts. */
  letters: "lamps" | "arms" | "back" | "rings" | "ground" | "dot" | "depth";
  /** Slug of the project this stop shows. */
  project?: string;
};

export type PlanetId = "saturn" | "mars" | "earth" | "mercury";

/** The four planets on the carved map. x, y and size are percentages of the picture at the frame where the camera stops above it. */
export const planets: readonly { id: PlanetId; name: string; project: string; sign: string; box: string; wide: readonly [number, number, number]; tall: readonly [number, number, number] }[] = [
  { id: "saturn", name: "Saturn", project: "PAIOS", box: "0 -840 1219 1080", sign: "M336 -226 333 -169 520 234 84 330 49 372 102 393 554 340 578 792 609 827 641 792 665 339 1117 393 1170 372 1134 330 700 234 886 -169 882 -226 833 -206 609 175 386 -206Z", wide: [39.5, 15, 6], tall: [33.3, 32.4, 9.6] },
  { id: "mars", name: "Mars", project: "PlayVault", box: "0 -780 1205 780", sign: "M49 202V481H104V574H189V481H256V574H341V481H408V574H493V481H560V574H645V481H711V574H797V481H863V574H949V481H1015V574H1101V481H1156V202Z", wide: [66.7, 39, 6.1], tall: [76.5, 44.5, 9.6] },
  { id: "earth", name: "Earth", project: "Skyland", box: "0 -850 1378 800", sign: "M49 110V799H1329V110H915V212H1229V697H149V212H463V110Z", wide: [42.5, 69.5, 6.1], tall: [38.2, 59.8, 9.6] },
  { id: "mercury", name: "Mercury", project: "Appointments", box: "0 -780 802 800", sign: "M401 24A352 352 0 1 0 401 728A352 352 0 1 0 401 24ZM401 94A282 282 0 1 1 401 658A282 282 0 1 1 401 94ZM401 302A74 74 0 1 0 401 450A74 74 0 1 0 401 302Z", wide: [56.6, 60.5, 6.1], tall: [60.5, 55.3, 9.6] },
];

export const stops: readonly Stop[] = [
  {
    id: "map", kind: "map", letters: "lamps", clip: "/planets/ceiling", version: "v1", still: "0066", screens: 4.5,
    title: "Four planets, four projects",
    text: "Egyptian astronomers painted the night sky on tomb ceilings and told the hours by 36 groups of stars. Choose a gold sign, or keep scrolling.",
  },
  { id: "milky-way", kind: "sky", letters: "arms", clip: "/planets/galaxy", version: "v2", still: "0024", screens: 3, title: "The Milky Way", text: "Home is about 26,000 light years from the bright centre." },
  {
    id: "saturn", kind: "planet", letters: "rings", clip: "/planets/saturn", version: "v1", still: "0024", screens: 3, title: "Saturn",
    old: "Horus, Bull of the Sky",
    text: "Countless pieces of ice, all kept in line. PAIOS does that for ten agent jobs.",
  },
  { id: "paios", kind: "project", letters: "depth", clip: "/opening/paios", version: "v1", still: "0119", screens: 4, title: "PAIOS", project: "paios-agent-ops" },
  {
    id: "mars", kind: "planet", letters: "ground", clip: "/planets/mars", version: "v1", still: "0066", until: 0.895, screens: 3, title: "Mars",
    old: "Horus the Red",
    text: "The sign cut into the plain is a senet board, a game played along the Nile 5,000 years ago. PlayVault sells the newer kind.",
  },
  { id: "playvault", kind: "project", letters: "depth", clip: "/opening/play", version: "v2", still: "0119", screens: 4, title: "PlayVault", project: "playvault-game-store" },
  {
    id: "earth", kind: "planet", letters: "lamps", clip: "/planets/earth", version: "v1", still: "0084", screens: 3, title: "Earth",
    old: "Its sign here is a house",
    text: "The Philippines at night. The lights sit where real towns are. Skyland helps people find a home there.",
  },
  { id: "skyland", kind: "project", letters: "depth", clip: "/opening/night", version: "v2", still: "0179", screens: 4.5, title: "Philippine Skyland", project: "skyland-real-estate" },
  {
    id: "mercury", kind: "planet", letters: "dot", clip: "/planets/sun", version: "v1", still: "0066", screens: 3, title: "Mercury",
    old: "A dot in a disc was the sign for the sun",
    text: "The black dot is Mercury crossing the Sun. The Sun was the first clock, and this project keeps appointments on time.",
  },
  { id: "appointments", kind: "project", letters: "depth", clip: "/opening/booking", version: "v3", still: "0179", screens: 4.5, title: "AI Appointment Assistant", project: "ai-appointment-assistant" },
  // The Milky Way flight backwards: out of our arm until the whole galaxy is in view, then black.
  { id: "back", kind: "back", letters: "back", clip: "/planets/galaxy", version: "v2", still: "0024", screens: 3.5, title: "What do you repeat?", text: "Tell me one task that takes up your week." },
];

/** Required by the licences of the maps and the font. */
export const credits = [
  "Mars heights: MIT Planetary DEMs (Mitchell, Stucky de Quay, Goudge, Li, Quayum, Freeman, Perron, 2026), CC BY 4.0, from NASA Mars Reconnaissance Orbiter and Mars Global Surveyor data. Drawn 2.2 times taller. The carving is not real.",
  "Mars and Saturn colours, Earth clouds and lights: Solar System Scope, CC BY 4.0, changed.",
  "Earth surface: NASA Blue Marble. Town positions: GeoNames, CC BY 4.0.",
  "Signs: Noto Sans Egyptian Hieroglyphs, SIL Open Font License 1.1.",
  "The star ceiling, the Milky Way and the Sun are 3D scenes made for this site. The ceiling is not a copy of a real tomb.",
] as const;
