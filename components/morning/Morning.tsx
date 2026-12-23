import { morning } from "@/content/morning";
import { site } from "@/content/site";
import { MorningScene } from "./MorningScene";
import "./morning.css";

/** The end of the page: the visitor comes home from the galaxy to a sunrise. Without motion it is one picture with the same words. */
export function Morning() {
  const src = (kind: "wide" | "tall") => `${morning.clip}-${kind}-${morning.version}-${morning.still}.webp`;
  return (
    <section id="morning" className="mor" style={{ "--screens": morning.screens } as React.CSSProperties} aria-labelledby="morning-title">
      <div className="mor-stage">
        <picture className="mor-still">
          <source media="(max-aspect-ratio: 4/5)" srcSet={src("tall")} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src("wide")} alt="" loading="lazy" decoding="async" />
        </picture>
        <video className="mor-clip" muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />
        {/* The great ship and its escorts. The canvas flies them in; without it they fade in. */}
        <div className="mor-ships" aria-hidden="true">
          {(["giant", "small", "small"] as const).map((k, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`/orrery/dawn/${k}-v2.webp`} alt="" width={k === "giant" ? 1000 : 520} height={k === "giant" ? 279 : 381} loading="lazy" decoding="async" />
          ))}
        </div>
        <canvas className="mor-sky" aria-hidden="true" />
        <h2 id="morning-title">{morning.title.map((l) => <span key={l}>{l} </span>)}</h2>
        <div className="mor-foot">
          <p>{morning.text} <span className="mor-time" /></p>
          <div>
            <a href={`mailto:${site.email}?subject=${encodeURIComponent("A task I repeat")}`} className="btn-primary">{morning.link}</a>
            <a href="#contact" className="text-link tap">{morning.form}</a>
          </div>
        </div>
      </div>
      <MorningScene />
    </section>
  );
}
