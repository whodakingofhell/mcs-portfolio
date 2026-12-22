import { site } from "@/content/site";
import { CycleWord } from "@/components/studio/CycleWord";
import { ShortcutHint } from "@/components/studio/Shortcuts";

export function SiteFooter() {
  const links = [
    { href: "/notes", label: "Field notes" },
    { href: "/#contact", label: "Email" },
    { href: site.github, label: "GitHub" },
    { href: site.linkedin, label: "LinkedIn" },
  ].filter((l) => l.href);

  return (
    <footer className="border-t border-border">
      <div className="container-page flex flex-wrap items-center justify-between gap-4 pt-10">
        <p className="footer-cycle">
          I build <CycleWord words={["automations", "web apps", "dashboards", "interfaces", "booking flows"]} /> for teams with better things to do.
        </p>
        <ShortcutHint />
      </div>
      <div className="container-page flex flex-wrap items-center justify-between gap-4 py-10 text-sm text-ink-muted">
        <p>
          {site.name}. {site.location}.
          <span className="mt-1 block text-xs">
            Earth surface from NASA Blue Marble. Clouds and city lights from{" "}
            <a href="https://www.solarsystemscope.com/textures/" className="text-link">Solar System Scope</a>,{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" className="text-link">CC BY 4.0</a>, merged and recoloured. Terrain around the Philippines courtesy of the U.S. Geological Survey (SRTM, GMTED2010) and NOAA (ETOPO1).
          </span>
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
