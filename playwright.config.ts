import { defineConfig, devices } from "@playwright/test";

/**
 * Behaviour tests. `npm test` builds nothing: run `npm run build` first.
 * Test another copy with SITE=http://localhost:3000 npm test. Never point it at the live site: contact.spec.ts posts to the form's API.
 */
const port = 3210, site = process.env.SITE ?? `http://localhost:${port}`;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(site)) throw new Error("These tests only run against a copy on this computer.");

export default defineConfig({
  testDir: "tests",
  timeout: process.env.CI ? 240_000 : 90_000, // the machines at GitHub draw the 3D about three times slower
  expect: { timeout: process.env.CI ? 45_000 : 15_000 },
  workers: 2, // the 3D is drawn by the processor here, so more workers only make each other late
  reporter: [["list"]],
  outputDir: "node_modules/.cache/tests",
  use: {
    baseURL: site,
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], deviceScaleFactor: 1 }, testIgnore: /pages/ },
  ],
  webServer: process.env.SITE ? undefined : { command: `npm run start -- -p ${port}`, url: site, reuseExistingServer: false, env: { RESEND_API_KEY: "", CONTACT_TO_EMAIL: "" } },
});
