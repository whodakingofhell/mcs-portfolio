/** Words for the home page below the opening shot. */
export const work = {
  name: "Selected work",
  headline: "Built so nobody does it twice.",
  /** Order of the case studies. Projects with a rendered shot in content/opening.ts skip the stacked cards. */
  order: ["paios-agent-ops", "job-finder", "ai-appointment-assistant", "playvault-game-store", "skyland-real-estate"],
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

/** The introduction. `lines` and `nameLines` are the 3D letters; new characters need blender/type/build.py to run again. */
export const hello = {
  title: "Hi, I'm Chester.",
  nameLines: ["Hi, I'm", "Chester."],
  role: "AI automation and full-stack developer in the Philippines, open to remote and local roles.",
  promise: "I automate the work you repeat.",
  lines: ["I automate", "the work", "you repeat."],
  /** The word that stands behind itself again and again, then closes into one. */
  echo: "repeat.",
  text: "Give me a task someone does by hand every week. I build the software that does it, and a person still approves anything that matters.",
  list: [
    { slug: "ai-appointment-assistant", name: "AI Appointment Assistant", line: "Checks each booking, handles the timezone, alerts the team." },
    { slug: "playvault-game-store", name: "PlayVault", line: "A game shop that tells me when an order comes in." },
    { slug: "job-finder", name: "Job Finder", line: "Pulls live remote jobs, drops the junk, drafts the paperwork." },
    { slug: "paios-agent-ops", name: "PAIOS", line: "Ten scheduled AI jobs, and a command that stops them all." },
  ],
  action: "Hire me",
  pick: "A role on your team",
} as const;

export const about = {
  name: "About",
  headline: "I used to answer the tickets.",
  paras: [
    "Most of my career has been on the support side: triaging tickets, reproducing bugs, walking people through fixes. The same questions kept coming back, so I learned to build the thing that stops them.",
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
  text: "Or skip the letter and email me.",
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

/** One photo per section, so they are met one at a time. The introduction uses the portrait. */
export const photos = {
  about: { img: "graduation", large: 1200, w: 1200, h: 1802, alt: "Mark Chester Santos in a black and gold graduation gown" },
  maker: { img: "beanie", large: 540, w: 540, h: 960, alt: "Mark Chester Santos relaxing in an orange beanie" },
  questions: { img: "class-of-2023", large: 1080, w: 1080, h: 1074, alt: "South Mansfield College graduation card: Congratulations, class of 2023, Mark Chester R. Santos, Bachelor of Science in Information Technology", note: "BS Information Technology, South Mansfield College, class of 2023." },
  contact: { img: "standing", large: 1080, w: 1080, h: 1611, alt: "Mark Chester Santos standing in a dark barong, hands clasped" },
} as const;
