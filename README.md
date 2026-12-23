# Mark Chester Santos: portfolio

Next.js 16 (App Router), TypeScript, Tailwind CSS v4. Static pages plus one small API route for the contact form.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
npm test           # behaviour tests on the last build, about 5 minutes
```

The tests in `tests/` open the built site in Chromium and check what visitors do: planets, tour, black hole, free view, contact form (mail is never sent), reduced motion, no WebGL, no scripts, every page's width and accessibility, links, and the weight of the first load. `npx playwright install chromium` once, then `npm run build && npm test`. One part only: `npm test -- opening`. GitHub runs them on every pull request and on `codex/` branches. They read the names from `content/`, so changed words don't break them.

## Where to edit content

| What | File |
|---|---|
| Name, email, links, page description | `content/site.ts` |
| Words on the home page below the opening, order of the project cards, the ring of screens | `content/home.ts` |
| The planets, their projects and words | `content/orrery.ts` |
| Words of the desk scene and the sunrise | `content/opening.ts`, `content/morning.ts` |
| Case studies | `content/projects.ts`, `content/drafts.ts` |
| What each project page opens on, and its screens | `content/cases.ts` (the planet pictures are made by `blender/orrery/stills/`) |
| Services and questions | `content/services.ts`, `content/faq.ts` |
| Lab pieces and their write-ups | `content/concepts.ts`, `content/labs.ts` |
| Field notes | `content/notes.ts`, their moving figures in `components/notes/` |
| Skies on the About, Lab, Design, Notes, 404 and design collection pages | `components/sky/` (stills in `public/sky/` are frames of the same shaders at 40 seconds) |
| Planet and steps under "How it works" on project pages | `components/work/OrbitFlow.tsx`, scene in `components/work/orbit.ts` (uses the planet shader from `components/orrery/`) |
| Screens on the design page (images in `public/design/ui/`) | `content/gallery.ts` |
| Photos of Mark | `public/me/` |
| Work history (resume PDFs only, not shown on the site) | `content/experience.ts` |
| "Try to break it" on the project pages | words and sample data in `content/proof.ts`, the rules in `components/proof/rules.ts`, the 3D machines in `components/proof/machines.ts` |
| Colours, type, motion | `app/globals.css`, `components/home/home.css` |

The plain-text version (`/llms.txt`, `/llms-full.txt`, `/ai`, and `/index.md` after any page address), the sitemap and the share pictures are made from the same files. A new project, lab piece or note appears in all of them on the next deploy.

The planets opening is drawn live: words and settings in `content/orrery.ts`, maps made by `blender/orrery/`. The sunrise at the end is rendered by `blender/morning/morning.py`, with its words in `content/morning.ts`. The two star loops come from `blender/star/star.py`. The 3D headings come from `blender/type/build.py`: run it again after changing a section heading, or the new heading shows as plain text. The photo cutouts come from `scripts/cut-photos.py`.

## Deploy checklist (Vercel)

1. Push this folder to a GitHub repo (private is fine).
2. Vercel > Add New > Project > import the repo. Framework: Next.js (auto-detected). No build settings needed.
3. Environment variables (Project > Settings > Environment Variables), all optional:
   - `RESEND_API_KEY`, `CONTACT_TO_EMAIL`: contact form email. Create a free key at resend.com.
   - `NEXT_PUBLIC_SITE_URL`: set once you have a custom domain, e.g. `https://markchester.dev`.
4. Deploy. Every push to `main` redeploys production; other branches get preview URLs.
5. Custom domain (optional): Project > Settings > Domains > add it, follow the DNS records shown, then set `NEXT_PUBLIC_SITE_URL` and redeploy.

## Google Search Console

1. search.google.com/search-console > Add property > URL prefix > your site URL.
2. Choose "HTML tag", copy only the `content` value, set it as `NEXT_PUBLIC_GSC_VERIFICATION` in Vercel, redeploy, then click Verify.
3. Sitemaps > submit `sitemap.xml`. Google reads it again by itself after that.
4. URL Inspection > request indexing for the home page.

## Bing and other search engines

`.github/workflows/indexnow.yml` sends the page list to IndexNow after every production deploy. It starts working once it is on `main`. Set the repository variable `SITE_URL` if the address changes. To see what it would send: `node scripts/indexnow.mjs --dry-run`.

## Launch checks

- [ ] Contact form tested (email arrives, reply-to is the visitor)
- [ ] `/sitemap.xml` and `/robots.txt` open on the live URL
- [ ] Share preview checked (opengraph.xyz or LinkedIn Post Inspector)
- [ ] Lighthouse mobile run: performance, accessibility, SEO

## Security

- Headers on every page (`next.config.ts`): CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP. `X-Powered-By` is off.
- API routes (`lib/security.ts`): same-origin check, JSON-only with size caps, per-IP rate limits (contact: 5 per 10 min), strict field validation, control characters stripped, HTML escaped in emails.
- No database, so there is nothing for SQL or NoSQL injection to reach. If one is added later, use Prisma queries only (parameterized), never string-built SQL.
- Secrets live only in Vercel environment variables.
- The in-app rate limit is per server instance. For a hard limit, add a Vercel Firewall rate-limit rule on `/api/*`.

## License

This project is licensed under the [MIT License](LICENSE).

The licence covers the code only. These keep their own terms and are not covered by it:

- Planet maps by Solar System Scope and town positions from GeoNames: CC BY 4.0. NASA images: see the credits in the site footer.
- The font files, under their own licences.
- `blender/planets/hiero-LICENSE.txt`, for the glyphs named there.
- `public/orrery/dawn/baybayin-v1.woff2`, 17 letters of Noto Sans Tagalog: SIL Open Font License, see `baybayin-OFL.txt` beside it.
- Photos of me, my name, my resumes and the product screenshots: all rights reserved.
