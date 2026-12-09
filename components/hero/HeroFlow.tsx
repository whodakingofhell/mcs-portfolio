import Link from "next/link";
import { TriageStudy } from "@/components/motion/studies/TriageStudy";

/** Hero visual: the support triage motion study, with a link to the rest on /motion. */
export function HeroFlow() {
  return (
    <div data-slot="hero-motion">
      <TriageStudy
        aside={
          <Link href="/motion" className="text-link tap text-sm">
            See all motion studies
          </Link>
        }
      />
    </div>
  );
}
