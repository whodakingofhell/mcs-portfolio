/** Words for the home page below the opening shot. */
export const work = {
  name: "Selected work",
  headline: "Built so nobody does it twice.",
  /** Order of the stacked cards. Skyland and PlayVault come last here because the opening shot already lands on them. */
  order: ["paios-agent-ops", "ai-appointment-assistant", "job-finder", "playvault-game-store", "skyland-real-estate"],
  titles: {
    "paios-agent-ops": "PAIOS",
    "skyland-real-estate": "Philippine Skyland",
    "ai-appointment-assistant": "AI Appointment Assistant",
    "playvault-game-store": "PlayVault",
    "job-finder": "Job Finder",
  } as Record<string, string>,
  kinds: {
    "paios-agent-ops": "AI agent operations",
    "skyland-real-estate": "Property search and back office",
    "ai-appointment-assistant": "Booking automation",
    "playvault-game-store": "Online shop",
    "job-finder": "Private job desk",
  } as Record<string, string>,
} as const;

export const about = {
  name: "About",
  headline: "I learned to build by watching where people get stuck.",
  paras: [
    "Most of my career has been on the support side. I've triaged tickets, reproduced bugs, and walked people through fixes. It's repetitive work, and it shows you exactly where a product or process breaks down.",
    "I started automating the parts of my own job that didn't need me, then kept going. Today I build with Next.js, TypeScript, PostgreSQL and Prisma, wire up workflows in n8n, Make and Zapier, and design interfaces in Figma.",
    "Support still shapes every decision. If a user or a teammate has to ask how something works, I treat that as a bug.",
  ],
} as const;

/** The pitch under About. Ches asked for it on 2026-12-22: say who made this site and invite employers to write. */
export const maker = {
  headline: "I made this site.",
  text: [
    "The galaxy at the top, the projects you can try, the form at the bottom. I designed and built all of it.",
    "If it held your attention this far, that's what I'd like to do for your product. Tell me what you're building.",
  ],
  action: "Hire the person who made this",
  pick: "A role on your team",
  prints: [
    { img: "standing", large: 720, w: 720, h: 1074, alt: "Mark Chester Santos standing in a dark barong, hands clasped" },
    { img: "graduation", large: 720, w: 720, h: 1081, alt: "Mark Chester Santos in a black and gold graduation gown" },
    { img: "class-of-2023", large: 720, w: 720, h: 716, alt: "South Mansfield College graduation card: Congratulations, class of 2023, Mark Chester R. Santos, Bachelor of Science in Information Technology" },
    { img: "beanie", large: 540, w: 540, h: 960, alt: "Mark Chester Santos relaxing in an orange beanie" },
  ],
  note: "BS Information Technology, South Mansfield College, class of 2023.",
} as const;

export const offers = {
  name: "Work with me",
  headline: "Two ways in.",
  cards: [
    {
      id: "role",
      loop: "solid",
      title: "Hire me for a role",
      text: "Remote or local, working from the Philippines (UTC+8). AI automation, full-stack, or a seat that needs both.",
      points: ["Resumes ready as PDFs", "Every project here has a write-up you can check", "Code is on GitHub"],
      action: "Tell me about the role",
      pick: "A role on your team",
    },
    {
      id: "project",
      loop: "lamp",
      title: "Hire me for a project",
      text: "One process that eats your week, a web app, or an interface that makes people stop and search.",
      points: ["Send a short brief", "I reply with how I'd approach it", "Then we decide whether to talk"],
      action: "Send the brief",
      pick: "A freelance project",
    },
  ],
} as const;

export const contact = {
  name: "Contact",
  headline: "Send me the work you repeat.",
  text: "Four fields, about a minute. I'll reply with how I'd approach it. If you'd rather skip the form, email me directly.",
  resumes: [
    { label: "Automation", file: "mark-chester-santos-resume-automation.pdf" },
    { label: "Web development", file: "mark-chester-santos-resume-webdev.pdf" },
    { label: "Design", file: "mark-chester-santos-resume-design.pdf" },
    { label: "Support", file: "mark-chester-santos-resume-support.pdf" },
  ],
} as const;

/** Real screens that stand in a circle near the end of the page. */
export const ring = {
  name: "More work",
  headline: "And everything else.",
  items: [
    { img: "kanto-street", title: "Kanto Lights", href: "/lab/kanto-lights", w: 960, h: 540, concept: true },
    { img: "skyland-phone", title: "Skyland mobile", href: "/work/skyland-real-estate", w: 390, h: 844, concept: false },
    { img: "shadeline-quote", title: "Shadeline", href: "/lab/shadeline", w: 960, h: 540, concept: true },
    { img: "playvault-shop", title: "PlayVault shop", href: "/work/playvault-game-store", w: 960, h: 600, concept: false },
    { img: "sari-hub-phone", title: "Sari-Sari Rush", href: "/lab/sari-sari-rush", w: 390, h: 844, concept: true },
    { img: "bground-home-light", title: "BGround", href: "/design", w: 960, h: 540, concept: false },
    { img: "leaddesk-board", title: "Lead Desk", href: "/lab/missed-lead-desk", w: 960, h: 540, concept: true },
    { img: "kanto-phone", title: "Kanto mobile", href: "/lab/kanto-lights", w: 390, h: 844, concept: true },
    { img: "playvault-logos", title: "PlayVault logos", href: "/design", w: 960, h: 253, concept: false },
    { img: "bground-studio", title: "BGround studio", href: "/design", w: 960, h: 540, concept: false },
    { img: "playvault-filters", title: "PlayVault filters", href: "/work/playvault-game-store", w: 390, h: 664, concept: false },
  ],
} as const;
