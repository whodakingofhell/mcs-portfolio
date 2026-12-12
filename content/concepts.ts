/**
 * Concept projects: made-up brands built to show a skill end to end.
 * They are never presented as client work. Every page that shows one carries the "Concept project" label.
 */
export type Concept = {
  slug: string;
  number: string;
  title: string;
  brand: string;
  kind: string;
  summary: string;
  skills: string[];
  status: "live" | "next";
  demo?: string;
  figma?: string;
  cover?: string;
  /** Short muted screen recording of the demo: path without extension (.webm, .mp4, -poster.webp). */
  reel?: { src: string; label: string; caption: string; width: number; height: number };
};

export const concepts: Concept[] = [
  {
    slug: "shadeline",
    number: "01",
    title: "Shadeline Air Co.: an HVAC site that answers before it sells",
    brand: "Shadeline Air Co. (fictional, Phoenix AZ)",
    kind: "Lead-generation website",
    summary:
      "A home-service site built around one question: what is your AC doing? Visitors get a likely cause, a sample price range and an arrival window before they ever call.",
    skills: ["UI/UX", "Figma components", "Next.js", "Live CSS 3D", "Accessible forms"],
    status: "live",
    demo: "/lab/shadeline/site",
    figma: "https://www.figma.com/design/5BtxYuUxliIbtRI9z4WjYP",
    cover: "/lab/shadeline/desktop-home.webp",
  },
  {
    slug: "missed-lead-desk",
    number: "02",
    title: "Shadeline Lead Desk: no missed call goes unanswered",
    brand: "Shadeline Air Co. back office (fictional)",
    kind: "Automation + dashboard",
    summary:
      "When nobody picks up, the caller gets a text from a real person's name within a minute, the lead is logged and the team is pinged. Quotes booked on the Shadeline site land on the same board.",
    skills: ["Workflow automation", "Webhooks", "Dashboard UI", "React", "Accessible live updates"],
    status: "live",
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
    slug: "booking-app",
    number: "03",
    title: "Salon booking app",
    brand: "Mobile app design",
    kind: "UI/UX",
    summary: "Phone screens and a clickable prototype for booking a chair in three taps.",
    skills: ["Figma prototype", "Mobile UX"],
    status: "next",
  },
  {
    slug: "design-system",
    number: "04",
    title: "A small design system",
    brand: "Tokens + components",
    kind: "Design system",
    summary: "Color and spacing tokens, components in Figma and the same components in code.",
    skills: ["Figma variables", "React components"],
    status: "next",
  },
  {
    slug: "site-rescue",
    number: "05",
    title: "Site Rescue: before and after",
    brand: "Redesign + audit",
    kind: "Performance and accessibility",
    summary: "A deliberately broken small-business site, measured, fixed and measured again.",
    skills: ["Lighthouse", "axe", "Refactoring"],
    status: "next",
  },
  {
    slug: "sari-sari-rush",
    number: "06",
    title: "Sari-Sari Rush: run a corner store from dusk to night",
    brand: "Sari-Sari Rush (original game)",
    kind: "Pixel-art game + game hub",
    summary:
      "Serve your suki before the jeepney leaves. Goods arrive during the shift, shelves run out, some customers order two things and some ask for utang. Three modes and perks you earn by playing, inside a hub that keeps your shifts on your device and installs like an app.",
    skills: ["TypeScript", "Game design", "Canvas pixel art", "Web Audio", "PWA (offline)", "Figma components"],
    status: "live",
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
    number: "07",
    title: "Kanto Lights: a barrio street where every house is a game",
    brand: "Kanto Lights (original game)",
    kind: "Multiplayer mini-game collection",
    summary:
      "A cozy street at dusk with a clock that ticks into night. Play Sungka against two bots or a friend, and build Christmas lanterns alone or in co-op. Online rooms need no account, and the shop sells looks only, earned by playing.",
    skills: ["TypeScript", "Game AI (minimax)", "Realtime multiplayer", "Canvas pixel art", "PWA (offline)"],
    status: "live",
    demo: "/play/kanto-lights/index.html",
    cover: "/lab/kanto-lights/street.webp",
  },
];

export const getConcept = (slug: string) => concepts.find((c) => c.slug === slug);
