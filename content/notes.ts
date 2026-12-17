/**
 * Field notes: short write-ups of things I learned building the projects on this site.
 * Every fact here already appears in that project's teardown (content/projects.ts). No new numbers.
 */
export interface NoteBlock {
  heading?: string;
  paras: string[];
}

export interface Note {
  slug: string;
  title: string;
  summary: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** Slug of the related teardown in content/projects.ts. */
  project: string;
  minutes: number;
  body: NoteBlock[];
}

export const notes: Note[] = [
  {
    slug: "most-agent-runs-failed",
    title: "92% of my agent runs failed. The code was fine.",
    summary: "What a boring cron report taught me about measuring AI agents, and why the fix was a budget, not a bug.",
    date: "2026-12-17",
    project: "paios-agent-ops",
    minutes: 3,
    body: [
      {
        paras: [
          "I run ten scheduled agent jobs on my own setup: a coordinator, seven specialists, a health check and a security audit. They wake up on their own, do their piece, and write the results into an Obsidian vault.",
          "For a while it looked busy. Notes appeared, logs grew. Then I pulled a plain report of every scheduled run since September 15th. 601 runs. 7.8% completed.",
        ],
      },
      {
        heading: "Looking busy isn't the same as working",
        paras: [
          "My first guess was a bug. It wasn't. Almost every failure came from the same place: free-tier model quotas running out partway through a job. The agents were fine. The budget wasn't.",
          "That's the part I keep coming back to. Without the report, I'd have spent a week rewriting code that worked, because activity felt like progress.",
        ],
      },
      {
        heading: "What I changed",
        paras: [
          "The report is now part of the system, not a one-off. Every push also runs 85 tests, a vault link check and a full-history secret scan, so I find out when something breaks instead of when I happen to look.",
          "Tests and a review caught 15 real bugs along the way, including an audit log whose verify step could never pass and a sandbox that gave agents full network access. Each fix has a test now.",
        ],
      },
      {
        heading: "The takeaway for a team",
        paras: [
          "If you run automations, count finished runs, not started ones. It's a five-minute report, and it tells you whether the problem is your code, your vendor or your bill.",
        ],
      },
    ],
  },
  {
    slug: "order-alert-only-on-my-laptop",
    title: "The order alert that only worked on my laptop",
    summary: "My shop's checkout worked for buyers, but the alert lived in my browser. A real order could arrive and I'd never know.",
    date: "2026-12-17",
    project: "playvault-game-store",
    minutes: 3,
    body: [
      {
        paras: [
          "PlayVault is my own small shop for pre-owned game discs in Metro Manila. The first version was a static page, and on my laptop everything worked: add to cart, check out, and a Discord ping lands a second later.",
          "Then I looked at where that ping came from. The webhook address was read from the browser's local storage, which only existed on my laptop. On a buyer's phone there was nothing there. They could pay and I'd hear nothing.",
        ],
      },
      {
        heading: "Why it hid so well",
        paras: [
          "Every test I ran was on my own device, so every test passed. The bug only existed for the people it mattered to. It's the most common kind of support ticket I used to see: works on my machine, broken for the customer.",
        ],
      },
      {
        heading: "The fix",
        paras: [
          "The alert moved to the server. The webhook now lives in a server environment variable that the browser never sees, and the server sends the Discord message whoever places the order.",
          "While I was there, I stopped trusting the browser with money. The server recomputes the order total from its own price list, so a buyer can't change what the alert says they paid.",
        ],
      },
      {
        heading: "The takeaway for a team",
        paras: [
          "If an alert matters, test it from a device that isn't yours. And anything a customer's browser sends you, including the price, is a suggestion until the server checks it.",
        ],
      },
    ],
  },
  {
    slug: "store-time-in-utc",
    title: "Store the time in UTC. Show it in theirs.",
    summary: "A booking made from Manila and read from New York should say the right hour for both. Here's the rule that makes it boring.",
    date: "2026-12-17",
    project: "ai-appointment-assistant",
    minutes: 2,
    body: [
      {
        paras: [
          "Booking one appointment used to take a string of messages: which service, which day, is 3pm free, and then the worst one, which 3pm? When the client and the team aren't in the same timezone, that last question is where bookings go wrong.",
        ],
      },
      {
        heading: "One rule",
        paras: [
          "In my appointment assistant, every time is stored in UTC. Nothing else. When someone looks at a booking, it's converted to their own local time on the way out.",
          "That means the database never has to know where anyone is. A booking made from Manila and opened in New York shows the right hour for both people, without either of them doing maths.",
        ],
      },
      {
        heading: "Check twice",
        paras: [
          "The other half is availability. The slot is checked when the client picks it and again right before the booking is saved, so two people can't grab the same time in the gap between.",
          "Then the team hears about it three ways at once: Discord, email and an in-app notice. If one gets missed, another catches it.",
        ],
      },
      {
        heading: "The takeaway for a team",
        paras: [
          "If your team and clients are spread across timezones, decide where time is stored before you build anything else. Fixing it later means checking every booking you've ever saved.",
        ],
      },
    ],
  },
];

export function getNote(slug: string) {
  return notes.find((n) => n.slug === slug);
}
