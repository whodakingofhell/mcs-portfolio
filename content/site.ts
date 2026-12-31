export const site = {
  name: "Mark Chester R. Santos",
  shortName: "Mark Chester Santos",
  location: "Based in the Philippines",
  role: "AI automation and full-stack developer",
  availability: "Based in the Philippines. Open to remote and local roles.",
  email: "chesrakzxc@gmail.com",
  github: "https://github.com/whodakingofhell",
  linkedin: "https://www.linkedin.com/in/whodakingofhell",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  description:
    "Mark Chester Santos is an AI automation and full-stack developer in the Philippines. See working demos, case studies and code. Open to remote and local roles.",
} as const;

/** Opens Gmail's compose window in the browser, so visitors without a desktop mail app aren't sent to Outlook. */
export function gmailCompose(subject = "Hello from your portfolio", body = "") {
  const q = new URLSearchParams({ view: "cm", fs: "1", to: site.email, su: subject, body });
  return `https://mail.google.com/mail/?${q.toString()}`;
}

export const nav = [
  { href: "/#work", label: "Work" },
  { href: "/films", label: "Product films" },
  { href: "/about", label: "About" },
  { href: "/about#services", label: "Services" },
  { href: "/about#questions", label: "Questions" },
  { href: "/#contact", label: "Contact" },
  { href: "/lab", label: "Lab" },
  { href: "/design", label: "Design" },
  { href: "/notes", label: "Notes" },
] as const;
