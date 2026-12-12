// Design gallery. Each item is a looping piece; nothing here is client work.
// render: Blender loop in public/3d/<render>-<light|dark>.{webm,mp4,jpg}
// clip:   a single video (for footage with its own background)
// shot:   a real screen capture of something I built, in public/design/ui/<name>[-light|-dark][-sm].webp
export type GalleryKind = "Interface redesign" | "Game UI" | "Concept site" | "Design system" | "Brand graphics" | "Motion study";

export interface GalleryItem {
  slug: string;
  title: string;
  kind: GalleryKind;
  tools: string[];
  /** Accessible description of what the loop shows. */
  label: string;
  /** Honest source line shown under the loop. */
  caption: string;
  render?: string;
  /** The render has its own background, so it fills its box instead of blending into the page. */
  plain?: boolean;
  clip?: { mp4: string; webm?: string; poster: string; phone?: boolean };
  /** Screen capture shown in a desktop or phone frame. themed: has -light and -dark versions. */
  shot?: { name: string; frame: "desktop" | "phone" | "pano"; themed?: boolean };
  /** Still image in public/design/<image>-<light|dark>.jpg */
  image?: string;
}

/** Blender loops that exist in public/3d. Items waiting on a render stay hidden. */
export const RENDERED = new Set<string>(["desktop", "mobile", "system", "components", "flow", "skyland-key"]);

/** Filter chips on /design. Each chip lists the kinds it shows. */
export const GALLERY_FILTERS: { label: string; kinds: GalleryKind[] }[] = [
  { label: "All", kinds: [] },
  { label: "Websites and apps", kinds: ["Interface redesign", "Concept site"] },
  { label: "Games", kinds: ["Game UI"] },
  { label: "3D and motion", kinds: ["Motion study"] },
  { label: "Brand and systems", kinds: ["Brand graphics", "Design system"] },
];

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
    slug: "busywork",
    title: "Busywork, piled up",
    kind: "Brand graphics",
    tools: ["Blender", "Python"],
    image: "busywork",
    label: "3D render: a heap of glossy black, cobalt and ivory tokens labelled with workflow steps like Intake, Triage, Book, Alert and Reply",
    caption: "3D render made for this site in Blender. The tokens are the steps I automate.",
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

  {
    slug: "skyland-scene",
    title: "Skyland hero scene in 3D",
    kind: "Motion study",
    tools: ["Blender", "Motion"],
    render: "skyland-key",
    plain: true,
    label: "3D render: a gold key stands on a green and ivory plinth in front of arched panels, with gold rings and pearls at its feet, slowly turning",
    caption: "3D render made for my Skyland redesign. It follows the site theme.",
  },
  {
    slug: "skyland-phone",
    title: "Skyland 3D house on a phone",
    kind: "Interface redesign",
    tools: ["Next.js", "3D"],
    shot: { name: "skyland-phone", frame: "phone" },
    label: "The Skyland home page on a phone: Browse properties and Book an appraisal buttons above a small 3D house on a round lot that you can drag to turn",
    caption: "Screen capture of my Skyland redesign, phone width",
  },
  {
    slug: "playvault-shop",
    title: "PlayVault shop page",
    kind: "Interface redesign",
    tools: ["Next.js", "UI design"],
    shot: { name: "playvault-shop", frame: "desktop" },
    label: "The PlayVault game store shop page: a filter rail on the left and a grid of game cards with prices",
    caption: "Screen capture of my PlayVault rework",
  },
  {
    slug: "playvault-game",
    title: "PlayVault game page",
    kind: "Interface redesign",
    tools: ["Next.js", "UI design"],
    shot: { name: "playvault-game", frame: "desktop" },
    label: "A PlayVault game page: a photo of the actual copy for sale, its price, an Add to cart button and a table of disc, region and box details",
    caption: "Screen capture of my PlayVault rework",
  },
  {
    slug: "playvault-case",
    title: "PlayVault game case opening",
    kind: "Motion study",
    tools: ["Blender", "Motion"],
    clip: { mp4: "/design/ui/playvault-case-open-16x9.mp4", webm: "/design/ui/playvault-case-open-16x9.webm", poster: "/design/ui/playvault-case-open-16x9.webp" },
    label: "3D render: a glossy PlayVault game case swings open to show the disc inside",
    caption: "3D render made for my PlayVault rework",
  },
  {
    slug: "playvault-filters",
    title: "PlayVault filters on a phone",
    kind: "Interface redesign",
    tools: ["Next.js", "Mobile"],
    shot: { name: "playvault-filters", frame: "phone" },
    label: "PlayVault on a phone with the filter sheet open: platform, genre and price chips above a Show 16 games button",
    caption: "Screen capture of my PlayVault rework, phone width",
  },
  {
    slug: "bground-home",
    title: "BGround home page",
    kind: "Interface redesign",
    tools: ["Next.js", "UI design"],
    shot: { name: "bground-home", frame: "desktop", themed: true },
    label: "The BGround home page: the headline Clutter out. Studio shot in., a photo drop zone, and a product sitting on a 3D plinth",
    caption: "Screen capture of my BGround redesign. Switch the site theme to see its dark mode.",
  },
  {
    slug: "bground-studio",
    title: "BGround creator studio",
    kind: "Interface redesign",
    tools: ["Next.js", "UI design"],
    shot: { name: "bground-studio", frame: "desktop" },
    label: "The BGround creator studio: an empty canvas on the left and backdrop, shadow and export controls on the right",
    caption: "Screen capture of my BGround redesign",
  },
  {
    slug: "kanto-street",
    title: "Kanto Lights, the street",
    kind: "Game UI",
    tools: ["Pixel art", "TypeScript"],
    shot: { name: "kanto-street", frame: "desktop" },
    label: "Kanto Lights: a barrio street at dusk where each house is a game, with signboards for Sungka, Parolan, Tiangge and Tumbang Preso under string lights",
    caption: "Screen capture of my cozy game collection, Kanto Lights (in preview)",
  },
  {
    slug: "kanto-phone",
    title: "Kanto Lights on a phone",
    kind: "Game UI",
    tools: ["Pixel art", "Mobile"],
    shot: { name: "kanto-phone", frame: "phone" },
    label: "Kanto Lights on a phone: one house fills the screen, with arrows to walk the street and a Play with friends button",
    caption: "Screen capture of Kanto Lights, phone width (in preview)",
  },
  {
    slug: "sari-gameplay",
    title: "Sari-Sari Rush, a shift in play",
    kind: "Game UI",
    tools: ["Pixel art", "HTML5"],
    clip: { mp4: "/design/ui/sari-gameplay.mp4", webm: "/design/ui/sari-gameplay.webm", poster: "/design/ui/sari-gameplay.webp", phone: true },
    label: "Sari-Sari Rush gameplay on a phone: customers line up at a pixel-art corner store and the player taps items to serve them before the jeepney leaves",
    caption: "Screen recording of my playable ad, Sari-Sari Rush",
  },
  {
    slug: "sari-hub-phone",
    title: "Sari-Sari Rush hub on a phone",
    kind: "Game UI",
    tools: ["Pixel art", "PWA"],
    shot: { name: "sari-hub-phone", frame: "phone" },
    label: "The Sari-Sari Rush hub on a phone: the store sign, barrio clock, Open the store button and shift stats",
    caption: "Screen capture of the Sari-Sari Rush hub, phone width",
  },
  {
    slug: "shadeline-quote",
    title: "Shadeline quote flow",
    kind: "Concept site",
    tools: ["Next.js", "Figma"],
    shot: { name: "shadeline-quote", frame: "desktop" },
    label: "Shadeline Air Co. quote page: pick what your AC is doing from six symptom tiles, and a dark panel shows the likely cause and a sample price range",
    caption: "Concept project, not a client. Prices are sample data.",
  },
  {
    slug: "shadeline-phone",
    title: "Shadeline on a phone",
    kind: "Concept site",
    tools: ["Next.js", "Mobile"],
    shot: { name: "shadeline-phone", frame: "phone" },
    label: "Shadeline Air Co. home page on a phone with the headline It's 112 out, let's make it 76 in, and sticky Call now and Get a quote buttons",
    caption: "Concept project, not a client",
  },
  {
    slug: "leaddesk-board",
    title: "Shadeline Lead Desk board",
    kind: "Concept site",
    tools: ["Next.js", "Automation"],
    shot: { name: "leaddesk-board", frame: "desktop" },
    label: "Shadeline Lead Desk: a board with Missed, Texted back, Talking and Booked columns while a missed call is being rescued by text",
    caption: "Concept project, not a client (in preview). All leads are sample data.",
  },
  {
    slug: "colorways",
    title: "Four colourways, one method",
    kind: "Design system",
    tools: ["Design tokens", "OKLCH"],
    shot: { name: "colorways", frame: "desktop" },
    label: "Four palette boards for this portfolio, PlayVault, Skyland and BGround, each with warm tinted neutrals and one accent ramp",
    caption: "Palette boards I made for my four sites",
  },
  {
    slug: "playvault-logos",
    title: "PlayVault logo concepts",
    kind: "Brand graphics",
    tools: ["Brand"],
    shot: { name: "playvault-logos", frame: "desktop" },
    label: "A row of PlayVault logo concepts built around a keyhole and a game case, in black, orange and ivory",
    caption: "Logo concepts I drew for PlayVault",
  },
  {
    slug: "skyland-tour",
    title: "Skyland 360 room tour",
    kind: "Motion study",
    tools: ["Blender", "Python"],
    shot: { name: "skyland-tour", frame: "pano" },
    label: "A 360 degree render of a living room with a sofa, dining set and floor-to-ceiling windows onto a garden. Move across it to look around.",
    caption: "Blender 360 render made for my Skyland listing tours. The sky is a free Poly Haven HDRI.",
  },
];
