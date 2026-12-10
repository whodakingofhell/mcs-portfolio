import type { Lens } from "@/lib/types";

export const lenses: Lens[] = [
  {
    id: "all",
    label: "All Work",
    pitch: "Everything I've built, ordered by what I'd walk you through first.",
    tools: ["Next.js", "TypeScript", "n8n", "Figma"],
  },
  {
    id: "automation",
    label: "Automation & AI",
    pitch: "Workflows that cut manual steps: triggers, AI routing, and clean handoffs between tools.",
    tools: ["n8n", "Make", "Zapier", "AI agents", "Discord webhooks", "Grok AI"],
  },
  {
    id: "fullstack",
    label: "Full-Stack Dev",
    pitch: "Typed apps with real data behind them, from schema to deploy.",
    tools: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Vercel"],
  },
  {
    id: "design",
    label: "UI/UX & Graphics",
    pitch: "Interfaces and brand work built on strict type hierarchy. I test them against how people actually click.",
    tools: ["Figma", "Design systems", "Typography", "Brand graphics"],
  },
];
