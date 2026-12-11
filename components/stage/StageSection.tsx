import { LiveStage } from "./LiveStage";

/** Home page figure: the live 3D stage, autoplaying with dots. Full controls live on /watch/live-stage. */
export function StageSection() {
  return (
    <section aria-labelledby="stage-heading" className="section">
      <div className="container-page grid gap-6">
        <h2 id="stage-heading" className="sr-only">
          What I build, in three scenes
        </h2>
        <LiveStage mode="embed" />
      </div>
    </section>
  );
}
