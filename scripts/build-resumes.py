"""Builds the 4 role resumes into public/resume/. Usage: FONTS=/path/to/@fontsource/instrument-sans/files python3 scripts/build-resumes.py
Facts come from content/projects.ts and content/experience.ts (confirmed by Mark). No phone number: these files are public."""
import html, os, subprocess, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.environ.get("FONTS", "/tmp/rf/package/files")
OUT = os.environ.get("OUT", os.path.join(ROOT, "public", "resume"))
SITE = "mcs-portfolio.vercel.app"

EXP = {
 "ibex": ("Customer Service Representative, Tier 2 Escalations and Retention", "IBEX Global Philippines", "Walmart account", "Sep 2025 to Jun 2026"),
 "igt": ("Travel Associate", "IGT Solutions", "Atain account, American Airlines", "Mar 2025 to Sep 2025"),
 "go": ("Technical Supporter", "Go Outsourcing LLC", "Battlelog.co account", "2024 to 2025"),
}
# long = support resume, short = everyone else (projects carry those)
B = {
 "ibex": (["Took escalated calls, chats and emails that first-line support couldn't close, and worked to keep customers who wanted to cancel.",
           "Checked accounts across several backend systems at once and wrote notes the next agent could act on without starting over."],
          ["Closed escalated cases frontline agents couldn't, across several backend systems at once."]),
 "igt": (["Handled bookings, schedule changes and cancellations for airline customers, and confirmed details so trips stayed on track."],
         ["Handled bookings, changes and travel issues for airline customers."]),
 "go": (["Triaged a steady flow of support tickets for Battlelog.co and troubleshot user issues.",
         "Saw first-hand which internal steps slowed every reply, and helped smooth the support workflow."],
        ["Ticket triage and troubleshooting, which showed me where users and internal teams get stuck."]),
}
P = {
 "paios": ("PAIOS: my own AI agent ops system", "Hermes Agent, Python, pytest, GitHub Actions, Docker", "paios-agent-ops",
   "AI tools kept losing context, and agents running on their own needed proof and an off switch. I joined an Obsidian vault to ten scheduled agent jobs, with sandboxed secrets, a hash-chained audit log and a one-command stop. 85 tests run on every push, and tests plus review caught 15 bugs, all fixed."),
 "playvault": ("PlayVault: my pre-owned game disc shop", "Next.js, TypeScript, Tailwind, Python + OpenCV, Discord webhooks", "playvault-game-store",
   "Order alerts only fired from my own laptop, so a real buyer could pay and I'd never hear about it. I moved alerts to the server, rebuilt the store with filters that show live counts, and wrote a Python script that straightened 47 tilted phone photos. Mobile Lighthouse went from 62 to 86."),
 "appt": ("AI Appointment Assistant", "Next.js, TypeScript, PostgreSQL, Discord webhooks", "ai-appointment-assistant",
   "Booking across timezones meant back-and-forth by hand. Intake is checked on the server, times are stored in UTC, the slot is rechecked right before saving so two people can't take it, and every booking pings Discord, email and in-app."),
 "sky": ("Skyland Homes property platform (portfolio demo)", "Next.js, TypeScript, PostgreSQL, Prisma, Vercel", "skyland-real-estate",
   "Listings came in mixed formats and deals were tracked by hand. One typed schema covers listings, profiles, deals and appraisals, with search by type and peso budget, a broker back office, and screens built for phones."),
 "uiux": ("UI/UX and brand graphics", "Figma, design systems, typography", "ui-ux-brand-graphics",
   "Screens that looked polished but made people hunt for the next step. I set the type scale and spacing before colour, build components with their states, check contrast in the file, and hand off specs a developer can build without asking."),
 "site": ("This portfolio", "Next.js, TypeScript, Tailwind CSS, Vercel", None,
   "Designed and built by me: a role switcher, case-study pages, a contact form with a mail fallback, security headers, and a CI gate that blocks banned words and false claims before anything deploys."),
}
CERTS = [("Security Awareness Training", "ISC2 via Coursera", "Aug 2023"),
         ("Python Programming: A Concise Introduction", "Wesleyan University via Coursera", "Apr 2023")]
TOOLS_AI = "Claude, Claude Code, ChatGPT, Grok, Perplexity, Google AI Studio, Google Flow, Hermes Agent"
V = {
 "automation": dict(title="Automation and AI Workflow Builder",
   summary="I build workflows and AI agents that take repetitive work off people's plates, and I write TypeScript or Python when a no-code step isn't enough. Before I prompt any tool I decide the rules, the handoffs and how I'll check the output, which is why my own agent system has tests, an audit log and a stop switch.",
   skills=[("Automation", "n8n, Make, Zapier, webhooks, GoHighLevel, scheduled agent jobs"), ("AI tools", TOOLS_AI), ("Build", "Next.js, TypeScript, Python, PostgreSQL, Prisma, GitHub Actions, Vercel")],
   proj=["paios", "appt", "playvault", "sky", "site"], projects_first=True),
 "webdev": dict(title="Full-Stack Web Developer (Next.js)",
   summary="I build full-stack web apps with Next.js, TypeScript, PostgreSQL and Prisma, and ship them on Vercel. I care about the parts users feel: checks on the server, clear errors, fast pages and layouts that work on a cheap phone.",
   skills=[("Frontend", "Next.js App Router, React, TypeScript, Tailwind CSS, accessible HTML"), ("Backend and data", "PostgreSQL, Prisma, Supabase, REST APIs, webhooks, Python"), ("Ship", "Vercel, Git and GitHub, GitHub Actions, CI checks, n8n")],
   proj=["playvault", "sky", "appt", "site", "paios"], projects_first=True),
 "design": dict(title="UI/UX and Graphic Designer",
   summary="I design interfaces and graphics in Figma, starting from type, spacing and the task a person came to do. I also code, so my designs are realistic to build, and I can hand off clean files or build the screens myself.",
   skills=[("Design", "Figma, UI/UX, design systems, typography, layout, brand graphics"), ("Build", "HTML, CSS, Tailwind CSS, Next.js, TypeScript"), ("Workflow", "Design handoff, responsive and accessible design, AI image tools with my own art direction")],
   proj=["uiux", "playvault", "site", "sky"], projects_first=True),
 "support": dict(title="Technical Support and Virtual Assistant",
   summary="I've worked support on three accounts: tech support for a gaming platform, Tier 2 escalations for a US retailer and airline bookings. I'm calm with upset customers, I write notes people can use, and I pick up new tools fast because I build my own.",
   skills=[("Support", "Escalations, retention, ticket triage, troubleshooting, phone, chat and email"), ("Admin", "Calendar and inbox handling, SOPs, Google Workspace, Microsoft 365"), ("Tools I build with", "n8n, Make, Zapier, Claude, ChatGPT, Next.js")],
   proj=["appt", "playvault", "paios"], projects_first=False),
}
CSS = f"""
@font-face{{font-family:IS;src:url(file://{FONTS}/instrument-sans-latin-400-normal.woff2);font-weight:400}}
@font-face{{font-family:IS;src:url(file://{FONTS}/instrument-sans-latin-600-normal.woff2);font-weight:600}}
@font-face{{font-family:IS;src:url(file://{FONTS}/instrument-sans-latin-700-normal.woff2);font-weight:700}}
@page{{size:A4;margin:10mm 14mm}}
*{{box-sizing:border-box}}body{{margin:0;font:9pt/1.38 IS,sans-serif;color:#141413}}
h1{{font-size:20pt;line-height:1.1;margin:0;font-weight:700;letter-spacing:-.01em}}
.role{{font-size:11pt;color:#1E40AF;font-weight:600;margin:2px 0 5px}}
.contact,.mono{{font-family:'JetBrains Mono',monospace;font-size:7.6pt;color:#575550}}
.contact span{{white-space:nowrap}}a{{color:inherit;text-decoration:none}}
p.sum{{margin:8px 0 0;max-width:72ch}}
h2{{font-size:10pt;font-weight:700;margin:9px 0 4px;padding-top:6px;border-top:1px solid #E2DFD7}}
h2 small{{font-weight:400;color:#575550;font-size:8pt;margin-left:6px}}
table{{border-collapse:collapse;width:100%}}td{{vertical-align:top;padding:1.5px 0}}td.k{{width:22%;font-weight:600}}
.item{{margin:0 0 6.5px;break-inside:avoid}}.row{{display:flex;justify-content:space-between;gap:12px;align-items:baseline}}.row .mono{{white-space:nowrap}}
.it{{font-weight:600}}.cs{{color:#1E40AF}}ul{{margin:2px 0 0;padding-left:14px}}li{{margin:1px 0}}
"""
e = html.escape
def projects(v):
    h = [f"<h2>Selected projects<small>Full case studies at {SITE}</small></h2>"]
    for k in v["proj"]:
        n, st, slug, d = P[k]
        link = f"{SITE}/work/{slug}" if slug else SITE
        h.append(f"<div class=item><div class=row><span class=it>{e(n)}</span><span class=mono>{e(st)}</span></div><div>{e(d)}</div>"
                 f"<div class='mono cs'><a href='https://{link}'>{e(link)}</a></div></div>")
    return "".join(h)
def experience(v, long):
    h = ["<h2>Experience</h2>"]
    for k in ["ibex", "igt", "go"]:
        r, c, a, d = EXP[k]
        h.append(f"<div class=item><div class=row><span class=it>{e(r)}, {e(c)}</span><span class=mono>{e(d)}</span></div><div class=mono>{e(a)}</div><ul>"
                 + "".join(f"<li>{e(b)}</li>" for b in B[k][0 if long else 1]) + "</ul></div>")
    return "".join(h)
os.makedirs(OUT, exist_ok=True); tmp = tempfile.mkdtemp()
for key, v in V.items():
    h = [f"<!doctype html><html><head><meta charset=utf-8><title>Mark Chester R. Santos, {e(v['title'])}</title><style>{CSS}</style></head><body>",
         f"<h1>Mark Chester R. Santos</h1><div class=role>{e(v['title'])}</div>",
         f"<div class=contact>Muntinlupa, Metro Manila, Philippines (remote, any shift)<br><span>chesrakzxc@gmail.com</span> &nbsp;|&nbsp; <span><a href='https://{SITE}'>{SITE}</a></span> &nbsp;|&nbsp; <span>github.com/whodakingofhell</span> &nbsp;|&nbsp; <span>linkedin.com/in/whodakingofhell</span></div>",
         f"<p class=sum>{e(v['summary'])}</p><h2>Skills</h2><table>"]
    h += [f"<tr><td class=k>{e(k)}</td><td>{e(s)}</td></tr>" for k, s in v["skills"]] + ["</table>"]
    body = [projects(v), experience(v, False)] if v["projects_first"] else [experience(v, True), projects(v)]
    h += body
    h.append("<h2>Certifications</h2>")
    h += [f"<div class=row><span><span class=it>{e(n)}</span>, {e(o)}</span><span class=mono>{e(d)}</span></div>" for n, o, d in CERTS]
    h.append("<h2>Education</h2><div class=item><div class=row><span class=it>BS Information Technology, South Mansfield College</span><span class=mono>2017 to 2023</span></div></div></body></html>")
    hp = os.path.join(tmp, f"{key}.html"); open(hp, "w").write("".join(h))
    pdf = os.path.join(OUT, f"mark-chester-santos-resume-{key}.pdf")
    subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", f"file://{hp}"], capture_output=True)
    print(pdf, os.path.getsize(pdf))
