import { opening, screens } from "@/content/opening";
import { OpeningScene } from "./OpeningScene";
import "./opening.css";

/** Shots 1 to 3: galaxy, core, Earth and the satellite fix. Only the heading is server-rendered; the scene attaches after load. */
export function Opening() {
  return (
    <>
      <noscript>
        <style>{".op-dive{height:4.5rem}.op-bar{display:none}"}</style>
      </noscript>
      <canvas id="op-canvas" className="op-canvas" aria-hidden="true" />
      <section id="top" className="op-dive" aria-labelledby="op-title">
        <div className="op-stage">
          <div className="op-scrim" />
          <h1 id="op-title" className="sr-only">
            {opening.heading}
          </h1>
          <div className="op-screens" aria-hidden="true">
            {screens.map((s) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.name} src={`/opening/screens/${s.name}-v2.webp`} alt="" className={s.tall ? "op-tall" : undefined} decoding="async" fetchPriority="low" />
            ))}
          </div>
          <div className="op-place" aria-hidden="true">
            <i className="op-beam" />
            <canvas className="op-sat" width={2} height={1} />
            <div className="op-pin">
              <p>
                <span className="op-name">{opening.place}</span>
                <span className="op-coords" />
              </p>
            </div>
          </div>
          <p className="op-hello" role="status" hidden />
          <div className="op-bar">
            <span className="op-hint">Scroll to fall in</span>
            <button type="button" className="op-stay" aria-pressed="false">
              Stay and explore
            </button>
          </div>
        </div>
      </section>
      <OpeningScene />
    </>
  );
}
