import { credits } from "@/content/orrery";
import { townCredit } from "@/content/morning";
import Link from "next/link";
import { nav, site } from "@/content/site";
import { AskAI, ModeSwitch } from "./AskAI";
import { ShortcutHint } from "./Shortcuts";

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot-cols">
        <p>Designed and built by {site.shortName}. <Link href="/#contact" className="text-link whitespace-nowrap">Work with me</Link></p>
        <nav aria-label="Pages">
          <h2>Pages</h2>
          <ul>{nav.slice(0, 5).map((n) => <li key={n.href}><Link href={n.href} className="text-link tap">{n.label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="More pages">
          <h2>More</h2>
          <ul>{nav.slice(5).map((n) => <li key={n.href}><Link href={n.href} className="text-link tap">{n.label}</Link></li>)}</ul>
        </nav>
        <div>
          <h2>Elsewhere</h2>
          <ul>
            <li><a href={`mailto:${site.email}`} className="text-link tap">Email</a></li>
            <li><a href={site.github} className="text-link tap">GitHub</a></li>
            <li><a href={site.linkedin} className="text-link tap">LinkedIn</a></li>
          </ul>
        </div>
      </div>
      <div className="foot-bar">
        <AskAI />
        <ModeSwitch />
      </div>
      <div className="foot-small">
        <details>
          <summary className="tap">Image credits</summary>
          Earth surface from NASA Blue Marble. Clouds and city lights from{" "}
          <a href="https://www.solarsystemscope.com/textures/" className="text-link">Solar System Scope</a>,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="text-link">CC BY 4.0</a>, merged and recoloured. Terrain around the Philippines courtesy of
          the U.S. Geological Survey (SRTM, GMTED2010) and NOAA (ETOPO1). {credits} {townCredit}
        </details>
        <ShortcutHint />
      </div>
    </footer>
  );
}
