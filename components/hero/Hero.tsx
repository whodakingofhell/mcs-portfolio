import { site } from "@/content/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { LensControl } from "./RoleLensSwitcher";
import { HeroReel } from "./HeroReel";

/** What an employer gets, in three lines. */
const offers = [
  "Automations that triage, book and follow up, built in n8n with AI agents.",
  "Full-stack Next.js apps with databases, alerts and dashboards.",
  "Interfaces people understand at a glance.",
];

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="hero container-page">
      <div className="hero-exit grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-6">
        <div className="grid gap-5 lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="load-in font-mono text-xs text-accent">
            AI automation, full-stack web apps and UI design. Available for remote work.
          </p>
          <h1 id="hero-title" className="hero-display load-in">
            I build systems that take busywork off your desk
          </h1>
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <HeroReel />
        </div>
        <div className="grid gap-5 lg:col-start-1 lg:row-start-2 lg:self-start">
          <ul className="load-in grid gap-2 text-ink">
            {offers.map((o) => (
              <li key={o} className="hero-offer">
                {o}
              </li>
            ))}
          </ul>
          <p className="load-in prose-measure max-w-[52ch] text-ink-muted">
            I&apos;m Mark Chester Santos. Years in technical support taught me where teams get stuck, so I build the
            fix. {site.location}.
          </p>
          <div className="load-in flex flex-wrap items-center gap-x-6 gap-y-2">
            <ButtonLink href="#work">See my projects</ButtonLink>
            <a href="#contact" className="text-link tap text-sm font-medium">
              Email me
            </a>
          </div>
        </div>
      </div>

      <div className="mt-10 border-t border-border pt-6">
        <LensControl />
      </div>
    </section>
  );
}
