# Mark Chester Santos: portfolio

Next.js 16 (App Router), TypeScript, Tailwind CSS v4. Static pages plus two small API routes.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build check
```

## Where to edit content

| What | File |
|---|---|
| Name, email, links, availability | `content/site.ts` |
| Projects and teardowns (`[CONFIRM]` / `[ADD VERIFIED METRIC]`) | `content/projects.ts` |
| Work history (resume PDFs only, not shown on the site) | `content/experience.ts` |
| Role lenses and tools | `content/lenses.ts` |
| Design gallery (images in `public/design/`) | `content/gallery.ts` |
| Colours, type, motion tokens | `app/globals.css` |

Before launch, search the repo for `[CONFIRM]` and `[ADD VERIFIED METRIC]` and replace every one.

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
3. Sitemaps > submit `sitemap.xml`. It lists the home page, `/design`, and every `/work/...` page.
4. URL Inspection > request indexing for the home page.

## Launch checks

- [ ] No `[CONFIRM]` or `[ADD VERIFIED METRIC]` left
- [ ] Gallery images added with alt text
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

The MIT License does not cover my resumes, photos of me or other personal content. Those are © Mark Chester Santos, all rights reserved.
