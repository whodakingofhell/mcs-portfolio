import Link from "next/link";
import { nav, site } from "@/content/site";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="z-10 border-b border-border bg-bg md:sticky md:top-0">
      <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-1">
        <Link href="/" className="tap gap-2.5 text-sm font-semibold text-ink">
          <svg aria-hidden="true" viewBox="0 0 64 64" className="h-6 w-6 shrink-0">
            <rect width="64" height="64" rx="12" className="fill-ink" />
            <path d="M15 46V18l13 17 13-17v28" fill="none" className="stroke-bg" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="51" cy="44" r="4.5" fill="#3B6AF0" />
          </svg>
          {site.shortName}
        </Link>
        <nav aria-label="Primary" className="order-3 w-full md:order-none md:ml-auto md:w-auto">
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
        <div className="ml-auto md:ml-0">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
