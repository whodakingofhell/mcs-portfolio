import type { AxeResults } from "axe-core";
import { expect, test } from "@playwright/test";
import { pages } from "../lib/markdown";
import { open } from "./open";

test.use({ bypassCSP: true }); // the checker is added to the page, which the site itself would refuse

for (const { path } of pages) {
  test(`${path}: no faults, fits every width, accessible`, async ({ page }) => {
    const faults = await open(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const width of [320, 390, 820, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sideways at ${width}`).toBeLessThanOrEqual(0);
    }
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(1200);
      if (!(await page.evaluate(() => "axe" in window))) await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const { violations } = await page.evaluate(() => (window as unknown as { axe: { run(): Promise<AxeResults> } }).axe.run());
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), `at ${width}`).toEqual([]);
    }
    expect(faults).toEqual([]);
  });
}

test("every link inside the site leads somewhere", async ({ page, request }) => {
  const seen = new Map<string, string>();
  for (const { path } of pages) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    for (const href of await page.locator("a[href]").evaluateAll((a) => a.map((e) => (e as HTMLAnchorElement).href))) {
      const url = new URL(href);
      if (url.origin === new URL(page.url()).origin && !seen.has(url.pathname)) seen.set(url.pathname, path);
    }
  }
  const dead: string[] = [];
  for (const [path, from] of seen) { const s = (await request.get(path)).status(); if (s >= 400) dead.push(`${path} (${s}) on ${from}`); }
  expect(seen.size).toBeGreaterThan(pages.length - 5);
  expect(dead).toEqual([]);
});
