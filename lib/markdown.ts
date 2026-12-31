import { concepts, getConcept } from "@/content/concepts";
import { about, aboutPage, contact, hello, offers, work } from "@/content/home";
import { designGroups } from "@/content/gallery";
import { faq } from "@/content/faq";
import { labs } from "@/content/labs";
import { notes } from "@/content/notes";
import { getProject, projects } from "@/content/projects";
import { services } from "@/content/services";
import { site } from "@/content/site";
import type { Project } from "@/lib/types";

/**
 * The site as plain Markdown, made from the same content files as the pages, so the two can't disagree.
 * Used by /llms.txt, /llms-full.txt, every /<page>/index.md, the "ai" view and the sitemap.
 */
export interface MdPage {
  path: string;
  title: string;
  description: string;
  /** ISO date, only where the page has a real one. */
  date?: string;
  body: string;
}

const list = (xs: readonly string[]) => xs.map((x) => `- ${x}`).join("\n");
const link = (label: string, path: string) => `[${label}](${path})`;
const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n");

const contactMd = join(
  "## Contact",
  list([`Email: ${site.email}`, `GitHub: ${site.github}`, `LinkedIn: ${site.linkedin}`, `Contact form: ${site.url}/#contact`, "Based in the Philippines, UTC+8. Open to remote and local roles."]),
  "Resumes (PDF):",
  list(contact.resumes.map((r) => link(r.label, `/resume/${r.file}`))),
);

const ordered = [...work.order.map((s) => getProject(s)!), ...projects.filter((p) => !(work.order as readonly string[]).includes(p.slug))];

const home = join(
  `# ${site.name}`,
  `${site.role} in the Philippines.`,
  hello.promise,
  hello.text,
  "## Selected work",
  "These are my own products and systems, designed and built by me. They are not client projects.",
  ...ordered.map((p) => `### ${link(p.title, `/work/${p.slug}`)}\n\nProblem: ${p.bottleneck}\n\nResult: ${p.outcome}\n\nBuilt with: ${p.stack.join(", ")}`),
  contactMd,
);

const aboutMd = join(
  "# About Chester",
  ...about.entries.map((c) => `## ${c.word} (${c.kind})\n\n${c.senses.map((x, i) => `${i + 1}. ${x}`).join("\n")}`),
  "## Services",
  ...services.map((s) => `### ${s.title}\n\n${s.text}\n\nTools: ${s.tools}`),
  "## Ways to work together",
  ...offers.cards.map((c) => `### ${c.title}\n\n${c.text}\n\n${list(c.points)}`),
  "## Questions",
  ...faq.map((f) => `### ${f.q}\n\n${f.a}`),
  contactMd,
);

const caseMd = (p: Project) => {
  const t = p.teardown;
  return join(
    `# ${p.title}`,
    t.summary,
    list([`Role: ${t.role}`, `Year: ${t.year}`, `Built with: ${p.stack.join(", ")}`]),
    "## What was slow",
    ...t.bottleneck,
    "## How it works",
    t.flow.map((f, i) => `${i + 1}. ${f.label} (${f.tool}): ${f.detail}`).join("\n"),
    "## What I'd point out",
    ...t.execution.map((e) => `### ${e.title}\n\n${e.detail}`),
    "## Where it stands",
    list(t.outcomes.map((o) => `${o.label}: ${o.value}`)),
  );
};

export const pages: MdPage[] = [
  { path: "/", title: site.name, description: site.description, body: home },
  {
    path: "/films",
    title: "Product films",
    description: "Three original 3D product studies by Chester Santos.",
    body: "# Product films\n\nChester Santos designed three concept ads. Soft rose light follows a skincare tube, citrus reflections ripple behind a soda can and blue light sweeps across an energy drink. These are personal studies in lighting, camera movement and packaging.\n\n[Watch the films](/films) or [contact Chester](/#contact).",
  },
  { path: "/about", title: aboutPage.title, description: aboutPage.description, body: aboutMd },
  ...ordered.map((p) => ({ path: `/work/${p.slug}`, title: p.title, description: p.outcome, body: caseMd(p) })),
  {
    path: "/lab", title: "The Lab", description: "Games you can play and concept sites for made-up brands. None of it is client work.",
    body: join("# The Lab", "Two games you can play in the browser, and two sites for a brand I made up. None of it is client work, and every number inside is sample data.",
      ...concepts.map((c) => `## ${link(c.title, `/lab/${c.slug}`)}\n\n${c.summary}\n\n${list([`Kind: ${c.kind}`, `Skills: ${c.skills.join(", ")}`, `Demo: ${site.url}${c.demo}`])}`)),
  },
  ...labs.map((l) => {
    const c = getConcept(l.slug)!;
    return {
      path: `/lab/${l.slug}`, title: c.title, description: c.summary,
      body: join(`# ${c.title}`, "Concept project, not a client.", c.summary, list([`Brand: ${c.brand}`, `Skills: ${c.skills.join(", ")}`, `Demo: ${site.url}${c.demo}`]),
        ...l.blocks.map((b) => join(`## ${b.heading}`,
          "paras" in b && b.paras.join("\n\n"), "list" in b && list(b.list), "items" in b && b.items.map(([h, p]) => `### ${h}\n\n${p}`).join("\n\n"),
          "swatches" in b && list(b.swatches.map((s) => `${s.name} ${s.hex}: ${s.note}`)), "images" in b && list(b.images.map((i) => `Image: ${i.alt}`))))),
    };
  }),
  {
    path: "/design", title: "Design work", description: "Real screens designed and built by Mark Chester Santos.",
    body: join("# Screens that run", "Captures of things I designed and then built.", ...designGroups.map((g) => join(`## ${g.title}`, g.line, g.href && link("How it was made", g.href), list(g.screens.map((s) => s.alt))))),
  },
  {
    path: "/notes", title: "Field notes", description: "Short write-ups: what broke, why, and what I changed.",
    body: join("# Field notes", ...notes.map((n) => `## ${link(n.title, `/notes/${n.slug}`)}\n\n${n.summary}\n\nPublished ${n.date}`)),
  },
  ...notes.map((n) => ({
    path: `/notes/${n.slug}`, title: n.title, description: n.summary, date: n.date,
    body: join(`# ${n.title}`, n.summary, `Published ${n.date} by ${site.name}`, ...n.body.map((b) => join(b.heading && `## ${b.heading}`, ...b.paras))),
  })),
];

export const getPage = (path: string) => pages.find((p) => p.path === path);
export const mdUrl = (path: string) => `${path === "/" ? "" : path}/index.md`;

/** Root-relative links become full addresses, so the text still works after it is copied somewhere else. */
const absolute = (md: string) => md.replace(/\]\((\/[^)]*)\)/g, `](${site.url}$1)`);

export const pageMd = (p: MdPage) => `${absolute(p.body)}\n\n---\nSource: ${site.url}${p.path}\n`;

export function llmsTxt() {
  const row = (p: MdPage) => `- [${p.title}](${site.url}${mdUrl(p.path)}): ${p.description}`;
  const at = (prefix: string) => pages.filter((p) => p.path.startsWith(prefix)).map(row).join("\n");
  return join(
    `# ${site.name}`,
    `> ${site.role} in the Philippines. Open to remote and local roles.`,
    `Every page has a Markdown twin at the same address plus /index.md. Everything in one file: ${site.url}/llms-full.txt`,
    `Contact: ${site.email}`,
    "## Start here", row(pages[0]),
    "## Case studies", at("/work"),
    "## Lab", at("/lab"),
    "## Design and notes", `${at("/design")}\n${at("/notes")}`,
  ) + "\n";
}

export const llmsFull = () => `${pages.map(pageMd).join("\n\n")}`;

export const mdResponse = (text: string, human?: string) => new Response(text, {
  headers: {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
    Vary: "Accept",
    ...(human ? { Link: `<${site.url}${human}>; rel="canonical"` } : {}),
  },
});
