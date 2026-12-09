import type { Project } from "@/lib/types";

// Facts confirmed by Mark on 2026-12-09. No invented numbers: outcomes show status until real metrics exist.
export const projects: Project[] = [
  {
    slug: "skyland-real-estate",
    title: "Philippine Skyland Real Estate Platform",
    stageWord: "Search",
    bottleneck: "A licensed broker needed one place for listings, appraisals, and deals instead of scattered posts and spreadsheets.",
    outcome: "Live property search with type and budget filters, plus broker profiles and deal tracking.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Vercel"],
    order: { all: 1, automation: 4, fullstack: 1, design: 2 },
    teardown: {
      summary:
        "A property and appraisal platform for a licensed Philippine real estate broker: public listings with search, broker profiles, deal tracking, and appraisal work, all on one typed codebase.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "The broker's listings lived in different places and formats, so the same property could show up with different prices or sizes. Buyers on their phones had no quick way to narrow things down by type or budget.",
        "Behind the scenes it was worse: deals, commissions, and appraisal reports were tracked by hand. The fix had to start with clean data, then build the search and the back office on top of it.",
      ],
      flow: [
        { label: "Listing entry", tool: "Next.js forms", detail: "Properties go in through validated forms, so required fields can't be skipped." },
        { label: "Structured storage", tool: "Prisma + PostgreSQL", detail: "One schema for properties, profiles, transactions, and appraisals. Prices and areas are numbers, not text." },
        { label: "Search and filters", tool: "Server-side queries", detail: "Search by name, city, or address, then filter by property type and budget range." },
        { label: "Back office", tool: "Auth + dashboards", detail: "Signed-in brokers manage listings, follow each transaction, and track commissions." },
        { label: "Deploy", tool: "Vercel", detail: "Ships on Vercel with preview builds for changes." },
      ],
      execution: [
        { title: "Typed end to end", detail: "Prisma generates the types, so a schema change shows up as a TypeScript error before it shows up as a bug." },
        { title: "Filters people actually use", detail: "Property type and peso budget bands match how Filipino buyers search, from lots under a million to commercial space." },
        { title: "Built for phones", detail: "Listings, filters, and the broker's contact details work on a small screen, where most buyers browse." },
        { title: "Ready for more brokers", detail: "Company data is separated in the database, so another brokerage can be added without rebuilding." },
      ],
      outcomes: [
        { label: "Status", value: "Live, used by one licensed broker" },
        { label: "What works today", value: "Search, type and budget filters, profiles, sign-in" },
        { label: "Next", value: "Visual rebuild, then measured page-speed scores" },
      ],
    },
  },
  {
    slug: "ai-appointment-assistant",
    title: "AI Appointment Assistant",
    stageWord: "Book",
    bottleneck: "Booking took several back-and-forth messages, and the team often found out late.",
    outcome: "Requests are checked, timezones are handled, and the team is alerted on Discord, email, and in-app.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Discord webhooks", "Email"],
    order: { all: 2, automation: 2, fullstack: 3, design: 3 },
    teardown: {
      summary:
        "A booking system that takes an intake request, checks it, sorts out timezones, and alerts the team on three channels, so nobody has to chase anyone by message.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "Booking one appointment took a string of messages: what service, which day, is 3pm free, which 3pm. Clients and the team weren't always in the same timezone, so mix-ups were easy.",
        "And when a booking did come in, someone had to notice it. If they didn't check the inbox, the client waited.",
      ],
      flow: [
        { label: "Intake", tool: "Next.js form", detail: "The client picks a service and a time in their own timezone." },
        { label: "Check", tool: "Server validation", detail: "Required details, valid times, and slot availability are checked on the server, not only in the browser." },
        { label: "Timezones", tool: "TypeScript", detail: "Times are stored in UTC and shown back in each person's local time." },
        { label: "Save", tool: "PostgreSQL", detail: "The booking is stored with its status, so it can be confirmed, moved, or cancelled." },
        { label: "Alert the team", tool: "Discord + email + in-app", detail: "One booking triggers a Discord message, an email, and an in-app notification." },
      ],
      execution: [
        { title: "UTC underneath", detail: "Storing every time in UTC means a booking made from Manila and read from New York shows the right hour for both." },
        { title: "Three alert channels", detail: "If someone misses the email, the Discord ping or the in-app notice catches it." },
        { title: "Checked twice", detail: "Availability is checked again right before saving, so two people can't grab the same slot." },
      ],
      outcomes: [
        { label: "Status", value: "Working build, being reworked" },
        { label: "What works today", value: "Intake, validation, timezone handling, team alerts" },
        { label: "Next", value: "Cleaner booking screens and a public demo" },
      ],
    },
  },
  {
    slug: "paios-agent-ops",
    title: "PAIOS: How I Run My Own AI Agent Ops System",
    stageWord: "Operate",
    bottleneck: "Every AI tool started from zero, so I kept redoing research and losing context between chats.",
    outcome: "One shared vault, ten scheduled agent jobs, and tested guardrails that can audit or stop any of them.",
    stack: ["Hermes Agent", "Obsidian", "Python", "pytest", "GitHub Actions", "Docker"],
    order: { all: 3, automation: 1, fullstack: 4, design: 5 },
    teardown: {
      summary:
        "My personal AI operating system: an Obsidian knowledge vault joined to a fleet of Hermes agents that run on a schedule, plus the guardrails that keep them in check. It's public, tested, and honest about what breaks.",
      role: "Solo project, designed and run by me",
      year: "2026",
      bottleneck: [
        "I use a lot of AI tools, and none of them remembered anything. Each new chat needed the same background pasted in, and two tools would happily research the same thing twice.",
        "Once agents ran on their own, a second problem showed up: I needed proof of what they did, a way to stop them fast, and a way to know when they were failing. Looking busy isn't the same as working.",
      ],
      flow: [
        { label: "Schedule", tool: "Hermes cron", detail: "Ten jobs fire on their own: a coordinator, seven specialists, a health check, and a security audit." },
        { label: "Coordinate", tool: "fleet-coordinator", detail: "The coordinator plans the day and hands each piece to the specialist that owns it: coach, architect, qa, security, and others." },
        { label: "Remember", tool: "Obsidian vault", detail: "Results land in the vault's 10 domains. Each domain has an index, so an agent loads one page instead of everything." },
        { label: "Guard", tool: "Sandbox + audit log", detail: "Agents run with only their own secrets and no network by default. Every action goes into a hash-chained log." },
        { label: "Verify", tool: "GitHub Actions", detail: "Every push runs 85 tests, a vault link check, and a full-history secret scan." },
      ],
      execution: [
        { title: "Tests and a review found 15 bugs", detail: "The audit log's verify could never pass, the sandbox gave agents full host network, and secrets sat on the Docker command line. All 15 are fixed, each with a test." },
        { title: "A tamper alarm that works", detail: "Edit, delete, reorder, or cut off any line of the audit log and verify says which line broke the chain. Four agents can write at once without forking it." },
        { title: "One command to stop everything", detail: "Break-glass halts only the fleet jobs, and resume restores only what it paused. A quarantined agent stays off." },
        { title: "Measuring the boring thing", detail: "A cron report showed 92% of runs failed, almost all from free-tier model quotas. The code was fine. The budget wasn't." },
        { title: "I audit my own audits", detail: "My September audit said git history was clean. A full scan in December found two old secrets. I rotated both, rewrote history, and added CI rules for exactly those leaks." },
        { title: "A vault that checks itself", detail: "A link checker found 10 broken links and 10 orphan notes. Now it fails the build if a new one appears." },
      ],
      outcomes: [
        { label: "Scheduled runs", value: "601 since Sep 15, 7.8% completed (quota was the cause)" },
        { label: "Automated tests", value: "85, run on every push" },
        { label: "Bugs caught by tests and review", value: "15, all fixed" },
        { label: "Skill library", value: "364 skill files across 67 categories" },
      ],
    },
  },
  {
    slug: "job-locator-system",
    title: "Automated Job-Locator & Application System",
    stageWord: "Match",
    bottleneck: "Finding relevant postings and tracking outreach ate hours every week.",
    outcome: "AI agents gather and score postings. I set the rules and decide what gets sent.",
    stack: ["n8n", "AI agents", "OnlineJobs.ph", "Indeed", "LinkedIn"],
    order: { all: 4, automation: 3, fullstack: 2, design: 4 },
    teardown: {
      summary:
        "My own job-search pipeline. AI agents do the repetitive legwork of finding, scoring, and drafting. I designed the system, set the criteria, and make every final call.",
      role: "Designed and directed by me, with AI agents as assistants",
      year: "2026",
      bottleneck: [
        "Job hunting meant opening the same boards every day, reading posts that didn't fit, and losing track of who I'd already contacted.",
        "I didn't want a bot that applies to everything. I wanted assistants that do the boring parts while I keep the judgment.",
      ],
      flow: [
        { label: "Collect", tool: "n8n", detail: "New posts are pulled from OnlineJobs.ph first, then Indeed and LinkedIn. Duplicates are dropped." },
        { label: "Score", tool: "AI agent", detail: "Each post is scored against my skills, pay floor, and the roles I'm targeting." },
        { label: "Shortlist", tool: "n8n", detail: "Only posts above my threshold move forward, with the reason they matched." },
        { label: "Draft", tool: "AI agent", detail: "A tailored message and the matching resume are prepared for each shortlisted post." },
        { label: "Decide", tool: "Me", detail: "I review every draft. Nothing is sent without my approval." },
      ],
      execution: [
        { title: "Rules, not vibes", detail: "My skills, pay floor, and must-haves are written down as data, so the scoring stays consistent from day to day." },
        { title: "Honest by design", detail: "If a post needs a tool I haven't used, the draft says so instead of pretending." },
        { title: "Human in charge", detail: "The agents assist. The criteria, the final edit, and the send button are mine." },
      ],
      outcomes: [
        { label: "Status", value: "In use for my own search" },
        { label: "Boards covered", value: "OnlineJobs.ph first, then Indeed and LinkedIn" },
        { label: "Next", value: "Weekly report of matches and replies" },
      ],
    },
  },
  {
    slug: "ui-ux-brand-graphics",
    title: "UI/UX & Brand Graphics Collection",
    stageWord: "Design",
    bottleneck: "Interfaces that looked fine but made people hunt for the next step.",
    outcome: "Redesigns, small design systems, and brand graphics built on a strict type scale.",
    stack: ["Figma", "Design systems", "Typography"],
    order: { all: 5, automation: 5, fullstack: 5, design: 1 },
    teardown: {
      summary: "Interface redesigns, small design systems, and brand assets, all built on a strict type scale and checked against real tasks.",
      role: "UI/UX and graphic designer",
      year: "2023 to 2026",
      bottleneck: [
        "A lot of the screens I've worked on looked polished but still made people stop and search. Too many things had the same weight, so nothing told the eye where to go first.",
        "Support taught me to watch where people get stuck. Design is where I get to fix it before the ticket gets filed.",
      ],
      flow: [
        { label: "Audit", tool: "Screenshots + notes", detail: "List the tasks people come to do and mark where they hesitate." },
        { label: "Hierarchy", tool: "Figma", detail: "Set a type scale and spacing system before touching colour." },
        { label: "Components", tool: "Design system", detail: "Build the repeated parts once, with their states." },
        { label: "Redesign", tool: "Figma", detail: "Rework the key screens with the system and check contrast." },
        { label: "Handoff", tool: "Specs", detail: "Hand developers tokens and measurements, not guesses." },
      ],
      execution: [
        { title: "Type first", detail: "Size, weight, and spacing do most of the work. Colour comes last." },
        { title: "Accessible by default", detail: "Text contrast and focus states are checked in the design file, not after launch." },
        { title: "Built to hand off", detail: "Every component maps to something a developer can build without asking." },
      ],
      outcomes: [
        { label: "Status", value: "Ongoing collection" },
        { label: "This site", value: "Designed and built on the same rules" },
        { label: "Next", value: "Gallery images and short write-ups" },
      ],
    },
  },
  {
    slug: "playvault-game-store",
    title: "PlayVault Pre-owned Game Store",
    stageWord: "Shop",
    bottleneck: "Order alerts only fired from my own browser, so real buyers could check out and I would never hear about it.",
    outcome: "A rebuilt shop with photo-true listings, filters that count results, and order alerts sent from the server.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Discord webhooks", "Python", "Vercel"],
    order: { all: 2.5, automation: 6, fullstack: 1.5, design: 1.5 },
    media: {
      mp4: "/work/playvault-game-store/playvault-case-open-16x9.mp4",
      webm: "/work/playvault-game-store/playvault-case-open-16x9.webm",
      poster: "/work/playvault-game-store/playvault-case-open-16x9-poster.webp",
      label: "A PlayVault case opens and the disc lifts out",
      caption: "Motion study: the PlayVault case, rendered in code with three.js. No game art or console branding.",
    },
    teardown: {
      summary:
        "My own small shop for pre-owned console game discs in Metro Manila. I rebuilt it from a static page into a typed store where every listing is a photo of the actual copy, buyers can narrow 16 discs down in a few taps, and each order reaches me the moment it is placed.",
      role: "Solo project, my own shop, designed and built by me",
      year: "2026",
      bottleneck: [
        "The first version was a static page. Checkout worked for the buyer, but the order alert read its webhook from the browser's local storage, which only existed on my own laptop. A real buyer could pay and I would not get a ping.",
        "The photos were straight off my phone: tilted, with desks and hands in the frame. Filters were basic, so a buyer on a phone had to scroll everything to find a disc that fit their console and budget.",
      ],
      flow: [
        { label: "Inventory", tool: "TypeScript data file", detail: "Each disc has its platform, region, languages, condition notes, price, and status (available, reserved, sold) in one typed list." },
        { label: "Photos", tool: "Python + OpenCV", detail: "A script cuts each case out of the phone shot, squares up the perspective, and exports sharp WebP in two sizes." },
        { label: "Browse", tool: "Next.js + URL filters", detail: "Platform, genre, price, what's in the box, preview clip, and stock filters live in the URL, with a live count beside every option." },
        { label: "Checkout", tool: "GCash + route handler", detail: "The buyer picks a courier, pays by GCash, and enters the 13-digit reference. The server recomputes the total from its own prices." },
        { label: "Alert", tool: "Discord webhook", detail: "The server posts the order to my Discord, so the alert fires no matter whose device placed it." },
      ],
      execution: [
        { title: "Alerts that leave the browser", detail: "The webhook moved to a server environment variable. The buyer's browser never sees it and can't change the price it reports." },
        { title: "Photos of the actual copy", detail: "47 straightened photos (front, back, open case) so buyers judge the real disc they get, not a stock cover." },
        { title: "Filters with live counts", detail: "Every option shows how many discs it would leave before you tap it, and empty genres switch off." },
        { title: "Phone first", detail: "Filters open in a bottom sheet, tap targets are 44px, and hover photos only load when a pointer actually hovers." },
        { title: "Honest labels on video", detail: "Gameplay-style clips I made with Google Flow are marked as AI previews, not footage from the disc." },
      ],
      outcomes: [
        { label: "Status", value: "Rebuilt, in preview before replacing the live shop" },
        { label: "Mobile performance (Lighthouse)", value: "86, up from 62 on the first build" },
        { label: "Desktop performance (Lighthouse)", value: "99 home, 98 product page" },
        { label: "Accessibility, best practices, SEO", value: "100 each" },
      ],
    },
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
