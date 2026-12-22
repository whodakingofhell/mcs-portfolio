import { Suspense } from "react";
import { Opening } from "@/components/opening/Opening";
import { Shot } from "@/components/shot/Shot";
import { shots } from "@/content/opening";
import { WorkSection } from "@/components/work/WorkSection";
import { AutomationBoost } from "@/components/ticker/AutomationBoost";
import { AboutSection } from "@/components/about/AboutSection";
import { DesignSection } from "@/components/design/DesignSection";
import { ContactSection } from "@/components/contact/ContactSection";
import { ConceptsStrip } from "@/components/lab/ConceptsStrip";
import { HowIWork } from "@/components/about/HowIWork";

/**
 * One continuous shot, then the work. Each section below the shot sits in its own Suspense boundary so React
 * can hydrate them in separate, shorter tasks instead of one long one (lower Total Blocking Time on phones).
 */
export default function HomePage() {
  return (
    <>
      <Opening />
      {shots.map((s) => (
        <Shot key={s.id} shot={s} />
      ))}
      <div className="op-after">
        <Suspense><WorkSection /></Suspense>
        <Suspense><ConceptsStrip /></Suspense>
        <Suspense><AutomationBoost /></Suspense>
        <Suspense><AboutSection /></Suspense>
        <Suspense><DesignSection /></Suspense>
        <Suspense><HowIWork /></Suspense>
        <Suspense><ContactSection /></Suspense>
      </div>
    </>
  );
}
