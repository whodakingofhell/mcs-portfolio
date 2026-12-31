import { expect, type Page } from "@playwright/test";

/** Opens a page and collects what goes wrong on it. The two Vercel scripts only exist on Vercel. */
export async function open(page: Page, path = "/") {
  const faults: string[] = [];
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/_vercel|insights/.test(m.text() + m.location().url)) faults.push(m.text()); });
  const res = await page.goto(path);
  expect(res?.status()).toBe(200);
  return faults;
}

/** The scene attaches after the page has loaded. Until then its buttons do nothing. */
export async function live(page: Page) {
  await expect(page.locator(".orr")).toHaveClass(/live/, { timeout: 40_000 });
}

/** The project's name is there for screen readers only, so the space before the colon is up to the browser. */
export const how = (name: string) => new RegExp(`^${name === "Reels" ? "Watch the reels" : "How it works"}\\s*: ${name}$`);
