/**
 * Shadeline Lead Desk is the back office of a fictional company. Every name, number, time and message here is sample data
 * for a concept project. Nothing is sent: the "automation" runs in the browser to show how the real one would behave.
 */
import { SYMPTOMS, type SymptomId } from "@/components/lab/shadeline/data";

export type Stage = "missed" | "texted" | "talking" | "booked";
export type Source = "call" | "web";
export type Msg = { from: "desk" | "lead"; text: string; at: number };
export type Step = { label: string; at: number };

export type Lead = {
  id: string;
  name: string;
  source: Source;
  symptom: SymptomId;
  urgency: number;
  zip: string;
  stage: Stage;
  firstAt: number;
  textedAt?: number;
  bookedWindow?: string;
  messages: Msg[];
  steps: Step[];
  ref?: string;
  sample: boolean;
};

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "missed", label: "Missed", hint: "Nobody picked up" },
  { id: "texted", label: "Texted back", hint: "Automatic reply sent" },
  { id: "talking", label: "Talking", hint: "They wrote back" },
  { id: "booked", label: "Booked", hint: "Arrival window set" },
];

export const FLOW = [
  { id: "trigger", label: "Missed call", detail: "The phone system posts the caller's number to a webhook." },
  { id: "wait", label: "Wait 20 s", detail: "Gives the office a moment to call back first. If someone does, the flow stops." },
  { id: "text", label: "Text back", detail: "Sends the reply below from the business number, signed by a real person's first name." },
  { id: "log", label: "Log the lead", detail: "Adds a row to the lead sheet with the time, number and first reply." },
  { id: "ping", label: "Ping the team", detail: "Posts to the dispatch chat when the customer answers, so a human takes over." },
] as const;
export type FlowId = (typeof FLOW)[number]["id"];

export const symptomLabel = (id: SymptomId) => SYMPTOMS.find((s) => s.id === id)?.label ?? "Something else";
export const textBack = (first: string) =>
  `Hi ${first}, it's Dana at Shadeline Air. Sorry we missed your call! What's your AC doing? Reply here and we'll get a tech headed your way.`;

const REPLIES: Record<SymptomId, string> = {
  warm: "It's running but blowing warm air. House is at 84.",
  off: "Won't turn on at all. Thermostat screen is blank.",
  cycle: "It keeps clicking on and off every few minutes.",
  noise: "Making a loud rattling noise outside.",
  leak: "There's water dripping from the unit in the attic.",
  bill: "Our power bill doubled this month, can someone check it?",
};
export const replyFor = (s: SymptomId) => REPLIES[s];

const FIRST = ["Maria G.", "Devon R.", "Priya S.", "Luis M.", "Hannah K.", "Omar B.", "Grace T.", "Theo W.", "Rosa A.", "Kenji N."];
const ZIPS = ["85014", "85251", "85281", "85032", "85020", "85226"];
const SYMS: SymptomId[] = ["warm", "off", "cycle", "noise", "leak", "bill"];
const WINDOWS = ["Today 2 to 4 PM", "Today 4 to 6 PM", "Tomorrow 8 to 10 AM", "Tomorrow 10 AM to 12 PM"];

let n = 0;
export const newId = () => `L-${Date.now().toString(36).slice(-4).toUpperCase()}${n++}`;
export const pick = <T,>(a: readonly T[], i: number) => a[((i % a.length) + a.length) % a.length];
export const randomCaller = (i: number) => ({ name: pick(FIRST, i * 3 + 1), zip: pick(ZIPS, i), symptom: pick(SYMS, i * 5 + 2) });
export const windowFor = (i: number) => pick(WINDOWS, i);

/** A believable morning on the board. All sample data; minutes are relative to when the page opened. */
export function seed(now: number): Lead[] {
  const m = 60_000;
  const mk = (i: number, stage: Stage, agoMin: number, textedAfterSec: number | null, extra: Partial<Lead> = {}): Lead => {
    const c = randomCaller(i);
    const first = c.name.split(" ")[0];
    const firstAt = now - agoMin * m;
    const textedAt = textedAfterSec == null ? undefined : firstAt + textedAfterSec * 1000;
    const msgs: Msg[] = [];
    if (textedAt) msgs.push({ from: "desk", text: textBack(first), at: textedAt });
    if (stage === "talking" || stage === "booked") msgs.push({ from: "lead", text: replyFor(c.symptom), at: firstAt + 4 * m });
    if (stage === "booked") msgs.push({ from: "desk", text: `Thanks ${first}. A tech can be there ${windowFor(i).toLowerCase()}. Does that work?`, at: firstAt + 6 * m }, { from: "lead", text: "Yes please!", at: firstAt + 7 * m });
    const steps: Step[] = [{ label: "Missed call", at: firstAt }];
    if (textedAt) steps.push({ label: "Text sent", at: textedAt }, { label: "Logged to lead sheet", at: textedAt + 1000 });
    if (stage === "talking" || stage === "booked") steps.push({ label: "Customer replied, team pinged", at: firstAt + 4 * m });
    if (stage === "booked") steps.push({ label: "Window booked", at: firstAt + 7 * m });
    return { id: `S-${i}`, name: c.name, source: "call", symptom: c.symptom, urgency: SYMPTOMS.find((s) => s.id === c.symptom)?.urgency ?? 3, zip: c.zip, stage, firstAt, textedAt, bookedWindow: stage === "booked" ? windowFor(i) : undefined, messages: msgs, steps, sample: true, ...extra };
  };
  return [mk(0, "booked", 142, 21), mk(1, "booked", 96, 24), mk(2, "talking", 51, 20), mk(3, "texted", 18, 22), mk(4, "texted", 7, 20), mk(5, "missed", 0.2, null)];
}

/** Quotes booked on the Shadeline demo site in this browser, if any. */
export type WebQuote = { id: string; at: number; symptom: SymptomId; urgency: number; zip: string; name: string; window: string };
export function webLeads(): Lead[] {
  try {
    const list = JSON.parse(localStorage.getItem("shadeline.leads") || "[]") as WebQuote[];
    return list.slice(-6).map((q) => ({
      id: q.id, ref: q.id, name: q.name.split(/\s+/).map((p, i) => (i === 0 ? p : p[0] + ".")).join(" ") || "Website visitor",
      source: "web" as const, symptom: q.symptom, urgency: q.urgency, zip: q.zip, stage: "booked" as const, firstAt: q.at,
      bookedWindow: q.window, messages: [{ from: "desk" as const, text: `Hi ${q.name.split(/\s+/)[0]}, it's Dana at Shadeline Air. Got your request for ${q.window}. We'll text when the tech is on the way.`, at: q.at + 15_000 }],
      steps: [{ label: "Quote form sent", at: q.at }, { label: "Confirmation text sent", at: q.at + 15_000 }, { label: "Logged to lead sheet", at: q.at + 16_000 }], sample: false,
    }));
  } catch {
    return [];
  }
}

export const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const ago = (t: number, now: number) => {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
};
export const dur = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
