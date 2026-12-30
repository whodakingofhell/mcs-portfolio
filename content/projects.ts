import { draftProjects } from "./drafts";
import type { Project } from "@/lib/types";

// Facts confirmed by Mark on 2026-12-09. No invented numbers: outcomes show status until real metrics exist.
export const projects: Project[] = [
  {
    slug: "skyland-real-estate",
    title: "Philippine Skyland Real Estate Platform",
    bottleneck: "Property listings, appraisals, and deals usually live in scattered posts and spreadsheets. I wanted one typed place for all three.",
    outcome: "Live property search with type and budget filters, plus broker profiles and deal tracking.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Vercel"],
    teardown: {
      summary:
        "A property and appraisal platform, live as a portfolio demo called Skyland Homes: public listings with search, broker profiles, deal tracking, and appraisal work, all on one typed codebase.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "Listings usually live in different places and formats, so the same property could show up with different prices or sizes. Buyers on their phones had no quick way to narrow things down by type or budget.",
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
        { title: "Built for phones", detail: "Listings, filters, and contact details work on a small screen, where most buyers browse." },
        { title: "Rooms you can turn around in", detail: "Each tour is a set of 360 degree pictures. The next room loads before you walk in, so moving through the house doesn't stop to wait." },
        { title: "A reset form that keeps quiet", detail: "Ask for a new password and the answer is the same whether or not that email has an account, so nobody can use the form to find out who signed up. The link lasts one hour." },
      ],
      outcomes: [
        { label: "Status", value: "Live as a portfolio demo (Skyland Homes)" },
        { label: "What works today", value: "Search, type and budget filters, profiles, sign-in, map flyover" },
        { label: "Next", value: "Measured page-speed scores" },
      ],
    },
  },
  {
    slug: "ai-appointment-assistant",
    title: "AI Appointment Assistant",
    bottleneck: "Booking took several back-and-forth messages, and the team often found out late.",
    outcome: "Every request is checked on the server, a clashing time is refused, and the team hears about it on Discord.",
    stack: ["JavaScript", "Node.js", "Supabase (PostgreSQL)", "Discord webhooks", "Vercel"],
    estimator: { task: "Booking one appointment by message", runsPerWeek: 30, minutesPerRun: 6, people: 1, coverage: 80 },
    teardown: {
      summary:
        "A booking system that takes a request, checks it against the calendar and the rules of the day, saves it, and tells the team on Discord, so nobody has to chase anyone by message.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "Booking one appointment took a string of messages: what service, which day, is 3pm free. Every reply was a chance to get it wrong.",
        "And when a booking did come in, someone had to notice it. If they didn't check the inbox, the client waited.",
      ],
      flow: [
        { label: "Intake", tool: "Web form", detail: "The client picks a service, a date and a time. The form says it is Philippine time." },
        { label: "Check", tool: "Server validation", detail: "Required details, opening hours from 9 to 6, two hours of notice and a limit of 12 bookings a day are all checked on the server, not only in the browser." },
        { label: "Compare", tool: "Node.js", detail: "The new time is compared with every confirmed booking that day, including how long each one lasts." },
        { label: "Save", tool: "Supabase", detail: "The booking is stored in UTC with a reference number." },
        { label: "Alert the team", tool: "Discord", detail: "One booking sends one message with who, what and when." },
      ],
      execution: [
        { title: "Overlaps, not only matches", detail: "A 20 minute booking at 2:00 also blocks 2:10. The check compares start and end times, so a near miss is caught too." },
        { title: "Refusals are written down", detail: "Bookings, clashes and blocked floods go into an audit log, so there is a record of what was turned away and why." },
        { title: "One visitor can't flood it", detail: "Five bookings an hour from one address, then it says to wait." },
      ],
      outcomes: [
        { label: "Status", value: "Working build, being reworked" },
        { label: "What works today", value: "Intake, validation, clash check, Discord alert" },
        { label: "Next", value: "Cleaner booking screens and a public demo" },
      ],
    },
  },
  {
    slug: "paios-agent-ops",
    title: "PAIOS: How I Run My Own AI Agent Ops System",
    bottleneck: "Every AI tool started from zero, so I kept redoing research and losing context between chats.",
    outcome: "One shared vault, ten scheduled agent jobs, and tested guardrails that can audit or stop any of them.",
    stack: ["Hermes Agent", "Obsidian", "Python", "pytest", "GitHub Actions", "Docker"],
    estimator: { task: "Re-pasting background and redoing research for each AI chat", runsPerWeek: 10, minutesPerRun: 15, people: 1, coverage: 60 },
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
        { title: "An agent starts with nothing", detail: "Each one gets its own folder, its own secrets and no network until I list the sites it needs. A secret never shows up in the command, and a run that hangs is shut down." },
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
    slug: "ui-ux-brand-graphics",
    title: "UI/UX & Brand Graphics Collection",
    bottleneck: "Interfaces that looked fine but made people hunt for the next step.",
    outcome: "Redesigns, small design systems, and brand graphics built on a strict type scale.",
    stack: ["Figma", "Design systems", "Typography"],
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
        { label: "Where to see it", value: "The Design page, where every screen is a capture of something that runs" },
      ],
    },
  },
  {
    slug: "playvault-game-store",
    title: "PlayVault Pre-owned Game Store",
    bottleneck: "Order alerts only fired from my own browser, so real buyers could check out and I would never hear about it.",
    outcome: "A rebuilt shop with photo-true listings, filters that count results, and order alerts sent from the server.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "Discord webhooks", "Python", "Vercel"],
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
        { title: "Fake orders have a hard time", detail: "The order address only accepts the shop's own checkout page. It limits how often one visitor can order, caps the size of a message and looks up every price again itself." },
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
  {
    slug: "bground",
    title: "BGround: product photos without the clutter",
    bottleneck: "Cutting out product photos usually means paying per image, or handing your pictures to someone else's server.",
    outcome: "Drop a photo and the background goes, right in the browser. The picture never leaves your device.",
    stack: ["Next.js", "TypeScript", "ONNX", "WebAssembly", "Tailwind CSS", "Vitest"],
    estimator: { task: "Cutting out and resizing one product photo", runsPerWeek: 40, minutesPerRun: 6, people: 1, coverage: 70 },
    teardown: {
      summary: "A studio for product photos that runs in a browser tab. It removes the background, sets the product on a clean backdrop with a soft shadow, and exports the sizes a shop needs. The cutting happens on your own device, so there is no upload and no charge per picture.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "A seller with forty new items has forty photos taken on a bed or a kitchen table. Each one needs the background cut, a shadow added and three different sizes saved.",
        "The usual tools charge per image and need the photo uploaded first.",
      ],
      flow: [
        { label: "Drop", tool: "Browser", detail: "Drag in up to five photos, browse for them or paste one. File type and size are checked before anything runs." },
        { label: "Cut", tool: "ONNX model in WebAssembly", detail: "The model downloads once, then works on the photo inside the tab. If it can't load, a simpler edge cutter takes over." },
        { label: "Stage", tool: "Canvas", detail: "Pick a backdrop, padding, shadow and color grade, and compare before and after." },
        { label: "Export", tool: "Presets", detail: "Square for a marketplace, 4:5 for a carousel, 9:16 for a reel cover, wide for a banner, or the cutout on its own." },
      ],
      execution: [
        { title: "Private because of where it runs", detail: "The photo is never sent anywhere. That is how the tool is built, so nobody has to trust a promise about deleting uploads." },
        { title: "It checks its own cut", detail: "After the model runs, the studio counts how much of the picture turned clear and how much stayed solid. If the result makes no sense, it uses the simpler cutter." },
        { title: "It reads the file, not the name", detail: "A program renamed to .jpg is still a program. The first bytes are checked before a photo gets near the canvas." },
        { title: "Nothing to pay per picture", detail: "Your device does the work, so there is no server bill behind each cutout and no credits to run out of." },
        { title: "Accounts done carefully", detail: "Passwords are salted and hashed with scrypt, sessions sit in signed cookies, and sign-in is rate limited." },
        { title: "Short clips too", detail: "A second editor trims a clip to 30 seconds or less, adds a transition and a color grade, and exports it from the browser." },
      ],
      outcomes: [
        { label: "Status", value: "Live, free to try without an account" },
        { label: "Automated tests", value: "10, all passing" },
      ],
    },
  },
  {
    slug: "point-of-sale",
    title: "Point of sale and stock control",
    bottleneck: "Two cashiers ring up the last item in the same second. In a spreadsheet, both sales go through and the shelf is wrong for the rest of the day.",
    outcome: "One sale wins, the other is told there's none left, and the count is still right.",
    stack: ["Java 17", "Swing", "MySQL", "HikariCP", "JUnit", "Gradle"],
    estimator: { task: "Recounting stock and correcting the sheet", runsPerWeek: 7, minutesPerRun: 45, people: 2, coverage: 60 },
    teardown: {
      summary: "A desktop till and stockroom in one program. It sells, writes the receipt, orders from suppliers and keeps the count right, even when several tills are selling at once.",
      role: "Designed and built by me",
      year: "2026",
      bottleneck: [
        "A shop's count goes wrong quietly. Two tills sell the same last item, someone types yesterday's price, or a sale stops halfway and only some of it is saved.",
        "Nobody notices until the shelf is empty and the sheet still says three.",
      ],
      flow: [
        { label: "Ring up", tool: "Java Swing", detail: "The cashier adds items and takes the payment." },
        { label: "Lock", tool: "MySQL row lock", detail: "Each product row is held until the sale is finished, so no other till can sell the same unit." },
        { label: "Price", tool: "Database", detail: "The price and the 12% tax are worked out from the stored record. A price typed at the till is ignored." },
        { label: "Save", tool: "One transaction", detail: "The sale, the new count and the receipt are saved together or not at all." },
        { label: "Record", tool: "Audit log", detail: "Who sold what and when goes into a log." },
      ],
      execution: [
        { title: "I raced it against itself", detail: "I ran two cashiers at the same last item, 200 times. One sale went through every time, the other was refused every time, and the count ended at zero." },
        { title: "All of it or none of it", detail: "If anything fails halfway, the whole sale is undone. There is no half-saved receipt to clean up later." },
        { title: "It retries before it bothers anyone", detail: "When two sales block each other, it waits a moment and tries again, up to three times." },
        { title: "Money stays exact", detail: "Prices, tax and totals are kept as exact decimals, so centavos don't go missing over a thousand receipts." },
        { title: "Three kinds of user", detail: "Administrator, manager and cashier, with a lockout after repeated wrong passwords." },
      ],
      outcomes: [
        { label: "Status", value: "Working desktop app" },
        { label: "Automated tests", value: "100: 93 pass, 7 need a live MySQL server and were skipped in my last run" },
        { label: "The race", value: "200 rounds, 200 correct counts, on a test database" },
      ],
    },
  },
  {
    slug: "loom-light",
    title: "LOOM LIGHT: an interactive design studio",
    bottleneck: "A screenshot shows one version of a design. It can't show how a different print would look.",
    outcome: "Visitors can edit a garment and share a link that opens the same design.",
    stack: ["Blender", "WebGL", "Next.js", "TypeScript", "GSAP"],
    teardown: {
      summary: "I built a studio where you can change a shirt, try a website and lift the floors off a house. Bobbin, a small flying guide, takes you from the desk into a city at night.",
      role: "Design, 3D animation and web development",
      year: "2026",
      bottleneck: ["A client can ask for a blue shirt with stripes. Which blue? What colour should the stripes be?", "I wanted both people to see the same design while they talked about it."],
      flow: [
        { label: "Choose", tool: "Wardrobe", detail: "Slide along the rail to pick a garment." },
        { label: "Style", tool: "Colour and print", detail: "Change the fabric colours, pattern and artwork on the garment." },
        { label: "Share", tool: "Design link", detail: "Copy a link that records the choices without an account." },
        { label: "Reopen", tool: "Browser", detail: "Open it on a second device and keep editing from that version." },
      ],
      execution: [
        { title: "Two camera paths", detail: "I framed the Blender scenes separately for wide screens and phones so the studio sign and the desk stay in view." },
        { title: "A way around the flight", detail: "The Designs button opens the tools directly. Visitors who prefer less motion can work from still pictures." },
      ],
      outcomes: [
        { label: "Status", value: "Live" },
        { label: "Design tools", value: "Clothing, websites and homes" },
        { label: "Sharing", value: "A link to the garment" },
      ],
    },
  },
  {
    slug: "citadel",
    title: "Citadel: a guard that attacks itself",
    bottleneck: "A security tool can stop working without a sound, and you find out on the worst day.",
    outcome: "Citadel runs real attack tricks against itself and writes down which ones it stopped.",
    stack: ["Python", "SQLite", "Two-step sign-in", "Hash-chained log", "pytest"],
    teardown: {
      summary: "A private security guard for one computer. It checks what comes in, watches how people sign in, keeps a log that shows if anyone has edited it, and tests its own defences by attacking them. The code stays private.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "Most small setups have locks and no way to tell whether the locks still work.",
        "I wanted a guard that proves it is awake.",
      ],
      flow: [
        { label: "Inspect", tool: "Rules", detail: "Each request is read for known attack patterns and refused if one matches." },
        { label: "Verify", tool: "Sign-in", detail: "Passwords, a second step and a lockout. Sensitive actions ask for the second step again." },
        { label: "Record", tool: "Hash chain", detail: "Every log entry carries a fingerprint of the one before it, so a changed or missing line shows up." },
        { label: "Attack", tool: "Self-test", detail: "Fourteen checks run against the live parts, and the result goes into the same log." },
      ],
      execution: [
        { title: "The exam can't be talked out of", detail: "The self-test is plain code with fixed answers. Nothing an attacker sends can change the marks." },
        { title: "Least access by default", detail: "Someone who can only look can't change anything, and the tests check that too." },
        { title: "No record, no change", detail: "If the log can't be written, the guard stops accepting changes until it can. A quiet gap in the record is worse than a refused click." },
        { title: "A code works once", detail: "A sign-in code that was already used is refused, even while it would still be valid." },
        { title: "No secrets in the log", detail: "One of the fourteen checks looks for passwords in the log and fails if it finds one." },
      ],
      outcomes: [
        { label: "Status", value: "Working, private" },
        { label: "Automated tests", value: "74, all passing" },
        { label: "Self-test", value: "14 checks" },
      ],
    },
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug) ?? draftProjects.find((p) => p.slug === slug);
}

/** True for unlisted drafts (content/drafts.ts). */
export function isDraft(slug: string) {
  return draftProjects.some((p) => p.slug === slug);
}
