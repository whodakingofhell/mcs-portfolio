// Builds Kanto Lights into public/play/kanto-lights (static files, no server code).
import { build } from "esbuild";
import { mkdirSync, writeFileSync, copyFileSync, readdirSync, readFileSync } from "fs";
import { createHash } from "crypto";

const OUT = "../../public/play/kanto-lights";
mkdirSync(OUT + "/fonts", { recursive: true });
mkdirSync(OUT + "/icons", { recursive: true });

const r = await build({
  entryPoints: { app: "src/main.ts" },
  bundle: true, minify: true, write: false, target: "es2020", format: "iife", outdir: OUT, legalComments: "none",
});
const files = {};
for (const f of r.outputFiles) {
  const name = f.path.split("/").pop();
  files[name] = f.text;
}
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 8);
const js = files["app.js"], css = files["app.css"];
const jsName = `app-${hash(js)}.js`, cssName = `app-${hash(css)}.css`;
for (const f of readdirSync(OUT)) if (/^app-.*\.(js|css)$/.test(f)) { /* old builds are replaced below */ }
writeFileSync(`${OUT}/${jsName}`, js);
writeFileSync(`${OUT}/${cssName}`, css);

const fonts = readdirSync("fonts");
for (const f of fonts) copyFileSync(`fonts/${f}`, `${OUT}/fonts/${f}`);
const pix = fonts.filter((f) => f.startsWith("pixelify"));
const fontCss = `@font-face{font-family:"KL Digits";font-weight:400 700;font-display:swap;src:url(fonts/digits-jetbrainsmono.woff2) format("woff2");unicode-range:U+0030-0039}
@font-face{font-family:"Pixelify Sans";font-weight:400 700;font-display:swap;src:url(fonts/${pix.find((f) => !f.includes("ext"))}) format("woff2");unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:"Pixelify Sans";font-weight:400 700;font-display:swap;src:url(fonts/${pix.find((f) => f.includes("ext"))}) format("woff2");unicode-range:U+0100-02BA,U+20A0-20C4}`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Kanto Lights: cozy barrio mini-games</title>
<meta name="description" content="A cozy street of Filipino mini-games. Play Sungka and build Christmas lanterns, solo, on one phone, or online with a friend. Free, no ads, cosmetics earned by playing.">
<meta name="theme-color" content="#140b06">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="preload" href="fonts/${pix.find((f) => !f.includes("ext"))}" as="font" type="font/woff2" crossorigin>
<style>${fontCss}</style>
<link rel="stylesheet" href="${cssName}">
</head>
<body>
<h1 class="sr">Kanto Lights</h1>
<canvas id="world" aria-hidden="true"></canvas>
<noscript><p style="padding:24px">Kanto Lights needs JavaScript to run.</p></noscript>
<script src="${jsName}" defer></script>
</body>
</html>
`;
writeFileSync(`${OUT}/index.html`, html);

writeFileSync(`${OUT}/manifest.webmanifest`, JSON.stringify({
  name: "Kanto Lights", short_name: "Kanto Lights",
  description: "A cozy street of Filipino mini-games. Solo, pass-and-play, or online with a friend.",
  id: "./", start_url: "index.html", scope: "./", display: "standalone", orientation: "any",
  background_color: "#140b06", theme_color: "#140b06", categories: ["games"],
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2));

const version = "kl-" + hash(js + css + html);
const cacheList = ["index.html", "manifest.webmanifest", jsName, cssName, ...fonts.map((f) => "fonts/" + f),
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];
writeFileSync(`${OUT}/sw.js`, `// Offline cache for Kanto Lights. Version changes with every build.
const VERSION = ${JSON.stringify(version)};
const FILES = ${JSON.stringify(cacheList)};
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("kl-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith("/play/kanto-lights/")) return;
  // Network first for the page so updates land; cache first for hashed assets.
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put("index.html", copy)); return res; }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
`);
// remove stale hashed bundles
for (const f of readdirSync(OUT)) if (/^app-[0-9a-f]{8}\.(js|css)$/.test(f) && f !== jsName && f !== cssName) (await import("fs")).unlinkSync(`${OUT}/${f}`);
console.log(jsName, js.length, cssName, css.length, version);
