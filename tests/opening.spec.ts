import { expect, test } from "@playwright/test";
import { hero, hole, planets } from "../content/orrery";
import { how, live, open } from "./open";

test("says who Chester is on the first screen", async ({ page }) => {
  const faults = await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(hero.headline[0]);
  await expect(page.getByRole("link", { name: hero.action }).first()).toBeInViewport();
  await live(page);
  expect(faults).toEqual([]);
});

// One test per planet, so a slow machine has time for each and a failure names the planet.
for (const p of planets) {
  test(`${p.name} leads to its project`, async ({ page, request }) => {
    await open(page);
    await live(page);
    const link = page.getByRole("navigation", { name: "Projects" }).getByRole("link", { name: p.name, exact: true });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: p.line })).toBeInViewport().catch(async (e) => {
      // Says where the page stood, for machines whose pictures can't be opened.
      const now = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>(".orr-canvas")!; return { scroll: scrollY / innerHeight, scene: document.querySelector(".orr")!.className, lost: c.getContext("webgl2")?.isContextLost(), size: `${c.width}x${c.height}` }; });
      throw new Error(`${p.name} did not arrive: ${JSON.stringify(now)}\n${e}`);
    });
    const more = page.getByRole("link", { name: how(p.name) });
    await expect(more).toBeInViewport();
    expect((await request.get((await more.getAttribute("href"))!)).status(), p.name).toBe(200);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(link).toBeVisible();
  });
}

test("the tour plays, and any key hands the page back", async ({ page }) => {
  await open(page);
  await live(page);
  await page.getByRole("button", { name: hero.tour }).click();
  const stop = page.getByRole("button", { name: hero.stop });
  await expect(stop).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await page.keyboard.press("Shift");
  await expect(stop).toBeHidden();
  const y = await page.evaluate(() => scrollY);
  await page.waitForTimeout(1200);
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(5);
});

test("free view opens and closes, and gives the focus back", async ({ page }) => {
  await open(page);
  await live(page);
  const look = page.getByRole("button", { name: hero.look });
  await look.click();
  await expect(page.getByRole("region", { name: "Free view" }).getByRole("button", { name: hero.done })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(look).toBeFocused();
});

test("the black hole's close view works by keyboard and by hand", async ({ page, isMobile }) => {
  await open(page);
  await live(page);
  const door = page.getByRole("button", { name: hole.open }), desk = page.getByRole("region", { name: hole.name }), slide = desk.getByRole("slider");
  if (isMobile) await door.tap(); else { await door.focus(); await page.keyboard.press("Enter"); }
  await expect(slide).toBeFocused();
  const far = await slide.getAttribute("aria-valuetext");
  await page.keyboard.press("Home"); // down to the horizon
  await expect(slide).toHaveAttribute("aria-valuetext", /clock runs at 3 percent/);
  expect(far).not.toBe(await slide.getAttribute("aria-valuetext"));
  await expect(desk).toContainText(hole.facts[hole.facts.length - 1].line);
  await desk.getByRole("button", { name: hole.more }).click();
  await expect(desk).toContainText(hole.ideas[0].line);
  if (isMobile) await desk.getByRole("button", { name: hole.back }).tap(); else await page.keyboard.press("Escape");
  await expect(door).toBeFocused();
});

for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1440, 900]]) {
  test(`names keep clear of each other and can be pressed at ${width}x${height}`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the sizes are set here");
    await page.setViewportSize({ width, height });
    await open(page);
    await live(page);
    await page.waitForTimeout(2500); // names glide to their place
    const found = await page.evaluate(() => {
      const names = [...document.querySelectorAll<HTMLElement>(".orr-tags a, [data-hole], [data-look], .orr-hero a, .orr-hero button")].filter((e) => getComputedStyle(e).visibility !== "hidden").map((e) => {
        const r = document.createRange(); r.selectNodeContents(e.querySelector(":scope > i + span") ?? e); // the name, not the line that leads to its planet
        const b = r.getBoundingClientRect();
        return { e, name: e.textContent!.trim(), b };
      }).filter(({ b }) => b.width && b.bottom > 0 && b.top < innerHeight);
      const bad: string[] = [];
      names.forEach((a, i) => {
        if (a.b.left < 0 || a.b.right > innerWidth) bad.push(`${a.name} is cut off`);
        const top = document.elementFromPoint(a.b.left + a.b.width / 2, a.b.top + a.b.height / 2);
        if (!top || !(a.e.contains(top) || top.contains(a.e))) bad.push(`${a.name} is covered`);
        for (const c of names.slice(i + 1)) if (a.b.left < c.b.right && c.b.left < a.b.right && a.b.top < c.b.bottom && c.b.top < a.b.bottom) bad.push(`${a.name} on ${c.name}`);
      });
      return { many: names.length, bad };
    });
    expect(found.many).toBeGreaterThan(planets.length);
    expect(found.bad).toEqual([]);
  });
}

test("the LOOM LIGHT case opens the studio and the pictured hoodie", async ({ page }) => {
  const faults = await open(page, "/work/loom-light");
  const studio = "https://kinetik-atelier.vercel.app";
  await expect(page.getByRole("link", { name: "Try it live" }).first()).toHaveAttribute("href", studio);
  const garment = page.getByRole("link", { name: /Edit the pink hoodie/ });
  await expect(garment).toHaveAttribute("href", studio + "/design/clothing?look=1.berry.violet.waves.none");
  await garment.scrollIntoViewIfNeeded();
  await expect.poll(() => garment.locator("img").evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  expect(faults).toEqual([]);
});
