import { Suspense } from "react";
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

/**
 * Each section below the hero sits in its own Suspense boundary so React can hydrate them in
 * separate, shorter tasks instead of one long one (lower Total Blocking Time on phones).
 */
export default function HomePage() {
  return (
    <>
      <Backdrop>
        <Hero />
      </Backdrop>
      <Suspense><Statement /></Suspense>
      <Suspense><StageSection /></Suspense>
      <Suspense><WorkSection /></Suspense>
      <Suspense><ConceptsStrip /></Suspense>
      <Suspense><FlyThrough /></Suspense>
      <Suspense><Services /></Suspense>
      <Suspense><SkillPile /></Suspense>
      <Suspense><AutomationBoost /></Suspense>
      <Suspense><AboutSection /></Suspense>
      <Suspense><DesignSection /></Suspense>
      <Suspense><HowIWork /></Suspense>
      <Suspense><ContactSection /></Suspense>
    </>
  );
}
