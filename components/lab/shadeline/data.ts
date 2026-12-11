/** Shadeline Air Co. is a fictional company. Every price, time and range here is sample data for a concept project. */

export const PHONE = { display: "(602) 555-0147", href: "tel:+16025550147" };

export type SymptomId = "warm" | "off" | "cycle" | "noise" | "leak" | "bill";

export type Symptom = {
  id: SymptomId;
  label: string;
  cause: string;
  why: string;
  checkFirst: string;
  urgency: 1 | 2 | 3 | 4 | 5;
  range: [number, number];
};

export const SYMPTOMS: Symptom[] = [
  {
    id: "warm",
    label: "Blowing warm air",
    cause: "Low refrigerant or a failed capacitor",
    why: "Warm air with the fan running usually means the outdoor unit isn't cooling. A capacitor is a quick swap. A refrigerant leak takes longer to find.",
    checkFirst: "Make sure the thermostat says COOL, not FAN or AUTO-HEAT.",
    urgency: 4,
    range: [180, 420],
  },
  {
    id: "off",
    label: "Won't turn on",
    cause: "A tripped breaker, a blown fuse or a dead thermostat",
    why: "When nothing happens at all, power is the first suspect. If the breaker trips again right away, leave it off and let a tech find out why.",
    checkFirst: "Check the breaker labeled AC or CONDENSER, and the thermostat batteries.",
    urgency: 5,
    range: [120, 380],
  },
  {
    id: "cycle",
    label: "Turns on and off a lot",
    cause: "A clogged filter, a low charge or an oversized system",
    why: "Short cycling wears the compressor out. A dirty filter is the cheap answer. A system that's too big for the house is the expensive one.",
    checkFirst: "Hold the filter up to a light. If you can't see through it, swap it.",
    urgency: 3,
    range: [95, 350],
  },
  {
    id: "noise",
    label: "Loud buzzing or grinding",
    cause: "A failing fan motor, a loose part or an electrical fault",
    why: "Grinding is usually a motor bearing. Buzzing can be electrical. Both get worse quickly once they start.",
    checkFirst: "Turn the system off at the thermostat until a tech has looked at it.",
    urgency: 4,
    range: [150, 480],
  },
  {
    id: "leak",
    label: "Water near the unit",
    cause: "A clogged condensate drain or a frozen coil",
    why: "Your AC pulls water out of the air. When the drain line clogs, that water ends up on the floor, sometimes inside a ceiling.",
    checkFirst: "Look for ice on the copper line outside. If you see any, switch to FAN only for an hour.",
    urgency: 3,
    range: [90, 260],
  },
  {
    id: "bill",
    label: "Power bill jumped",
    cause: "Dirty coils, leaky ducts or an aging system",
    why: "A system that runs longer to do the same job shows up on the bill first. A tune-up finds most of the easy fixes.",
    checkFirst: "Compare this month to the same month last year, not to last month.",
    urgency: 2,
    range: [89, 220],
  },
];

export const getSymptom = (id: string | null | undefined) => SYMPTOMS.find((s) => s.id === id);

export const URGENCY_LABEL: Record<Symptom["urgency"], string> = {
  1: "Whenever it suits you",
  2: "This week",
  3: "In the next 2 days",
  4: "Book today",
  5: "Book today, it's urgent",
};

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export type Service = {
  slug: "ac-repair" | "new-systems" | "tune-ups";
  number: string;
  title: string;
  short: string;
  link: string;
  hero: string;
  lede: string;
  included: string[];
  prices: { item: string; range: string }[];
  faq: { q: string; a: string }[];
};

export const SERVICES: Service[] = [
  {
    slug: "ac-repair",
    number: "01",
    title: "AC repair",
    short: "Diagnose, fix and test the whole system, usually the same day.",
    link: "See repair pricing",
    hero: "Fixed today, explained in plain words.",
    lede: "Your tech finds the cause, shows you the part, and tells you the price before touching a tool.",
    included: [
      "A full system check, not just the part that failed",
      "A written price before any work starts",
      "No diagnosis fee when you go ahead with the repair",
      "A text when your tech is 20 minutes out",
    ],
    prices: [
      { item: "Capacitor replacement", range: "$180–$260" },
      { item: "Contactor replacement", range: "$150–$240" },
      { item: "Condensate drain clear", range: "$90–$160" },
      { item: "Refrigerant leak search", range: "$250–$420" },
    ],
    faq: [
      { q: "Do you charge to come out?", a: "There's a diagnosis fee, and it's waived when you go ahead with the repair. In this concept it's shown as sample pricing." },
      { q: "Can you come today?", a: "On most summer days the first open window is the same afternoon. The quote form shows real windows before you book." },
    ],
  },
  {
    slug: "new-systems",
    number: "02",
    title: "New systems",
    short: "Right-sized for your home, with a written comparison of 3 options.",
    link: "Compare systems",
    hero: "The right size, not the biggest box.",
    lede: "We measure the house first, then lay out three options side by side: price, efficiency and how long each one should last.",
    included: [
      "A load calculation for your actual house",
      "Three options in writing, from good to best",
      "Haul-away of the old unit",
      "A first-year tune-up included",
    ],
    prices: [
      { item: "3-ton split system, 15 SEER2", range: "$7,800–$9,400" },
      { item: "4-ton split system, 16 SEER2", range: "$9,200–$11,600" },
      { item: "Heat pump upgrade", range: "$10,500–$14,000" },
    ],
    faq: [
      { q: "Is bigger better in Phoenix?", a: "No. An oversized system cools fast, shuts off before it dries the air, and wears out sooner. The load calculation sets the size." },
      { q: "How long does an install take?", a: "Most swaps take one day. Ductwork changes can add a second day." },
    ],
  },
  {
    slug: "tune-ups",
    number: "03",
    title: "Tune-ups",
    short: "A 21-point check before the first 110° day, so summer starts quiet.",
    link: "Book a tune-up",
    hero: "Catch it in April, not in July.",
    lede: "A tune-up cleans the coils, tests the parts that fail first, and tells you what's wearing out before it quits on a 115° afternoon.",
    included: [
      "Coil clean and drain flush",
      "Capacitor and contactor tests",
      "Refrigerant pressure check",
      "A photo report sent by text",
    ],
    prices: [
      { item: "Single tune-up", range: "$89–$129" },
      { item: "Shade Club (2 a year)", range: "$19/month" },
    ],
    faq: [
      { q: "When should I book?", a: "March to May, before the heat. Summer slots go to breakdowns first." },
      { q: "Do I need to be home?", a: "Someone needs to let the tech reach the thermostat and the indoor unit. The visit takes about an hour." },
    ],
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);

/** Valley ZIPs start with 850, 852 or 853 (Phoenix, the East Valley and the West Valley). */
export const inServiceArea = (zip: string) => /^85[023]\d{2}$/.test(zip.trim());

export const CITIES = ["Phoenix", "Scottsdale", "Tempe", "Mesa", "Chandler", "Gilbert", "Glendale", "Peoria", "Paradise Valley", "Ahwatukee"];
