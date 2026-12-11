import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Geist_Mono } from "next/font/google";
import { Logo, PhoneIcon } from "@/components/lab/shadeline/icons";
import { CITIES, PHONE } from "@/components/lab/shadeline/data";
import "./shadeline.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["700", "800"], variable: "--sl-font-display", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["500"], variable: "--sl-font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Shadeline Air Co. (concept demo)", template: "%s · Shadeline concept" },
  description: "A concept HVAC lead site by Mark Chester Santos. Shadeline Air Co. is a made-up company.",
  // A fictional business should never show up in local search results.
  robots: { index: false, follow: true },
};

const NAV = [
  { href: "/lab/shadeline/site/ac-repair", label: "AC repair" },
  { href: "/lab/shadeline/site/new-systems", label: "New systems" },
  { href: "/lab/shadeline/site/tune-ups", label: "Tune-ups" },
  { href: "/lab/shadeline/site#plan", label: "Shade Club" },
];

export default function ShadelineLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`sl ${display.variable} ${mono.variable}`}>
      <p className="sl-banner">
        <b>Concept project.</b> Shadeline Air Co. is a made-up company designed by Mark Chester Santos. Prices and times are sample data.{" "}
        <Link href="/lab/shadeline">How it was built →</Link>
      </p>
      <header className="sl-nav sl-wrap">
        <Link href="/lab/shadeline/site" aria-label="Shadeline Air Co. home">
          <Logo />
        </Link>
        <nav aria-label="Shadeline">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sl-nav__cta">
          <a className="sl-btn sl-btn--call" href={PHONE.href}>
            <PhoneIcon /> {PHONE.display}
          </a>
          <Link className="sl-btn sl-btn--primary" href="/lab/shadeline/site/quote">
            Get a quote
          </Link>
        </div>
      </header>

      {children}

      <section className="sl-area" aria-labelledby="sl-area-title">
        <div className="sl-wrap sl-area__in">
          <div>
            <p className="sl-eyebrow sl-eyebrow--light">Service area</p>
            <h2 id="sl-area-title" className="sl-h3">Across the Valley, inside the 101 and 202 loops.</h2>
          </div>
          <ul className="sl-chips">
            {CITIES.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </section>
      <footer className="sl-foot sl-wrap">
        <Logo />
        <p>
          Concept site by <Link href="/lab/shadeline">Mark Chester Santos</Link>. Not a real business. The phone number is a 555 placeholder.
        </p>
      </footer>

      <div className="sl-dock" aria-label="Quick actions">
        <a className="sl-btn sl-btn--call" href={PHONE.href}>
          <PhoneIcon /> Call now
        </a>
        <Link className="sl-btn sl-btn--primary" href="/lab/shadeline/site/quote">
          Get a quote
        </Link>
      </div>
    </div>
  );
}
