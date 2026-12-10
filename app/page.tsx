import { Hero } from "@/components/hero/Hero";
import { WorkSection } from "@/components/work/WorkSection";
import { AutomationBoost } from "@/components/ticker/AutomationBoost";
import { AboutSection } from "@/components/about/AboutSection";
import { DesignSection } from "@/components/design/DesignSection";
import { ContactSection } from "@/components/contact/ContactSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WorkSection />
      <AutomationBoost />
      <AboutSection />
      <DesignSection />
      <ContactSection />
    </>
  );
}
