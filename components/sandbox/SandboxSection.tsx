import { RoiEstimator } from "./RoiEstimator";

export function SandboxSection() {
  return (
    <section id="sandbox" aria-labelledby="sandbox-title" className="section">
      <div className="container-page grid gap-10">
        <div className="grid gap-3">
          <h2 id="sandbox-title" className="reveal-up text-2xl font-semibold">
            How much time a manual task costs you
          </h2>
          <p className="prose-measure text-ink-muted">
            This is the first thing I work out before I automate anything. Pick a task, put in your own numbers, and
            see how many hours go back to your team. If the hours are small, I&apos;ll tell you it&apos;s not worth automating.
          </p>
        </div>
        <RoiEstimator />
      </div>
    </section>
  );
}
