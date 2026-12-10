#!/usr/bin/env node
// site-check: crawls a running site, fails on broken internal links and serious/critical axe a11y issues.
// Usage: BASE_URL=http://localhost:3000 node .mcs/site-check.mjs   (needs playwright + axe-core installed)
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(join(process.cwd(), "package.json"));
const { chromium } = require("playwright");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const cfgPath = join(process.cwd(), ".mcs", "config.json");
const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
const sc = cfg.site_check ?? {};
const maxPages = sc.max_pages ?? 40;
const skip = (sc.skip_paths ?? []).map((p) => new RegExp(p));
const queue = [...(sc.start_paths ?? ["/"])];
const seen = new Set(queue);
const problems = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
while (queue.length && seen.size <= maxPages + queue.length) {
  const path = queue.shift();
  const res = await page.goto(base + path, { waitUntil: "networkidle", timeout: 45000 }).catch((e) => ({ status: () => 0, err: e }));
  const status = res?.status?.() ?? 0;
  if (status === 0 || status >= 400) { problems.push(`${path}  HTTP ${status || "failed"}`); continue; }
  await page.waitForTimeout(sc.settle_ms ?? 2500); // let intros and fades finish
  await page.addScriptTag({ content: axeSource });
  const axe = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, target: v.nodes[0]?.target?.join(" ") })));
  for (const v of axe) if (!(sc.ignore_axe ?? []).includes(v.id)) problems.push(`${path}  a11y ${v.impact} ${v.id} x${v.n} (${v.target})`);
  const links = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  for (const href of links) {
    if (!href || /^(mailto:|tel:|javascript:|#)/.test(href) || /^https?:\/\//.test(href) && !href.startsWith(base)) continue;
    const u = new URL(href, base + path);
    const p = u.pathname.replace(/\/$/, "") || "/";
    if (seen.has(p) || skip.some((r) => r.test(p)) || /\.(pdf|png|jpe?g|webp|svg|mp4|webm|ico|xml|txt)$/i.test(p)) {
      if (/\.(pdf|png|jpe?g|webp|svg|mp4|webm|xml|txt)$/i.test(p) && !seen.has(p)) {
        seen.add(p);
        const r = await page.request.get(base + p).catch(() => null);
        if (!r || r.status() >= 400) problems.push(`${p}  asset HTTP ${r?.status() ?? "failed"} (linked from ${path})`);
      }
      continue;
    }
    if (seen.size < maxPages) { seen.add(p); queue.push(p); }
  }
}
await browser.close();
for (const p of problems) console.log(p);
console.log(problems.length ? `\nsite-check: ${problems.length} problem(s) across ${seen.size} URL(s).` : `site-check: ${seen.size} URL(s) clean.`);
process.exit(problems.length ? 1 : 0);
