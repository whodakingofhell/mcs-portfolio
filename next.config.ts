import type { NextConfig } from "next";

// Content Security Policy. Next.js injects small inline scripts for hydration,
// so script-src needs 'unsafe-inline' unless we move to per-request nonces
// (which would make every page dynamic). Everything else is locked to this origin.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

// The Sari-Sari Rush hub embeds its game page in a same-origin iframe, so its folder may be framed by this origin only.
const gameCsp = csp
  .replace("frame-ancestors 'none'", "frame-ancestors 'self'")
  .replace("font-src 'self'", "font-src 'self' data:"); // the game inlines its pixel font

// Kanto Lights talks to its Supabase Realtime project for online rooms (websocket only, no database).
const kantoCsp = csp
  .replace("connect-src 'self'", "connect-src 'self' wss://kwlkbxznyecufazlfydw.supabase.co https://kwlkbxznyecufazlfydw.supabase.co");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Screens hold small text, which the default quality of 75 smears.
  images: { qualities: [75, 90] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Files here carry a version in their name, so browsers can keep them for good.
      { source: "/opening/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/sound/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/sky/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/hello/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      {
        source: "/play/sari-sari-rush/:path*",
        headers: [
          { key: "Content-Security-Policy", value: gameCsp },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      { source: "/play/sari-sari-rush/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/play/kanto-lights/:path*", headers: [{ key: "Content-Security-Policy", value: kantoCsp }] },
      { source: "/play/kanto-lights/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/play/kanto-lights/index.html", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // Markdown twins: /work/x/index.md, or the page itself when a reader asks for text/markdown.
        { source: "/index.md", destination: "/md" },
        { source: "/:path*/index.md", destination: "/md/:path*" },
        { source: "/", has: [{ type: "header", key: "accept", value: "(.*)text/markdown(.*)" }], destination: "/md" },
        { source: "/:path((?:work|lab|notes|design)(?:/[a-z0-9-]+)?)", has: [{ type: "header", key: "accept", value: "(.*)text/markdown(.*)" }], destination: "/md/:path" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // Addresses people guess.
      { source: "/work", destination: "/#work", permanent: false },
      { source: "/projects", destination: "/#work", permanent: false },
      { source: "/services", destination: "/about#services", permanent: false },
      { source: "/contact", destination: "/#contact", permanent: false },
      // Pages from the earlier version of the site.
      { source: "/motion", destination: "/lab", permanent: true },
      { source: "/watch/design-:slug", destination: "/design", permanent: true },
      { source: "/watch/:slug(paios-agent-ops|playvault-game-store|ai-appointment-assistant)-render", destination: "/work/:slug", permanent: true },
      { source: "/watch/:path*", destination: "/lab", permanent: true },
      { source: "/play/sari-sari-rush", destination: "/play/sari-sari-rush/index.html", permanent: false },
      { source: "/play/sari-sari-rush/", destination: "/play/sari-sari-rush/index.html", permanent: false },
      { source: "/play/kanto-lights", destination: "/play/kanto-lights/index.html", permanent: false },
      { source: "/play/kanto-lights/", destination: "/play/kanto-lights/index.html", permanent: false },
    ];
  },
};

export default nextConfig;
