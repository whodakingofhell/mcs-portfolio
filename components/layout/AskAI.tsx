"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { site } from "@/content/site";

const prompt = `Read ${site.url}/llms-full.txt and tell me what ${site.shortName} builds, which projects back it up, and whether they would fit my role or project. Ask me what I need first.`;
const q = encodeURIComponent(prompt);
const tools = [
  ["ChatGPT", `https://chatgpt.com/?q=${q}`],
  ["Claude", `https://claude.ai/new?q=${q}`],
  ["Perplexity", `https://www.perplexity.ai/search?q=${q}`],
  ["Grok", `https://grok.com/?q=${q}`],
] as const;

/** Opens an AI assistant with a ready question about this site. */
export function AskAI() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="foot-ask">
      <span>Ask AI about me</span>
      {tools.map(([n, href]) => <a key={n} href={href} target="_blank" rel="noopener noreferrer" className="text-link tap">{n}</a>)}
      <button type="button" className="text-link tap" onClick={async () => {
        try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the links still work */ }
      }}>
        <span aria-live="polite">{copied ? "Copied" : "Copy the prompt"}</span>
      </button>
    </div>
  );
}

/** human | ai: the same page as people see it, or as plain text. */
export function ModeSwitch() {
  const p = usePathname() ?? "/";
  const ai = p === "/ai" || p.startsWith("/ai/");
  const known = p === "/" || /^\/(work|lab|design|notes|ai)(\/|$)/.test(p);
  const human = ai ? p.slice(3) || "/" : p;
  return (
    <nav className="mode" aria-label="Reading mode">
      {ai ? <Link href={human}>human</Link> : <span aria-current="true">human</span>}
      {ai ? <span aria-current="true">ai</span> : <Link href={human === "/" || !known ? "/ai" : `/ai${human}`} rel="nofollow">ai</Link>}
    </nav>
  );
}
