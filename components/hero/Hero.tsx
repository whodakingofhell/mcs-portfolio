import { site } from "@/content/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { LensControl } from "./RoleLensSwitcher";
import { HeroFlow } from "./HeroFlow";

/** Display headline, one array per line. Words spread across the full width on desktop. */
const headline = [
  ["I", "build", "systems"],
  ["that", "take", "busywork"],
  ["off", "your", "desk"],
];

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="hero container-page">
      <div className="hero-exit grid gap-10">
        <h1 id="hero-title" className="hero-display load-in">
          {headline.map((line, i) => (
            <span key={i} className="hero-line">
              {line.map((w, j) => (
                <span key={j}>
                  {w}
                  {j < line.length - 1 || i < headline.length - 1 ? " " : ""}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:items-end">
          <div className="load-in grid gap-5">
            <p className="font-mono text-xs text-ink-muted">{site.availability}</p>
            <p className="prose-measure max-w-[46ch] text-ink-muted">
              I&apos;m Mark Chester Santos. Years in technical support taught me where people and teams get stuck. Now I
              design and build the workflows, full-stack apps, and interfaces that remove those steps.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <ButtonLink href="#work">See my projects</ButtonLink>
              <a href="#contact" className="text-link tap text-sm font-medium">
                Email me
              </a>
            </div>
          </div>
          <div className="hidden lg:block">
            <HeroFlow />
          </div>
        </div>
      </div>

      <div className="mt-12 border-t border-border pt-8">
        <LensControl />
      </div>
    </section>
  );
}
