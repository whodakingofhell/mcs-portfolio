/** Answers use only facts already on this site. Add a question when someone really asks it. */
export const faqIntro = { name: "Questions", headline: "Before you write to me." } as const;

export const faq = [
  {
    q: "What do you do, in one line?",
    a: "I'm an AI automation and full-stack developer based in the Philippines. I find work that people repeat by hand and build the software that takes it over.",
  },
  {
    q: "Are you looking for a job or for clients?",
    a: "A role first, remote or local. I also take freelance projects. The contact form asks which one you have in mind.",
  },
  {
    q: "What hours do you work?",
    a: "I'm in the Philippines, UTC+8, and I'm set up for remote work across timezones.",
  },
  {
    q: "Are the projects here client work?",
    a: "No. The case studies are my own products and systems, designed and built by me. Anything in the Lab with a made-up brand is labelled as a concept project.",
  },
  {
    q: "Does your automation send things without asking?",
    a: "I build it so a person approves anything that matters. My Job Finder stops at a draft and never applies for me, and my own agents run with an audit log and a command that stops them all.",
  },
  {
    q: "One of your case studies says most runs failed. Why show that?",
    a: "Because it's what happened. Only 7.8% of 601 scheduled runs finished, and almost every failure came from free-tier model limits. The report told me what to fix, and I'd want to see the same honesty from someone I hire.",
  },
  {
    q: "Which tools do you use?",
    a: "Next.js, TypeScript, PostgreSQL and Prisma for apps. n8n, Make and Zapier for workflows. Python for scripts and agents. Figma for design, Blender for 3D.",
  },
  {
    q: "How does a project start?",
    a: "You send a short brief. I reply with how I'd approach it before anyone books a call.",
  },
  {
    q: "Did you make this site yourself?",
    a: "Yes. I designed and built it, and its code is public on my GitHub.",
  },
  {
    q: "Can I see your code?",
    a: "Yes. My GitHub is linked in the menu and the footer, and PAIOS is public with its tests.",
  },
] as const;
