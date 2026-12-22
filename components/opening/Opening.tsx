import { opening, screens } from "@/content/opening";
import { OpeningScene } from "./OpeningScene";
import "./opening.css";

/** Shots 1 to 3: galaxy, core, Earth. The words are server-rendered; the scene attaches to them after load. */
export function Opening() {
  return (
    <>
      <noscript>
        <style>{".op-dive{height:100svh}.op-bar{display:none}"}</style>
      </noscript>
      <canvas id="op-canvas" className="op-canvas" aria-hidden="true" />
      <section id="top" className="op-dive" aria-labelledby="op-title">
        <div className="op-stage">
          <div className="op-scrim" />
          <div className="op-copy">
            <div className="op-orbit" aria-hidden="true">
              {opening.orbiting.map((w) => (
                <span key={w}>
                  <span>{w}</span>
                </span>
              ))}
            </div>
            <h1 id="op-title" className="op-head">
              <span className="sr-only">{opening.headline.join(" ")}</span>
              {opening.headline.map((line, i) => (
                <span key={line} className="op-line" aria-hidden="true">
                  {Array.from(line, (c, j) => (
                    <span key={j} className="op-char">
                      {c === " " ? "\u00a0" : c}
                    </span>
                  ))}
                  {i === 0 ? " " : null}
                </span>
              ))}
            </h1>
          </div>
          <div className="op-screens" aria-hidden="true">
            {screens.map((s) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.name} src={`/opening/screens/${s.name}-v1.webp`} alt="" className={s.tall ? "op-tall" : undefined} decoding="async" fetchPriority="low" />
            ))}
          </div>
          <p className="op-place" aria-hidden="true">
            <span>{opening.place}</span>
          </p>
          <div className="op-bar">
            <p className="op-role">{opening.role}</p>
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
