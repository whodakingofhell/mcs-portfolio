import { Hero } from "@/components/hero/Hero";
import { WorkSection } from "@/components/work/WorkSection";
import { SandboxSection } from "@/components/sandbox/SandboxSection";
import { AboutSection } from "@/components/about/AboutSection";
import { DesignSection } from "@/components/design/DesignSection";
import { ContactSection } from "@/components/contact/ContactSection";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WorkSection />
      <SandboxSection />
      <AboutSection />
      <DesignSection />
      <ContactSection />
    </>
  );
}
