import { site } from "@/content/site";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { LensControl } from "./RoleLensSwitcher";
import { HeroFlow } from "./HeroFlow";

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="hero container-page">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
        <div className="load-in grid gap-6">
          <p className="font-mono text-xs text-ink-muted">{site.availability}</p>
          <h1 id="hero-title" className="max-w-[20ch] text-3xl font-semibold">
            I build the automations, apps, and interfaces that take repetitive work off people&apos;s desks.
          </h1>
          <p className="prose-measure text-lg text-ink-muted">
            I&apos;m Mark Chester Santos. I&apos;ve spent years in technical support, answering the same questions
            and fixing the same handoffs over and over. That&apos;s where I learned to spot the steps nobody should be
            doing by hand. Now I design and build the workflows, full-stack apps, and interfaces that remove them.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <ButtonLink href="#work">See my projects</ButtonLink>
            <a href={`mailto:${site.email}`} className="text-link tap text-sm font-medium">
              Email me
            </a>
          </div>
        </div>

        <div className="hidden lg:block">
          <HeroFlow />
        </div>
      </div>

      <div className="mt-12 border-t border-border pt-8">
        <LensControl />
      </div>
    </section>
  );
}
