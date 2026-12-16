import { Hero } from "@/components/hero/Hero";
import { Statement } from "@/components/flash/Statement";
import { Backdrop } from "@/components/bground/Backdrop";
import { WorkSection } from "@/components/work/WorkSection";
import { FlyThrough } from "@/components/flash/FlyThrough";
import { Services } from "@/components/flash/Services";
import { SkillPile } from "@/components/studio/SkillPile";
import { AutomationBoost } from "@/components/ticker/AutomationBoost";
import { AboutSection } from "@/components/about/AboutSection";
import { DesignSection } from "@/components/design/DesignSection";
import { ContactSection } from "@/components/contact/ContactSection";
import { StageSection } from "@/components/stage/StageSection";
import { ConceptsStrip } from "@/components/lab/ConceptsStrip";
import { HowIWork } from "@/components/about/HowIWork";

export default function HomePage() {
  return (
    <>
      <Backdrop>
        <Hero />
      </Backdrop>
      <Statement />
      <StageSection />
      <WorkSection />
      <ConceptsStrip />
      <FlyThrough />
      <Services />
      <SkillPile />
      <AutomationBoost />
      <AboutSection />
      <DesignSection />
      <HowIWork />
      <ContactSection />
    </>
  );
}
