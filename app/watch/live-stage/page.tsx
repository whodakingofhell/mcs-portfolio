import type { Metadata } from "next";
import Link from "next/link";
import { LiveStage } from "@/components/stage/LiveStage";

export const metadata: Metadata = {
  title: "Live 3D stage",
  description:
    "A three-scene 3D figure built for this site: a glass M. block with orbit rings, PAIOS results as isometric bars, and a work grid that tilts toward the pointer. Use the dock to switch scenes, replay, or hide the controls.",
  alternates: { canonical: "/watch/live-stage" },
};

/** The stage on its own page, with the full director dock. */
export default function LiveStagePage() {
  return (
    <div className="container-page grid gap-8 pt-14 pb-20 md:pt-20">
      <Link href="/#stage-heading" className="text-link tap w-fit text-sm">
        ← Back to the home page
      </Link>
      <h1 className="text-3xl font-semibold">Live 3D stage</h1>
      <LiveStage mode="full" />
      <p className="max-w-prose text-sm text-ink-muted">
        Built for this site from plain boxes in the browser, so it stays sharp at any size and uses no video. Idea, design and
        motion by Mark Chester Santos. The numbers come from the{" "}
        <Link href="/work/paios-agent-ops" className="text-link">
          PAIOS case study
        </Link>
        .
      </p>
    </div>
  );
}
