import type { Metadata } from "next";
import Link from "next/link";
import { motionReels, motionStudies } from "@/content/motion";
import { StudyView } from "@/components/motion/StudyView";
import { ReelPlayer } from "@/components/motion/ReelPlayer";

export const metadata: Metadata = {
  title: "Motion studies",
  description: "Hand-coded motion studies by Mark Chester Santos: workflows from real projects, animated with SVG and the Web Animations API.",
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
          Small animated pieces I code by hand. There&apos;s no video file behind them: just SVG and the browser&apos;s own
          animation engine, so they stay sharp at any size and load in a blink. Each one shows a workflow from my own
          projects. They&apos;re personal studies, not client work.
        </p>
      </div>

      <ol className="grid">
        {motionStudies.map((s, i) => (
          <li key={s.slug} className="motion-row">
            <div className="grid content-start gap-3">
              <span className="font-mono text-xs text-ink-muted">Motion study {String(i + 1).padStart(2, "0")}</span>
              <h2 className="text-2xl font-semibold">{s.title}</h2>
              <p className="prose-measure text-ink-muted">{s.summary}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Built with">
                {s.tools.map((t) => (
                  <li key={t} className="font-mono text-xs text-ink-muted">
                    {t}
                  </li>
                ))}
              </ul>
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
                <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Built with">
                  {r.tools.map((t) => (
                    <li key={t} className="font-mono text-xs text-ink-muted">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <ReelPlayer reel={r} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
