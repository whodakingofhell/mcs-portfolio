import Link from "next/link";
import { nav, site } from "@/content/site";

export function SiteHeader() {
  return (
    <header className="z-10 border-b border-border bg-bg md:sticky md:top-0">
      <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-1">
        <Link href="/" className="tap text-sm font-semibold text-ink">
          {site.shortName}
        </Link>
        <nav aria-label="Primary">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-ink-muted">
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="nav-link tap hover:text-ink">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
