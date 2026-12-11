import { Hero } from "@/components/hero/Hero";
import { Statement } from "@/components/flash/Statement";
import { RenderBand } from "@/components/band/RenderBand";
import { WorkSection } from "@/components/work/WorkSection";
import { FlyThrough } from "@/components/flash/FlyThrough";
import { Services } from "@/components/flash/Services";
import { AutomationBoost } from "@/components/ticker/AutomationBoost";
import { AboutSection } from "@/components/about/AboutSection";
import { DesignSection } from "@/components/design/DesignSection";
import { ContactSection } from "@/components/contact/ContactSection";
import { ConceptsStrip } from "@/components/lab/ConceptsStrip";

export default function HomePage() {
  return (
    <>
      <Hero />
      <RenderBand />
      <Statement />
      <WorkSection />
      <ConceptsStrip />
      <FlyThrough />
      <Services />
      <AutomationBoost />
      <AboutSection />
      <DesignSection />
      <ContactSection />
    </>
  );
}
