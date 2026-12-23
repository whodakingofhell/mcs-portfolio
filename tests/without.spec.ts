import { expect, test, type Page } from "@playwright/test";
import { hero, planets } from "../content/orrery";
import { how, open } from "./open";

/** The page has to say the same when a part of it is missing. */
async function readable(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toContainText(hero.headline[0]);
  for (const p of planets) {
    const title = page.getByRole("heading", { name: p.line });
    await title.scrollIntoViewIfNeeded();
    await expect(title).toBeVisible();
    expect(await title.evaluate((e) => { let o = 1; for (let n: Element | null = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; }), p.name).toBeGreaterThan(0.9);
    await expect(page.getByRole("link", { name: how(p.name) })).toBeVisible();
  }
}

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("shows everything, still and shorter", async ({ page }) => {
    const faults = await open(page);
    await readable(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toBeLessThan(13);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length)).toBe(0);
    expect(await page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused).length)).toBe(0);
    expect(faults).toEqual([]);
  });
});

test("without WebGL the page still reads", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof get;
  });
  const faults = await open(page);
  await expect(page.locator(".orr")).toHaveClass(/still/);
  await readable(page);
  expect(faults).toEqual([]);
});

test.describe("no scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("the words and links are in the page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(hero.headline[0]);
    for (const p of planets) await expect(page.getByRole("link", { name: how(p.name) })).toBeVisible();
  });
});

test("when the device takes the drawing away, the projects stay", async ({ page }) => {
  await open(page);
  await expect(page.locator(".orr")).toHaveClass(/live/, { timeout: 40_000 });
  await page.evaluate((at) => scrollTo({ top: innerHeight * at, behavior: "instant" }), 4);
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.orr-canvas, .orr-canvas canvas")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator(".orr")).toHaveClass(/still/);
  await expect(page.locator(".orr-stop").getByRole("heading", { level: 2 }).filter({ visible: true }).first()).toBeVisible();
  await readable(page);
});
