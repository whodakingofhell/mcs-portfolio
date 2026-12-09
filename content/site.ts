export const site = {
  name: "Mark Chester R. Santos",
  shortName: "Mark Chester Santos",
  location: "Based in the Philippines",
  availability: "Based in the Philippines. Open to remote and local roles.",
  email: "chesrakzxc@gmail.com",
  // [CONFIRM] GitHub username and LinkedIn URL before launch.
  github: "https://github.com/whodakingofhell",
  linkedin: "",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  description:
    "Mark Chester Santos builds workflow automations, full-stack Next.js apps, and interfaces. Based in the Philippines, open to remote and local roles.",
} as const;

export const nav = [
  { href: "/#work", label: "Work" },
  { href: "/#sandbox", label: "Sandbox" },
  { href: "/#about", label: "About" },
  { href: "/#design", label: "Design" },
  { href: "/motion", label: "Motion" },
  { href: "/#contact", label: "Contact" },
] as const;
