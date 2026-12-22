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

/** The introduction. `lines` and `nameLines` are the same words as `promise` and `title`, broken into the lines the numbers build. */
export const hello = {
  title: "Hi, I'm Chester.",
  role: "AI automation and full-stack developer in the Philippines, open to remote and local roles.",
  promise: "I automate the work you repeat.",
  lines: ["I automate", "the work", "you repeat."],
  nameLines: ["Hi, I'm", "Chester."],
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

/** Who Chester is, as three glossary entries in alphabetical order. `word` needs 3D letters, see blender/type/build.py. */
export const about = {
  name: "Glossary",
  entries: [
    {
      word: "Chester",
      split: "Ches\u00b7ter",
      kind: "noun",
      senses: [
        "AI automation and full-stack developer in the Philippines.",
        "The person who used to answer the support tickets, and learned to build the thing that stops them.",
        "Works in Next.js, TypeScript and PostgreSQL, wires up n8n, Make and Zapier, designs in Figma.",
      ],
      photo: { img: "standing", small: 640, large: 1080, w: 1080, h: 1611, sizes: "(min-width: 60rem) 66svh, 50svh", alt: "Mark Chester Santos standing in a dark barong, hands clasped" },
    },
    {
      word: "Maker",
      split: "mak\u00b7er",
      kind: "noun",
      senses: ["Whoever designed and built what you are looking at. Here: Chester, from the galaxy at the top to the last star below."],
      photo: { img: "beanie", small: 540, large: 540, w: 540, h: 960, sizes: "540px", alt: "Mark Chester Santos relaxing in an orange beanie" },
      action: "Hire the person who made this",
      pick: "A role on your team",
    },
    {
      word: "Repeat",
      split: "re\u00b7peat",
      kind: "verb",
      senses: ["To do the same task by hand, every week, because nobody has built the thing that does it.", "What your team can stop doing."],
      action: "Send me the work you repeat",
      pick: "A freelance project",
    },
  ],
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

/** The last scene. The tasks and the question are drawn as 3D letters, see blender/type/build.py. */
export const end = {
  title: "What do you repeat?",
  ask: ["What do", "you repeat?"],
  /** Each one falls into the black hole, and the line names what does it now. */
  tasks: [
    { lines: ["Check every", "booking"], slug: "ai-appointment-assistant", name: "AI Appointment Assistant", now: "checks each one, handles the timezone and alerts the team." },
    { lines: ["Watch for", "new orders"], slug: "playvault-game-store", name: "PlayVault", now: "tells me when an order comes in." },
    { lines: ["Search the", "job boards"], slug: "job-finder", name: "Job Finder", now: "pulls live remote jobs, drops the junk and drafts the paperwork." },
    { lines: ["Start the", "daily jobs"], slug: "paios-agent-ops", name: "PAIOS", now: "runs ten of them on a schedule, and one command stops them all." },
  ],
  label: "A task you do again and again",
  hint: "copy orders into a sheet",
  drop: "Drop it in",
  gone: ["One less", "to do."],
  real: "That was the demo. Tell me how you do it today, and I'll build what does it for you.",
  hire: "Hire me to automate it",
  more: "Drop another",
  brief: "Please automate this:",
} as const;
