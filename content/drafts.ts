import type { Project } from "@/lib/types";

/**
 * Unlisted case studies. They build at /work/<slug> so they can be previewed, but they are not in the
 * home list, the lens order, the "next project" loop or the sitemap, and they are marked noindex.
 * Move an entry into projects.ts to publish it.
 */
export const draftProjects: Project[] = [
  {
    slug: "job-finder",
    title: "Job Finder: a private desk for my own job search",
    stageWord: "Find",
    bottleneck:
      "Remote roles are spread across several boards, scam posts sit next to real ones, and every application needs the same documents rewritten.",
    outcome: "One signed-in page that pulls live listings, filters out the obvious junk, ranks the rest against my profile and drafts the paperwork.",
    stack: ["JavaScript", "Vercel Functions", "HTML", "CSS", "PDF export"],
    order: { all: 99, automation: 99, fullstack: 99, design: 99 },
    estimator: { task: "Checking job boards and tailoring an application", runsPerWeek: 15, minutesPerRun: 20, people: 1, coverage: 50 },
    teardown: {
      summary:
        "A small private app I use for my own job search. It pulls listings from free job feeds, drops the ones that look like scams or don't fit where I live, ranks what's left against my profile, and drafts a resume and cover letter I can edit. It never applies for me.",
      role: "Solo project, designed and built by me",
      year: "2026",
      bottleneck: [
        "Every morning meant the same loop: open four or five job sites, scroll past the same reposts, skip the listings that only hire from one country, and squint at the ones that feel like a scam.",
        "Then the good ones still needed a tailored resume and cover letter. The facts never changed, but I was retyping them every time.",
      ],
      flow: [
        { label: "Pull", tool: "Vercel Function", detail: "A server route fetches fresh listings from free public feeds: Remotive, Jobicy, Himalayas and Arbeitnow." },
        { label: "Filter", tool: "Rules", detail: "Listings with scam phrases, or that only hire outside the Philippines, are dropped before I see them." },
        { label: "Rank", tool: "Keyword scoring", detail: "What's left is scored against the skills on my profile, so the closest matches sit at the top." },
        { label: "Prepare", tool: "Templates + PDF", detail: "Pick a listing and it drafts a resume and cover letter from my real work history, ready to edit and download." },
        { label: "Lock", tool: "Passcode + signed cookie", detail: "The whole app sits behind a passcode. The listings API checks the session on the server too, not just the screen." },
      ],
      execution: [
        { title: "It finds, I apply", detail: "Most job boards ban automated applications, and a bot applying in my name is a bad first impression anyway. The app stops at a draft." },
        { title: "Only real listings", detail: "A review pass removed placeholder cards that looked like jobs with salaries and match scores but were only search links. Everything shown now comes from a live feed." },
        { title: "Labels that don't oversell", detail: "\"Pay not listed\" when a listing has no pay, and \"Basic checks passed\" instead of \"Verified\". The app can't verify an employer, so it doesn't claim to." },
        { title: "Locked on the server", detail: "Sign-in needs two secrets kept in Vercel settings and refuses to run without them. Five wrong tries lock it, and job data is never cached where someone else could see it." },
        { title: "Safe with strange titles", detail: "Listing titles from the feeds are shown as plain text, so a title with a quote mark or a bit of HTML can't break the page or run anything." },
      ],
      outcomes: [
        { label: "Status", value: "Being rebuilt as its own private app" },
        { label: "Automated tests", value: "7, covering sign-in and listings" },
        { label: "Next", value: "Daily use against the live feeds" },
      ],
    },
  },
];
