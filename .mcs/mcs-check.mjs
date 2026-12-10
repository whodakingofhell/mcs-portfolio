#!/usr/bin/env node
// mcs-check: fails the build on slop words, em-dashes, stale or false claims and leftover placeholders.
// Zero dependencies. Usage: node .mcs/mcs-check.mjs [--json]
// Reads .mcs/config.json and .mcs/forbidden.json from the repo root (synced from whodakingofhell/mcs-system).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, extname, relative } from "node:path";

const root = process.cwd();
const here = new URL(".", import.meta.url).pathname;
const load = (f) => JSON.parse(readFileSync(existsSync(join(here, f)) ? join(here, f) : join(root, ".mcs", f), "utf8"));
const cfg = load("config.json");
const rules = load("forbidden.json");
// The weekly run passes mcs-system's private rules (never copied into public repos).
if (process.env.MCS_EXTRA_RULES) rules.stale_claims.push(...JSON.parse(readFileSync(process.env.MCS_EXTRA_RULES, "utf8")).stale_claims);
const disabled = new Set(cfg.disable ?? []);
const allow = (cfg.allow ?? []).map((a) => ({ file: new RegExp(a.file), pattern: new RegExp(a.pattern, "i") }));
const exts = new Set(cfg.extensions ?? [".ts", ".tsx", ".js", ".jsx", ".mdx", ".md", ".html", ".json"]);
const skipDirs = new Set(["node_modules", ".next", ".git", "dist", "build", "out", ".vercel", "coverage", ".mcs", ...(cfg.skip_dirs ?? [])]);
const exclude = (cfg.exclude ?? []).map((p) => new RegExp(p));
const CODE = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]);

const checks = [];
const on = (id) => !disabled.has(id);
if (on("banned_words")) for (const w of rules.banned_words) checks.push({ id: `word:${w}`, re: new RegExp(`\\b${w}`, "i"), why: "Banned slop word" });
if (on("banned_phrases")) for (const p of rules.banned_phrases) checks.push({ id: `phrase:${p}`, re: new RegExp(p, "i"), why: "Banned sentence structure" });
if (on("dashes")) for (const d of rules.dashes) checks.push({ id: "em-dash", re: new RegExp(d), why: "No em-dashes. Use a period, colon or parentheses" });
for (const c of rules.stale_claims) if (on(c.pattern) && !disabled.has("stale_claims")) checks.push({ id: `claim:${c.pattern}`, re: new RegExp(c.pattern, "i"), why: c.why });
if (on("placeholders")) for (const p of rules.placeholders) checks.push({ id: `placeholder:${p}`, re: new RegExp(p, "i"), why: "Placeholder left in shipped copy" });

// For code files, only scan what a visitor can read: string literals and JSX text, not identifiers or comments.
function visibleText(src, ext) {
  if (!CODE.has(ext)) return src.split("\n").map((t, i) => ({ line: i + 1, text: t }));
  const out = [];
  const lines = src.split("\n");
  let inBlock = false;
  lines.forEach((raw, i) => {
    let l = raw;
    if (inBlock) { const e = l.indexOf("*/"); if (e < 0) return; l = l.slice(e + 2); inBlock = false; }
    l = l.replace(/\/\*.*?\*\//g, "");
    const s = l.indexOf("/*"); if (s >= 0) { l = l.slice(0, s); inBlock = true; }
    l = l.replace(/(^|[^:"'`])\/\/.*$/, "$1");
    if (/^\s*import\s|^\s*export\s+\*\s+from/.test(l)) return;
    const parts = [];
    for (const m of l.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) parts.push(m[1] ?? m[2] ?? m[3]);
    for (const m of l.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)) parts.push(m[1]);
    if (/^\s*[A-Za-z][^=;(){}<>]*[.!?,]\s*$/.test(l) && ext === ".tsx") parts.push(l); // bare JSX text lines
    if (parts.length) out.push({ line: i + 1, text: parts.join(" | ") });
  });
  return out;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).replaceAll("\\", "/");
    if (exclude.some((r) => r.test(rel))) continue;
    const st = statSync(p);
    if (st.isDirectory()) { if (!skipDirs.has(name)) walk(p, files); }
    else if (exts.has(extname(name)) && st.size < 400_000) files.push(p);
  }
  return files;
}

const findings = [];
for (const base of cfg.include ?? ["."]) {
  const start = join(root, base);
  if (!existsSync(start)) continue;
  const list = statSync(start).isDirectory() ? walk(start) : [start];
  for (const f of list) {
    const rel = relative(root, f).replaceAll("\\", "/");
    for (const { line, text } of visibleText(readFileSync(f, "utf8"), extname(f))) {
      for (const c of checks) {
        const m = text.match(c.re);
        if (!m) continue;
        if (allow.some((a) => a.file.test(rel) && a.pattern.test(m[0]))) continue;
        findings.push({ file: rel, line, rule: c.id, match: m[0], why: c.why });
      }
    }
  }
}

if (process.argv.includes("--json")) console.log(JSON.stringify({ project: cfg.project, findings }, null, 2));
else {
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.rule}  "${f.match}"  (${f.why})`);
  console.log(findings.length ? `\nmcs-check: ${findings.length} problem(s) in ${cfg.project}. Fix the copy, or fix facts in mcs-system first.` : `mcs-check: ${cfg.project} is clean.`);
}
process.exit(findings.length ? 1 : 0);
