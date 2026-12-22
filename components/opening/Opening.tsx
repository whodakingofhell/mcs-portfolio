import { opening } from "@/content/opening";
import { OpeningScene } from "./OpeningScene";
import "./opening.css";

/** Shots 1 to 3: galaxy, Earth, white. The words are server-rendered; the scene attaches to them after load. */
export function Opening() {
  const words = opening.headline.split(" ");
  return (
    <>
      <noscript>
        <style>{".op-dive{height:100svh}.op-intro{margin-top:0}.op-bar{display:none}"}</style>
      </noscript>
      <canvas id="op-canvas" className="op-canvas" aria-hidden="true" />
      <section id="top" className="op-dive" aria-labelledby="op-title">
        <div className="op-stage">
          <div className="op-scrim" />
          <div className="op-copy">
            <h1 id="op-title">
              <span className="sr-only">{opening.headline}</span>
              <span className="op-head" aria-hidden="true">
                {words.map((w, i) => (
                  <span key={i}>
                    <span className="op-word">
                      {Array.from(w, (c, j) => (
                        <span key={j} className="op-char">
                          {c}
                        </span>
                      ))}
                    </span>
                    {i < words.length - 1 ? " " : null}
                  </span>
                ))}
              </span>
            </h1>
          </div>
          <div className="op-bar">
            <p className="op-role">{opening.role}</p>
            <span className="op-hint">Scroll to fall in</span>
            <button type="button" className="op-stay" aria-pressed="false">
              Stay and explore
            </button>
          </div>
        </div>
      </section>
      <section id="intro" className="op-intro" aria-label="Introduction">
        <p>{opening.statement}</p>
      </section>
      <OpeningScene />
    </>
  );
}
