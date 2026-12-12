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
    title: "Missed-lead desk",
    brand: "Automation + dashboard",
    kind: "Automation",
    summary: "Texts back a missed call, logs the lead and shows it on a dashboard. Quotes sent from Shadeline land here.",
    skills: ["n8n", "Webhooks", "Dashboard UI"],
    status: "next",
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
    title: "Sari-Sari Rush: a 30-second corner-store shift",
    brand: "Sari-Sari Rush (original game)",
    kind: "Playable ad + game hub",
    summary:
      "Serve your suki before the jeepney leaves. A pixel-art tap game built as an HTML5 playable ad, inside a hub that keeps your shifts on your device and installs like an app.",
    skills: ["TypeScript", "Canvas pixel art", "Web Audio", "PWA (offline)", "Figma components"],
    status: "live",
    demo: "/play/sari-sari-rush/index.html",
    figma: "https://www.figma.com/design/gYONsdAtwyX2CkBVowJ1Vn",
    cover: "/lab/sari-sari-rush/play.webp",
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
