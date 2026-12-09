import { WorkList } from "./WorkList";
import { WorkStage } from "./WorkStage";
import { LensSummary } from "@/components/hero/RoleLensSwitcher";

export function WorkSection() {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <div className="container-page grid gap-10">
        <div className="grid gap-3">
          <h2 id="work-title" className="reveal-up text-2xl font-semibold">
            Projects, written up as system teardowns
          </h2>
          <p className="prose-measure text-ink-muted">
            Each one starts with the bottleneck, then shows how the system works and what changed. The order follows
            the role you picked at the top.
          </p>
        </div>
        <LensSummary />
        <div className="work-fallback">
          <WorkList />
        </div>
      </div>
      <div className="work-stage-wrap">
        <WorkStage />
      </div>
    </section>
  );
}
