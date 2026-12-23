import { expect, test, type Page } from "@playwright/test";
import { dares, samplePrice } from "../content/proof";
import { clash, codeAt, firstBroken, readsAs, seal, sellTwice } from "../components/proof/rules";
import { open } from "./open";

const go = async (page: Page, kind: string) => {
  const slug = Object.keys(dares).find((s) => dares[s].kind === kind)!, faults = await open(page, `/work/${slug}`), box = page.locator(".pf");
  await box.scrollIntoViewIfNeeded();
  await expect(box).toHaveAttribute("data-live", "true", { timeout: 40_000 });
  return { box, faults, said: box.getByRole("status"), press: (name: string) => box.getByRole("button", { name }).click() };
};

test.describe("the rules themselves", () => {
  test("a lock stops the second sale, and nothing else does", async () => {
    const runs = async (locked: boolean) => Promise.all(Array.from({ length: 200 }, () => sellTwice(locked)));
    expect((await runs(true)).every((r) => r.sold.length === 1 && r.count === 0)).toBe(true);
    expect((await runs(false)).some((r) => r.sold.length === 2)).toBe(true);
  });
  test("a changed, moved or missing line breaks the seal", async () => {
    const log = ["a", "b", "c", "d"], seals = await seal(log);
    expect(await firstBroken(log, seals)).toBe(-1);
    expect(await firstBroken(["a", "b", "x", "d"], seals)).toBe(2);
    expect(await firstBroken(["a", "c", "b", "d"], seals)).toBe(1);
    expect(await firstBroken(["b", "c", "d"], seals)).toBe(0);
  });
  test("bookings may touch, but not overlap", () => {
    const day = [[600, 60]] as const;
    expect([clash([540, 60], day), clash([660, 20], day), clash([650, 20], day), clash([590, 20], day), clash([1070, 20], day)]).toEqual([null, null, 0, 0, "hours"]);
  });
  test("codes match the published standard", async () => {
    const key = new TextEncoder().encode("12345678901234567890"); // test values of RFC 6238
    expect(await Promise.all([59, 1111111109, 1234567890, 20000000000].map((t) => codeAt(key, t)))).toEqual(["287082", "081804", "005924", "353130"]);
  });
  test("a file is what its first bytes say", () => {
    expect(readsAs(new Uint8Array([0x4d, 0x5a])).photo).toBe(false);
    expect(readsAs(new Uint8Array([])).photo).toBe(false);
    expect(readsAs(new Uint8Array([0x89, 0x50, 0x4e, 0x47])).photo).toBe(true);
  });
});

test.describe("on the page", () => {
  test("two tills, one item", async ({ page }) => {
    const { box, faults, said, press } = await go(page, "till");
    await press("Sell at both tills");
    await expect(said).toContainText("told there's none left");
    await press("Race 200 times");
    await expect(said).toContainText("200 right counts");
    await box.getByRole("switch").click();
    await press("Race 200 times");
    await expect(said).toContainText("sold twice in");
    expect(faults).toEqual([]);
  });
  test("an edited log is caught at its line", async ({ page }) => {
    const { box, faults, said, press } = await go(page, "log");
    await press("Check the log");
    await expect(said).toContainText("All six lines");
    await box.getByLabel("Line 4").fill("07:16 nothing happened");
    await press("Check the log");
    await expect(said).toContainText("Line 4 was changed");
    await press("Put it back");
    await press("Check the log");
    await expect(said).toContainText("All six lines");
    expect(faults).toEqual([]);
  });
  test("a taken time is refused, a free one is booked once", async ({ page }) => {
    const { box, faults, said, press } = await go(page, "day");
    await press("Book it");
    await expect(said).toContainText("Refused. 1:30 to 2:10");
    await box.getByRole("slider").fill("690");
    await press("Book it");
    await expect(said).toContainText("Booked, 11:30 to 12:10");
    await press("Book it");
    await expect(said).toContainText("Refused");
    await box.getByRole("slider").fill("1060");
    await press("Book it");
    await expect(said).toContainText("after closing");
    expect(faults).toEqual([]);
  });
  test("a renamed program stays out, and no file leaves the browser", async ({ page }) => {
    const { box, faults, said, press } = await go(page, "file"), sent: string[] = [];
    page.on("request", (r) => { if (r.method() !== "GET" && !/_vercel/.test(r.url())) sent.push(r.url()); });
    await press("Send a renamed program");
    await expect(said).toContainText("Kept out");
    await press("Send a real photo");
    await expect(said).toContainText("Let in");
    await box.locator("input[type=file]").setInputFiles({ name: "cat.jpg", mimeType: "image/jpeg", buffer: Buffer.from("%PDF-1.7 not a cat") });
    await expect(said).toContainText("Kept out. cat.jpg starts like a PDF");
    expect(sent).toEqual([]);
    expect(faults).toEqual([]);
  });
  test("the shop charges its own price", async ({ page }) => {
    const { faults, said, press } = await go(page, "price");
    await press("Send the order");
    await expect(said).toContainText(`You sent ₱1. The order says ₱${samplePrice}`);
    expect(faults).toEqual([]);
  });
  test("a code works once", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-01-01T00:00:01Z") });
    const { box, faults, said, press } = await go(page, "code");
    await press("Sign in");
    await expect(said).toContainText("You're in");
    await press("Sign in");
    await expect(said).toContainText("already used");
    await box.getByLabel("Code").fill("000000");
    await press("Sign in");
    await expect(said).toContainText("isn't the code");
    expect(faults).toEqual([]);
  });
  test("the same code stays in the box when its time runs out", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-01-01T00:00:01Z") });
    const { box, faults, said, press } = await go(page, "code"), code = box.getByLabel("Code");
    await press("Sign in");
    await expect(said).toContainText("You're in");
    const used = await code.inputValue();
    await page.clock.fastForward(35_000);
    await expect(code).toHaveValue(used);
    await press("Sign in");
    await expect(said).toContainText("already used, and its time is up");
    await page.clock.fastForward(31_000);
    await expect(code).not.toHaveValue(used); // then a new one to try
    await press("Sign in");
    await expect(said).toContainText("You're in");
    expect(faults).toEqual([]);
  });
});

test.describe("with parts missing", () => {
  test("without WebGL the answer still comes, in words", async ({ page }) => {
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await open(page, "/work/point-of-sale");
    await page.locator(".pf").scrollIntoViewIfNeeded();
    await expect(page.locator(".pf-stage")).toBeHidden();
    await page.getByRole("button", { name: "Sell at both tills" }).click();
    await expect(page.locator(".pf").getByRole("status")).toContainText("told there's none left");
  });
  test("with less motion the machine only moves when asked", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { said, press } = await go(page, "till"), look = () => page.locator(".pf-stage").screenshot();
    await page.waitForTimeout(1200);
    const before = await look();
    await page.waitForTimeout(700);
    expect(before.equals(await look())).toBe(true);
    await press("Sell at both tills");
    await expect(said).not.toBeEmpty();
    await page.waitForTimeout(700);
    expect(before.equals(await look())).toBe(false);
  });
  test.describe("scripts", () => {
    test.use({ javaScriptEnabled: false });
    test("no dare that can't be answered", async ({ page }) => {
      await page.goto("/work/point-of-sale");
      await expect(page.locator(".pf")).toBeHidden();
      await expect(page.getByRole("heading", { name: "How it works" })).toBeVisible();
    });
  });
});
