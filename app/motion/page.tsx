import type { Metadata } from "next";
import Link from "next/link";
import { motionReels, motionStudies } from "@/content/motion";
import { StudyView } from "@/components/motion/StudyView";
import { ReelPlayer } from "@/components/motion/ReelPlayer";

export const metadata: Metadata = {
  title: "Motion studies",
  description: "Motion studies by Mark Chester Santos: real workflows from his projects, shown in a few seconds each.",
  alternates: { canonical: "/motion" },
};

export default function MotionPage() {
  return (
    <div className="container-page grid gap-16 pt-14 pb-20 md:pt-20">
      <div className="grid gap-4">
        <Link href="/" className="text-link tap w-fit text-sm">
          ← Back to home
        </Link>
        <h1 className="text-3xl font-semibold">Motion studies</h1>
        <p className="prose-measure text-lg text-ink-muted">
          Each piece shows, in a few seconds, a job that eats hours when people do it by hand, and what it looks like
          once it runs on its own. The idea, the design and the motion are all mine. They come from my own projects,
          not client work.
        </p>
      </div>

      <ol className="grid">
        {motionStudies.map((s, i) => (
          <li key={s.slug} className="motion-row">
            <div className="grid content-start gap-3">
              <span className="font-mono text-xs text-ink-muted">Study {String(i + 1).padStart(2, "0")}: idea, design and motion by Mark Chester Santos</span>
              <h2 className="text-2xl font-semibold">{s.title}</h2>
              <p className="prose-measure text-ink-muted">{s.summary}</p>
              {s.project && (
                <Link href={s.project.href} className="text-link tap w-fit text-sm font-medium">
                  Read the {s.project.label} teardown
                </Link>
              )}
            </div>
            <StudyView slug={s.slug} />
          </li>
        ))}
      </ol>

      {motionReels.length > 0 && (
        <section aria-labelledby="reels-title" className="grid gap-10 border-t border-border pt-16">
          <h2 id="reels-title" className="text-2xl font-semibold">
            Rendered pieces
          </h2>
          {motionReels.map((r) => (
            <div key={r.src} className="motion-row">
              <div className="grid content-start gap-3">
                <h3 className="text-xl font-semibold">{r.title}</h3>
                <p className="prose-measure text-ink-muted">{r.summary}</p>
              </div>
              <div className="grid gap-2">
                <ReelPlayer reel={r} />
                <Link href={`/watch/${r.title.split(":")[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`} className="text-link tap w-fit text-sm">Open on its own page</Link>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
