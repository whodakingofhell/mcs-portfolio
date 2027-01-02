/** Words and settings for the opening: an open sky with one planet for each project. The scene is in components/orrery. */
export type Vec3 = readonly [number, number, number];

/** How the camera stands at a planet: turn and height around it in degrees, distance in planet radii, and where the planet sits on screen (-1 to 1). */
export type View = { az: number; el: number; d: number; at: readonly [number, number]; roll?: number };

export type Planet = {
  id: string;
  planet: string;
  /** Slug in content/projects.ts. */
  project: string;
  destination?: string;
  name: string;
  /** What it does for the person who would hire Chester. No planet facts here. */
  line: string;
  /** One checkable fact under the line. */
  proof: string;
  /** Public site, when there is one. */
  live?: string;
  /** Opens inside the planet: a rendered film, or the project's own demo when there is none. `from` skips black frames, in seconds. */
  film?: { clip: string; version: string; still: string; from: number; rate: number; /** second from which the end repeats without a seam */ loop?: number };
  /** A real screen of the project, shown over its film. */
  screen?: { src: string; width: number; height: number; alt: string; note: string; /** `beside`: smaller, and left out on phones, so it never covers the film. `left` and `right`: the side it takes on phones. */ place?: "beside" | "left" | "right" };
  size: number;
  /** Place in the system: angle in degrees, distance from the middle, height. */
  orbit: Vec3;
  /** Another angle for tall screens, where space is tighter. */
  orbitTall?: number;
  tilt: number;
  spin: number;
  turn: number;
  tint: Vec3;
  haze: number;
  rock: number;
  /** Direction of the light as the camera sees it: right, up, towards the camera. */
  sun: Vec3;
  wide: View;
  tall: View;
};

export const planets: readonly Planet[] = [
  {
    id: "saturn", planet: "Saturn", project: "paios-agent-ops", name: "PAIOS", line: "Ten AI jobs. One stop button.", proof: "85 automated tests, and a record of every run.",
    film: { clip: "/opening/paios", version: "v1", still: "0119", from: 0.6, rate: 1 },
    screen: { src: "/orrery/screens/saturn-v1.webp", width: 1400, height: 1138, alt: "Terminal output of the PAIOS stop command: halt pauses two fleet jobs, resume starts the same two again", note: "The stop command, run on a test copy" },
    size: 0.17, orbit: [0, 2.35, 0.12], tilt: 24, spin: 0.10, turn: 0, tint: [1, 0.8, 0.52], haze: 0.35, rock: 0, sun: [-0.75, 0.42, 0.5],
    wide: { az: -38, el: 13, d: 7.6, at: [0.36, 0.08], roll: -6 }, tall: { az: -38, el: 15, d: 11.5, at: [0, 0.3], roll: -10 },
  },
  {
    id: "mars", planet: "Mars", project: "playvault-game-store", name: "PlayVault", line: "A shop that tells me when it sells.", proof: "Real stock, photos of the actual copy, an alert on every order.",
    film: { clip: "/opening/play", version: "v3", still: "0119", from: 0.5, rate: 1 },
    screen: { src: "/orrery/screens/mars-v1.webp", width: 780, height: 1124, alt: "PlayVault filter sheet on a phone: platform, genre and price, each with the number of games in stock", note: "The shop on a phone", place: "left" },
    size: 0.12, orbit: [134, 1.8, -0.22], orbitTall: 210, tilt: 25, spin: 0.05, turn: 1.4, tint: [1, 0.55, 0.36], haze: 0.45, rock: 1, sun: [0.8, 0.25, 0.42],
    wide: { az: 30, el: -6, d: 4.4, at: [0.42, -0.06], roll: 5 }, tall: { az: 30, el: -4, d: 6.2, at: [0.05, 0.3], roll: 5 },
  },
  {
    id: "earth", planet: "Earth", project: "skyland-real-estate", name: "Philippine Skyland", line: "Walk through the house before the trip.", proof: "Live demo with 360 degree tours, on a phone too.",
    film: { clip: "/opening/night", version: "v2", still: "0179", from: 1, rate: 1.25 },
    screen: { src: "/orrery/screens/earth-v1.webp", width: 1300, height: 938, alt: "A living room from a Skyland tour, with glass walls onto a garden", note: "One room from a 360 degree tour" },
    size: 0.15, orbit: [160, 2.1, 0.08], tilt: 8, spin: 0, turn: 4.42, tint: [0.36, 0.62, 1], haze: 1, rock: 0.12, sun: [-0.8, 0.34, 0.42],
    wide: { az: -28, el: 8, d: 4.1, at: [0.4, 0.02], roll: 0 }, tall: { az: -28, el: 8, d: 6, at: [0, 0.3] },
  },
  {
    id: "moon", planet: "The Moon", project: "bground", name: "BGround", line: "The background leaves. Your photo doesn't.", proof: "Cuts out product photos on your own device. Live and free to try.", live: "https://bground.vercel.app",
    film: { clip: "/opening/studio", version: "v2", still: "0149", from: 0.1, rate: 1, loop: 5 },
    screen: { src: "/design/ui/bground-home.webp", width: 1920, height: 1200, alt: "BGround home page: a drop zone for a product photo beside a ceramic cup on a plinth", note: "The live site", place: "beside" },
    size: 0.066, orbit: [179, 2.0, 0.44], tilt: 6, spin: 0.01, turn: 3.96, tint: [0.8, 0.82, 0.9], haze: 0.05, rock: 1.3, sun: [0.92, 0.2, 0.1],
    wide: { az: 48, el: 10, d: 4.6, at: [0.4, 0.06], roll: -4 }, tall: { az: 40, el: 10, d: 6.4, at: [0, 0.3] },
  },
  {
    id: "mercury", planet: "Mercury", project: "ai-appointment-assistant", name: "AI Appointment Assistant", line: "Bookings that check themselves.", proof: "Refuses a clashing time, then alerts the team.",
    film: { clip: "/opening/booking", version: "v3", still: "0179", from: 0.7, rate: 1.25 },
    screen: { src: "/orrery/screens/mercury-v1.webp", width: 860, height: 1364, alt: "The booking form on its last step, with a sample name, date and time to confirm", note: "The booking form, with a sample booking", place: "right" },
    size: 0.08, orbit: [226, 1.6, 0.3], orbitTall: 299, tilt: 2, spin: 0.04, turn: 0.4, tint: [1, 0.82, 0.62], haze: 0.06, rock: 1.3, sun: [-0.55, 0.62, 0.5],
    wide: { az: -20, el: -8, d: 4.6, at: [0.4, 0], roll: 6 }, tall: { az: -20, el: -6, d: 6.4, at: [0, 0.3] },
  },
  {
    id: "neptune", planet: "Neptune", project: "point-of-sale", name: "Point of sale", line: "Two cashiers. One last item. No mistake.", proof: "Raced 200 times. The count was right 200 times.",
    film: { clip: "/opening/till", version: "v2", still: "0149", from: 0.1, rate: 1, loop: 5 },
    size: 0.15, orbit: [272, 2.55, -0.36], tilt: 28, spin: 0.08, turn: 0, tint: [0.35, 0.55, 1], haze: 0.6, rock: 0, sun: [0.7, 0.55, 0.35],
    wide: { az: 32, el: 12, d: 4.3, at: [0.42, 0.04], roll: -6 }, tall: { az: 32, el: 12, d: 6.2, at: [0, 0.3] },
  },
  {
    id: "venus", planet: "Venus", project: "loom-light", name: "LOOM LIGHT",
    line: "Fly through a city I built.",
    proof: "Steer Bobbin past the shops, then try designing a hoodie in the studio.",
    live: "https://loom-light.vercel.app",
    film: { clip: "/opening/loom-light", version: "v1", still: "0071", from: 0, rate: 1 },
    size: 0.14, orbit: [244, 2.08, -0.24], orbitTall: 337, tilt: 12, spin: -0.052, turn: 1.3, tint: [1, 0.53, 0.64], haze: 0.64, rock: 0, sun: [-0.68, 0.32, 0.49],
    wide: { az: -27, el: 9, d: 4.1, at: [0.43, 0.03], roll: -5 }, tall: { az: -27, el: 9, d: 6.2, at: [0, 0.3] },
  },
  {
    id: "jupiter", planet: "Jupiter", project: "citadel", name: "Citadel", line: "The guard that attacks itself.", proof: "Fourteen checks on its own defences. The code stays private.",
    film: { clip: "/opening/citadel", version: "v3", still: "0149", from: 0.1, rate: 1, loop: 5 },
    size: 0.25, orbit: [398, 2.6, 0.55], tilt: 3, spin: 0.012, turn: -0.84, tint: [1, 0.78, 0.6], haze: 0.3, rock: 0, sun: [-0.8, 0.1, 0.4],
    wide: { az: -34, el: 4, d: 3.6, at: [0.46, -0.02], roll: 8 }, tall: { az: -34, el: 4, d: 5.8, at: [0.05, 0.3], roll: 8 },
  },
  {
    id: "prism", planet: "Prism", project: "films", destination: "/films", name: "Reels",
    line: "Three products in motion.", proof: "I modelled the packaging, lit each set and animated the camera.",
    film: { clip: "/films/studio", version: "v3", still: "0120", from: 0.12, rate: 1, loop: 0.12 },
    size: 0.225, orbit: [442, 2.15, 0.63], orbitTall: 72, tilt: 32, spin: 0.084, turn: 0.5, tint: [1, 0.44, 0.72], haze: 0.51, rock: 0, sun: [-0.62, 0.47, 0.7],
    wide: { az: 26, el: 12, d: 3.6, at: [0.44, 0.01], roll: -6 }, tall: { az: 24, el: 8, d: 5.5, at: [0, 0.3] },
  },
];

/** The light that marks where Chester works. City level only. */
export const pin = { lat: 14.6, lon: 121, label: "Metro Manila, where I build" } as const;

export const hero = {
  headline: ["I'm Chester Santos.", "I build AI automation and full-stack web apps."],
  role: "Based in the Philippines, open to remote and local roles. Every planet here is something I built.",
  action: "Hire me",
  hint: "Pick a planet, or scroll",
  /** Free view: the page stops and the galaxy can be turned by hand. */
  look: "Look around",
  done: "Back to the page",
  how: "Drag to turn. Scroll or pinch to fly into the galaxy. Pick a planet to land.",
  tour: "Play the project tour",
  stop: "Stop the tour",
} as const;

/** The black hole behind the galaxy. Every line under 15 words, every number for a hole that does not spin. Distances in horizon radii. */
export const hole = {
  name: "Black hole",
  prompt: "Throw light at it",
  open: "Black hole Throw light at it. Opens the close view.",
  far: "Clock far away",
  near: "Clock on the probe",
  distance: "Distance from the centre",
  unit: "radii",
  note: "The numbers are for a hole that does not spin. The event horizon is at 1 radius.",
  more: "Beyond the probe",
  next: "Next idea",
  back: "Back to the page",
  /** What is there, from far to near. `from`: the line holds outside this distance. */
  facts: [
    { from: 7, line: "Gravitational lensing: the hole bends light, so the sky behind looks warped." },
    { from: 5, line: "Time dilation: the closer a clock hangs, the slower it runs." },
    { from: 3.2, line: "Gravitational redshift: light loses energy climbing out, so the probe looks redder." },
    { from: 2.7, line: "Innermost stable orbit, 3 radii: closer in, no circular orbit is stable." },
    { from: 1.65, line: "Tidal stretching: the near end is pulled harder than the far end." },
    { from: 1.4, line: "Photon sphere, 1.5 radii: here light itself can circle the hole." },
    { from: 1.02, line: "Almost there: seen from far away, falling things slow down, redden and fade." },
    { from: 0, line: "Event horizon, 1 radius: from here on, not even light gets out." },
  ],
  /** `sure`: it has been measured. The rest is theory. */
  ideas: [
    { sure: true, line: "Doppler beaming: gas coming towards you looks brighter and bluer." },
    { sure: true, line: "Gravitational waves: merging holes shake space. First caught in 2015." },
    { sure: true, line: "Frame dragging: a spinning mass twists space around it. Even Earth does." },
    { sure: false, line: "Inside the horizon, the centre lies ahead of you like tomorrow does." },
    { sure: false, line: "Singularity: the equations give infinite density. They probably stop working there." },
    { sure: false, line: "Hawking radiation: holes should glow faintly and slowly evaporate." },
    { sure: false, line: "Wormholes and white holes: the equations allow them. Nobody has seen one." },
  ],
  sure: "Measured.",
  unsure: "Theory, never observed.",
} as const;

/** Scroll length in screens. */
export const pace = { hero: 0.8, stop: 1, out: 0.5 } as const;

/** At each planet the scroll [first] plays the trip up to [second]: quick there, a long hold while the real screen is open, quick away. */
const beat: readonly [number, number][] = [[0, 0], [0.57, 0.74], [0.93, 0.88], [1, 1]];
const bend = (x: number, a: 0 | 1, b: 0 | 1) => {
  const i = Math.max(1, beat.findIndex((q) => x <= q[a])), p = beat[i - 1], q = beat[i];
  return p[b] + ((x - p[a]) / (q[a] - p[a])) * (q[b] - p[b]);
};
/** Share of a stop scrolled, to share of its trip played. */
export const played = (scrolled: number) => bend(scrolled, 0, 1);
/** Scroll position, in screens, at which planet `i` has played `p` of its trip. */
export const scrollTo = (i: number, p: number) => pace.hero + pace.stop * (i + bend(p, 1, 0));

/** Required by the licences of the maps. */
export const credits = "Mars, Mercury, Jupiter, Saturn and Neptune maps: Solar System Scope, CC BY 4.0, changed. Earth: NASA Blue Marble. Moon: NASA Scientific Visualization Studio. The Milky Way is a 3D model made for this site.";
