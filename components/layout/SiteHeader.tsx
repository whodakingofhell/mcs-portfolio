import Link from "next/link";
import { site } from "@/content/site";
import { PillNav } from "@/components/studio/PillNav";
import { ThemeToggle } from "./ThemeToggle";
import { SoundToggle } from "@/components/sound/SoundToggle";

export function SiteHeader() {
  return (
    <header className="site-header z-10 border-b border-border bg-bg md:sticky md:top-0">
      <div className="container-page flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-1">
        <Link href="/" aria-label={site.shortName} className="site-logo tap gap-2.5 text-sm font-semibold text-ink">
          <svg aria-hidden="true" viewBox="0 0 64 64" className="h-6 w-6 shrink-0">
            <rect width="64" height="64" rx="12" className="fill-ink" />
            <path d="M15 46V18l13 17 13-17v28" fill="none" className="stroke-bg" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="51" cy="44" r="4.5" fill="#4369D9" />
          </svg>
          <span className="logo-type">{site.shortName}</span>
          <span className="logo-caret" aria-hidden="true" />
        </Link>
        <PillNav />
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <SoundToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
