import type { Project } from "@/lib/types";

// Teardown details are drafted from the project descriptions.
// Every [CONFIRM] is a guess to check. Every [ADD VERIFIED METRIC] needs a real number.
export const projects: Project[] = [
  {
    slug: "skyland-real-estate",
    title: "Philippine Skyland Real Estate Platform",
    bottleneck: "Property listings were hard to filter and messy to keep updated on mobile.",
    outcome: "Fast filtered search on structured listing data. [ADD VERIFIED METRIC]",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Vercel"],
    order: { all: 1, automation: 3, fullstack: 1, design: 2 },
    teardown: {
      summary: "A property listing and search app with typed data from the database to the page, built to stay fast on a phone.",
      role: "Full-stack developer and designer [CONFIRM]",
      year: "[CONFIRM year]",
      bottleneck: [
        "Listings lived in different formats, so the same property could show up with different prices, sizes, or locations. Buyers browsing on their phones had to scroll through everything because filtering was slow or missing.",
        "The fix had to start with the data. A nice search bar doesn't help if the records underneath don't agree with each other.",
      ],
      flow: [
        { label: "Listing entry", tool: "Next.js form", detail: "Agents add a property through a validated form, so required fields can't be skipped." },
        { label: "Structured storage", tool: "Prisma + PostgreSQL", detail: "One schema for properties, locations, and media. Prices and areas are stored as numbers, not text." },
        { label: "Filtered queries", tool: "Server components", detail: "Price, location, and property type filters run on the server and return only what matches." },
        { label: "Search page", tool: "App Router", detail: "Filters live in the URL, so a search can be bookmarked or shared." },
        { label: "Deploy", tool: "Vercel", detail: "Preview builds for every change, production on merge. [CONFIRM]" },
      ],
      execution: [
        { title: "Typed end to end", detail: "Prisma generates the types, so a schema change shows up as a TypeScript error before it shows up as a bug." },
        { title: "Filters in the URL", detail: "Back and forward buttons work, and a buyer can send a filtered search to someone else." },
        { title: "Mobile first", detail: "Filters sit in a drawer on small screens and the list stays readable at 390px. [CONFIRM]" },
        { title: "Images that don't block", detail: "next/image serves sized images, so listing photos don't hold up the page." },
      ],
      outcomes: [
        { label: "Search response time", value: "[ADD VERIFIED METRIC]" },
        { label: "Listings in the database", value: "[ADD VERIFIED METRIC]" },
        { label: "Mobile Lighthouse score", value: "[ADD VERIFIED METRIC]" },
      ],
    },
  },
  {
    slug: "ai-appointment-assistant",
    title: "AI Appointment Assistant",
    bottleneck: "Booking took several back-and-forth messages before anything hit the calendar.",
    outcome: "Intake and scheduling run without a person in the loop. [ADD VERIFIED METRIC]",
    stack: ["n8n", "AI Agents", "Webhooks", "Calendar API"],
    order: { all: 2, automation: 1, fullstack: 3, design: 3 },
    teardown: {
      summary: "A scheduling workflow where an AI step reads the request, checks the calendar, books the slot, and sends the confirmation.",
      role: "Automation builder [CONFIRM]",
      year: "[CONFIRM year]",
      bottleneck: [
        "Booking one appointment took a string of messages: what service, which day, is 3pm free, okay how about 4pm. Someone had to sit in the inbox and check the calendar by hand for every request.",
        "Most of those messages follow the same pattern, which makes them a good fit for automation.",
      ],
      flow: [
        { label: "Incoming request", tool: "Webhook", detail: "A message from the booking channel starts the workflow. [CONFIRM channel]" },
        { label: "Intent and details", tool: "AI agent", detail: "The AI step pulls out the service, preferred times, and contact details as structured fields." },
        { label: "Availability check", tool: "n8n + Calendar API", detail: "The workflow looks up open slots that match the request." },
        { label: "Booking", tool: "Calendar API", detail: "The chosen slot is booked and the event is created with the customer's details." },
        { label: "Confirmation and reminder", tool: "Notifications", detail: "The customer gets a confirmation now and a reminder before the appointment. [CONFIRM timing]" },
      ],
      execution: [
        { title: "Structured AI output", detail: "The AI returns fixed fields, not free text, so later steps never have to guess what it meant." },
        { title: "Human fallback", detail: "If a request is unclear, it goes to a person instead of being booked wrong. [CONFIRM]" },
        { title: "No double booking", detail: "Availability is checked again right before the booking step, so two people can't grab the same slot." },
      ],
      outcomes: [
        { label: "Messages per booking, before and after", value: "[ADD VERIFIED METRIC]" },
        { label: "Time from request to confirmed booking", value: "[ADD VERIFIED METRIC]" },
        { label: "No-show rate after reminders", value: "[ADD VERIFIED METRIC]" },
      ],
    },
  },
  {
    slug: "job-locator-system",
    title: "Automated Job-Locator & Application System",
    bottleneck: "Finding relevant postings and tracking outreach ate hours every week.",
    outcome: "Matched postings and outreach land in one pipeline. [ADD VERIFIED METRIC]",
    stack: ["Make", "Zapier", "Grok AI", "TypeScript"],
    order: { all: 3, automation: 2, fullstack: 2, design: 4 },
    teardown: {
      summary: "My own workflow that finds postings, scores them against my skills, and keeps every application and follow-up in one place.",
      role: "Designer and builder (personal project)",
      year: "[CONFIRM year]",
      bottleneck: [
        "Job hunting meant opening the same boards every day, reading postings that didn't fit, and losing track of who I'd already contacted.",
        "I wanted to spend that time on the applications that mattered, so I built the system I wished I had.",
      ],
      flow: [
        { label: "Scheduled run", tool: "Make", detail: "A daily trigger starts the search. [CONFIRM schedule]" },
        { label: "Collect postings", tool: "Job board feeds", detail: "New postings are pulled in and duplicates are dropped by URL. [CONFIRM sources]" },
        { label: "Score the match", tool: "Grok AI", detail: "Each posting is scored against a structured profile of my skills and the roles I want." },
        { label: "Track", tool: "Tracker [CONFIRM tool]", detail: "Good matches land in one tracker with status, links, and dates." },
        { label: "Outreach", tool: "Zapier", detail: "Draft messages and follow-up reminders are created. I review every draft before it's sent." },
      ],
      execution: [
        { title: "Profile as data", detail: "My skills and target roles are stored as structured data, so the scoring stays consistent from day to day." },
        { title: "I stay in the loop", detail: "Nothing gets sent automatically. The system drafts, and I decide." },
        { title: "One source of truth", detail: "Every application has one row, so follow-ups don't slip." },
      ],
      outcomes: [
        { label: "Postings screened per week", value: "[ADD VERIFIED METRIC]" },
        { label: "Hours spent searching, before and after", value: "[ADD VERIFIED METRIC]" },
        { label: "Applications tracked", value: "[ADD VERIFIED METRIC]" },
      ],
    },
  },
  {
    slug: "ui-ux-brand-graphics",
    title: "UI/UX & Brand Graphics Collection",
    bottleneck: "Interfaces that looked fine but made people hunt for the next step.",
    outcome: "Redesigns and systems with clear hierarchy. [ADD VERIFIED METRIC]",
    stack: ["Figma", "Design systems", "Typography"],
    order: { all: 4, automation: 4, fullstack: 4, design: 1 },
    teardown: {
      summary: "Interface redesigns, small design systems, and brand assets, all built on a strict type scale and tested against real tasks.",
      role: "UI/UX and graphic designer",
      year: "[CONFIRM years]",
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
        { label: "Task completion, before and after", value: "[ADD VERIFIED METRIC]" },
        { label: "Screens redesigned", value: "[ADD VERIFIED METRIC]" },
        { label: "Components in the system", value: "[ADD VERIFIED METRIC]" },
      ],
    },
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
