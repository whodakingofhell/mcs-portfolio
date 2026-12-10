import { site } from "@/content/site";

export function SiteFooter() {
  const links = [
    { href: "/#contact", label: "Email" },
    { href: site.github, label: "GitHub" },
    { href: site.linkedin, label: "LinkedIn" },
  ].filter((l) => l.href);

  return (
    <footer className="border-t border-border">
      <div className="container-page flex flex-wrap items-center justify-between gap-4 py-10 text-sm text-ink-muted">
        <p>
          {site.name}. {site.location}.
        </p>
        <ul className="flex flex-wrap gap-6">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="text-link tap">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="flash-wordmark" aria-hidden="true">
        Mark Chester
      </p>
    </footer>
  );
}
