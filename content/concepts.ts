/**
 * Concept projects: made-up brands built to show a skill end to end.
 * They are never presented as client work. Every page that shows one carries the "Concept project" label.
 */
export type Concept = {
  slug: string;
  title: string;
  brand: string;
  kind: string;
  summary: string;
  skills: string[];
  demo: string;
  figma?: string;
  cover: string;
  /** Short muted screen recording of the demo: path without extension (.webm, .mp4, -poster.webp). */
  reel?: { src: string; label: string; caption: string; width: number; height: number };
  /** A rendered film that opens the write-up. Same files as `reel`. */
  film?: { src: string; label: string; caption: string; width: number; height: number };
};

/** A film with no write-up of its own, shown at the end of the Lab. */
export const doorbell = {
  title: "Smart doorbell",
  kind: "3D product film. Concept product.",
  text: "Modelled, lit and rendered in Blender. The camera starts at the lens, passes the lit button, then the doorbell comes apart to show what's inside.",
  film: { src: "/lab/films/doorbell", label: "A black video doorbell turns, then separates into its case, seal, circuit board, camera and front plate.", caption: "Concept product, modelled and rendered in Blender", width: 1920, height: 1080 },
};

export const concepts: Concept[] = [
  {
    slug: "shadeline",
    title: "Shadeline Air Co.: an HVAC site that answers before it sells",
    brand: "Shadeline Air Co. (fictional, Phoenix AZ)",
    kind: "Lead-generation website",
    summary:
      "A home-service site built around one question: what is your AC doing? Visitors get a likely cause, a sample price range and an arrival window before they ever call.",
    skills: ["UI/UX", "Figma components", "Next.js", "Live CSS 3D", "Accessible forms"],
    demo: "/lab/shadeline/site",
    figma: "https://www.figma.com/design/5BtxYuUxliIbtRI9z4WjYP",
    cover: "/lab/shadeline/desktop-home.webp",
    film: { src: "/lab/films/shadeline", label: "An air conditioning unit in orange heat cools to blue as its fan spins up.", caption: "Concept product, modelled and rendered in Blender", width: 1920, height: 1080 },
  },
  {
    slug: "missed-lead-desk",
    title: "Shadeline Lead Desk: no missed call goes unanswered",
    brand: "Shadeline Air Co. back office (fictional)",
    kind: "Automation + dashboard",
    summary:
      "When nobody picks up, the caller gets a text from a real person's name within a minute, the lead is logged and the team is pinged. Quotes booked on the Shadeline site land on the same board.",
    skills: ["Workflow automation", "Webhooks", "Dashboard UI", "React", "Accessible live updates"],
    demo: "/lab/missed-lead-desk/site",
    cover: "/lab/missed-lead-desk/board.webp",
    figma: "https://www.figma.com/design/AzihcedzXba3eyX3cDgtpX",
    reel: {
      src: "/lab/missed-lead-desk/reel",
      label:
        "Screen recording of the Lead Desk: pressing Ring the line adds a missed call, which moves from Missed to Texted back, Talking and Booked while the text thread fills in.",
      caption: "Screen recording of the demo, 15 seconds. Sample data.",
      width: 1280,
      height: 800,
    },
  },
  {
    slug: "sari-sari-rush",
    title: "Sari-Sari Rush: run a corner store from dusk to night",
    brand: "Sari-Sari Rush (original game)",
    kind: "Pixel-art game + game hub",
    summary:
      "Serve your suki before the jeepney leaves. Goods arrive during the shift, shelves run out, some customers order two things and some ask for utang. Three modes and perks you earn by playing, inside a hub that keeps your shifts on your device and installs like an app.",
    skills: ["TypeScript", "Game design", "Canvas pixel art", "Web Audio", "PWA (offline)", "Figma components"],
    demo: "/play/sari-sari-rush/index.html",
    figma: "https://www.figma.com/design/gYONsdAtwyX2CkBVowJ1Vn",
    cover: "/lab/sari-sari-rush/play.webp",
    reel: {
      src: "/lab/sari-sari-rush/reel",
      label:
        "Gameplay recording of Sari-Sari Rush: picking the Si Kuya perk, then a full shift from golden hour to night. Customers ask for one or two items, a shelf runs out and gets refilled, pandesal and kape arrive mid-shift, one customer borrows on utang, a fiesta doubles tips, and the shift ends on a printed receipt.",
      caption: "Gameplay, one full shift. Played by a test script at human speed.",
      width: 405,
      height: 720,
    },
  },
  {
    slug: "kanto-lights",
    title: "Kanto Lights: a barrio street where every house is a game",
    brand: "Kanto Lights (original game)",
    kind: "Multiplayer mini-game collection",
    summary:
      "A cozy street at dusk with a clock that ticks into night. Play Sungka against two bots or a friend, and build Christmas lanterns alone or in co-op. Online rooms need no account, and the shop sells looks only, earned by playing.",
    skills: ["TypeScript", "Game AI (minimax)", "Realtime multiplayer", "Canvas pixel art", "PWA (offline)"],
    demo: "/play/kanto-lights/index.html",
    cover: "/lab/kanto-lights/street.webp",
    reel: {
      src: "/lab/kanto-lights/reel",
      label: "Screen recording of Kanto Lights: dusk falls over the street, the Sungka house opens, and a guest plays the first turns against Lola as shells are sown around the board.",
      caption: "Screen recording. Played by a test script.",
      width: 1280,
      height: 800,
    },
  },
];

export const getConcept = (slug: string) => concepts.find((c) => c.slug === slug);
