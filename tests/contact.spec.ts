import { expect, test, type Page } from "@playwright/test";
import { briefRoles } from "../content/contact";
import { open } from "./open";

/** Nothing here sends mail: the browser never reaches the real route, and the calls to the route itself are ones it must refuse. */
async function answer(page: Page, status: number, body: unknown) {
  const sent: Record<string, string>[] = [];
  await page.route("**/api/contact", async (r) => { sent.push(r.request().postDataJSON()); await r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }); });
  return sent;
}
async function write(page: Page) {
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Here's what I need:").fill("A test that never leaves this computer.");
  await page.getByLabel("Write back to me at").fill("test@example.com");
  await page.getByText(briefRoles[1].toLowerCase(), { exact: true }).click();
  await page.getByRole("button", { name: "Send it" }).click();
}

test("a letter that arrives gets a thank you", async ({ page }) => {
  const sent = await answer(page, 200, { ok: true });
  await open(page);
  await write(page);
  await expect(page.getByText("Got it. Thank you.")).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ name: "Test Person", email: "test@example.com", role: briefRoles[1], website: "" });
});

test("a gap that was missed is named, and gets the focus", async ({ page }) => {
  await answer(page, 422, { errors: { email: "Add an email I can reply to." } });
  await open(page);
  await write(page);
  const email = page.getByLabel("Write back to me at");
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription("Add an email I can reply to.");
});

for (const [status, name] of [[503, "mail is not set up"], [500, "sending fails"]] as const) {
  test(`when ${name}, the letter is kept and Gmail is offered`, async ({ page }) => {
    await answer(page, status, { error: "no" });
    await open(page);
    await write(page);
    await expect(page.locator('.letter a[href*="mail.google.com"]')).toHaveAttribute("href", /never(\+|%20)leaves/);
    await expect(page.getByLabel("Your name")).toHaveValue("Test Person");
  });
}

test("the route refuses an empty letter and a bad address", async ({ request, baseURL }) => {
  const post = (data: object) => request.post("/api/contact", { data, headers: { origin: baseURL! } });
  expect((await post({})).status()).toBe(422);
  const bad = await post({ name: "Test", email: "nobody", role: briefRoles[0], message: "Long enough to pass." });
  expect(bad.status()).toBe(422);
  expect(Object.keys((await bad.json()).errors)).toEqual(["email"]);
});
