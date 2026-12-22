import type { Metadata } from "next";
import { credits } from "@/content/planets";
import { Voyage } from "@/components/planets/Voyage";

/** A preview to compare with the black hole opening. Not linked from the site and kept out of search. */
export const metadata: Metadata = { title: "Planets preview", robots: { index: false, follow: false } };

export default function PlanetsPage() {
  return (
    <div className="home">
      <h1 className="sr-only">Work by Mark Chester Santos, one planet for each project</h1>
      <Voyage />
      <details className="container-page voyage-credits">
        <summary className="tap">Credits for this preview</summary>
        <ul>{credits.map((c) => <li key={c}>{c}</li>)}</ul>
      </details>
    </div>
  );
}
