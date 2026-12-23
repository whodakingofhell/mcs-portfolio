/** The dares on the project pages: what the visitor is asked to break. The rules are in components/proof/rules.ts, the machines in components/proof/machines.ts. */
export type Dare = { kind: "till" | "log" | "day" | "file" | "price" | "code"; title: string; line: string };

export const dares: Record<string, Dare> = {
  "point-of-sale": { kind: "till", title: "Sell the last item twice", line: "Two tills, one item left on the shelf. Press both at once and see who gets it. Then take the lock off." },
  "paios-agent-ops": { kind: "log", title: "Change the record", line: "Six sample lines from an agent's log. Each is sealed together with the one before it. Edit any line, then check the log." },
  "ai-appointment-assistant": { kind: "day", title: "Book a taken time", line: "Three bookings are already on this sample day. Slide yours onto one of them, or stay past closing." },
  bground: { kind: "file", title: "Sneak a program in", line: "Rename a program to photo.jpg and most forms believe the name. This check reads the first bytes instead." },
  "playvault-game-store": { kind: "price", title: "Pay one peso", line: "Anyone can change a number on a web page. Set your own price for this sample disc and send the order." },
  citadel: { kind: "code", title: "Use the same code twice", line: "Sign in with this code. Then try it again while it still has time left." },
};

export const proofNote = "The same rule, running live in your browser. Sample data, and nothing you type is sent anywhere.";

export const sampleLog = [
  "07:00 coordinator planned the day",
  "07:02 architect opened a task",
  "07:15 qa ran the tests",
  "07:16 security read one file",
  "07:20 coach wrote a note",
  "07:30 health check passed",
] as const;

/** Minutes from midnight, and how long. */
export const sampleDay = [[600, 60], [780, 40], [930, 60]] as const;

export const samplePrice = 900;
