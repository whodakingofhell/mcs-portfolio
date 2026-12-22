/** The four services, each with a small working demo on the home page. All demo data is made up and labelled. */
export const servicesIntro = { name: "Services", headline: "Try what I build." } as const;

export const services = [
  {
    id: "automation",
    title: "AI automation",
    text: "Agents and workflows that read, sort and draft, then wait for a person before anything goes out.",
    tools: "n8n, Make, Zapier, AI agents, webhooks",
    hint: "Approve a reply. Scripted demo, sample messages.",
  },
  {
    id: "fullstack",
    title: "Full-stack apps",
    text: "Typed apps with real data behind them, from the schema to the deploy.",
    tools: "Next.js, TypeScript, PostgreSQL, Prisma",
    hint: "Change the type or the budget. Sample listings.",
  },
  {
    id: "systems",
    title: "Design systems",
    text: "Tokens and components decided once, so every screen after that is faster to build and easier to read.",
    tools: "Figma, design tokens, accessible components",
    hint: "Move a token and watch every part follow.",
  },
  {
    id: "threed",
    title: "Interactive 3D",
    text: "Scenes people can turn, built to stay light enough for a phone.",
    tools: "WebGL, Canvas, Blender",
    hint: "Drag to turn the lantern.",
  },
] as const;

export type ServiceId = (typeof services)[number]["id"];

/** Sample messages for the automation demo. */
export const triage = [
  {
    from: "Customer A",
    text: "Hi, I paid twice for the same order. Can you check?",
    steps: ["Topic: billing", "Order looked up: two payments, 40 seconds apart", "Policy: refund needs a person"],
    draft: "Thanks for flagging this. I can see both payments. I'm sending the second one back today, and you'll get an email when it's done.",
    done: "Refund queued. Reply sent. Logged.",
  },
  {
    from: "Customer B",
    text: "Is 3pm Thursday free? I'm in New York.",
    steps: ["Topic: booking", "3:00 PM New York is 4:00 AM Friday in Manila", "Slot is open"],
    draft: "3:00 PM Thursday, New York time, is open. I've held it for you. Reply yes and it's booked.",
    done: "Slot held. Reply sent. Team alerted.",
  },
  {
    from: "Customer C",
    text: "The export button does nothing on my phone.",
    steps: ["Topic: bug report", "Matches an open issue", "Priority: normal"],
    draft: "You found a real bug, thank you. It's on our list, and I'll write back here when the fix is live.",
    done: "Issue updated. Reply sent. Follow-up set.",
  },
] as const;

/** Sample listings for the full-stack demo. Prices are in millions of pesos and made up. */
export const listings = [
  { type: "House", place: "Hillside", beds: 3, price: 4.2 },
  { type: "Condo", place: "Bayfront", beds: 1, price: 2.9 },
  { type: "Lot", place: "Orchard Road", beds: 0, price: 0.9 },
  { type: "House", place: "Old Town", beds: 4, price: 7.8 },
  { type: "Condo", place: "North Tower", beds: 2, price: 5.4 },
  { type: "Lot", place: "River Bend", beds: 0, price: 1.8 },
  { type: "House", place: "Garden Row", beds: 2, price: 3.1 },
  { type: "Condo", place: "Station Square", beds: 1, price: 3.6 },
] as const;
