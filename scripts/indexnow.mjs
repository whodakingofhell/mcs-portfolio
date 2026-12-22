/**
 * Tells Bing and the other IndexNow engines which pages exist, using the live sitemap.
 * Runs from .github/workflows/indexnow.yml after a production deploy. Google has no such service: it reads the sitemap itself.
 * The key is public by design. It only proves that whoever sends the list also controls the site.
 */
const site = (process.env.SITE_URL || "https://mcs-portfolio.vercel.app").replace(/\/$/, "");
const key = "c0a4111106ef6ebebf7fac9f799cdb5c";
const dry = process.argv.includes("--dry-run");

const get = async (path) => {
  const r = await fetch(site + path);
  if (!r.ok) throw new Error(`${path} answered ${r.status}`);
  return r.text();
};

const urlList = [...(await get("/sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(site).host;
if (!urlList.length) throw new Error("The sitemap has no pages.");
const stray = urlList.filter((u) => new URL(u).host !== host);
if (stray.length) throw new Error(`The sitemap lists another host: ${stray[0]}`);
if ((await get(`/${key}.txt`)).trim() !== key) throw new Error("The key file does not match.");
console.log(`${urlList.length} pages on ${host}`);
if (dry) process.exit(0);

const r = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList }),
});
console.log(`IndexNow answered ${r.status}`);
if (![200, 202].includes(r.status)) process.exit(1);
