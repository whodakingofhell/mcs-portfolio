import { expect, test } from "@playwright/test";
import { open } from "./open";

/** What the first eight seconds download. Phone speed comes before looks on this site, so raise a limit only on purpose. */
test("the first load stays light", async ({ page, isMobile }) => {
  const net = await page.context().newCDPSession(page);
  let bytes = 0;
  await net.send("Network.enable");
  net.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
  await open(page);
  await page.waitForTimeout(8000);
  expect(bytes / 1024 / 1024).toBeLessThan(isMobile ? 2.4 : 3.4);
});
