import Link from "next/link";
import { hero, pace, pin, planets } from "@/content/orrery";
import { WorkMedia } from "@/components/home/WorkMedia";
import { PickLink } from "@/components/home/PickLink";
import { OrreryScene } from "./OrreryScene";
import "./orrery.css";

const screens = pace.hero + pace.stop * planets.length + pace.out + 1;

/** The opening: a black glass galaxy, and one planet for each project. All words and links are in the page; the scene attaches after load. */
export function Orrery() {
  return (
    <>
      <noscript><style>{".orr{height:auto}.orr-stage{position:static;height:auto;overflow:visible}.orr-stop{position:relative;visibility:visible;opacity:1}.orr-canvas{position:absolute;height:100svh}"}</style></noscript>
      <div className="orr-poster" aria-hidden="true" />
      <canvas className="orr-canvas" aria-hidden="true" />
      <section id="top" className="op-dive orr" aria-labelledby="orr-title" style={{ "--screens": screens } as React.CSSProperties}>
        <div className="orr-stage">
          <div className="orr-hero">
            <h1 id="orr-title">{hero.role}</h1>
            <p className="orr-greet" role="status" hidden />
            <p className="orr-line">{hero.headline}</p>
            <PickLink pick="A role on your team">{hero.action}</PickLink>
          </div>
          <p className="orr-hint" aria-hidden="true">{hero.hint}</p>
          <nav className="orr-tags" aria-label="Projects">
            {planets.map((p, i) => <a key={p.id} href={`#${p.id}`} data-go={i} data-id={p.id}><span>{p.name}</span></a>)}
          </nav>
          {planets.map((p) => (
            <article key={p.id} id={p.id} className="orr-stop" aria-labelledby={`${p.id}-t`} data-film={p.film ? "" : undefined}>
              <div className="orr-portal" style={{ "--tint": p.tint.map((c) => Math.round(c * 255)).join(" ") } as React.CSSProperties}>
                {p.film ? (
                  <>
                    <picture>
                      <source media="(max-aspect-ratio: 4/5)" srcSet={`${p.film.clip}-tall-${p.film.version}-${p.film.still}.webp`} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${p.film.clip}-wide-${p.film.version}-${p.film.still}.webp`} alt="" loading="lazy" decoding="async" />
                    </picture>
                    <video muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />
                  </>
                ) : <div className="orr-demo"><WorkMedia slug={p.project} /></div>}
              </div>
              <div className="orr-words">
                <p className="orr-name">{p.name}</p>
                <h2 id={`${p.id}-t`} aria-label={p.line}>
                  {p.line.split(" ").map((w, i) => <span key={i} className="orr-word" aria-hidden="true">{Array.from(w).map((c, k) => <i key={k}>{c}</i>)}</span>)}
                </h2>
                <p>{p.proof}</p>
                <p className="orr-links">
                  <Link href={`/work/${p.project}`} className="text-link tap">How it works<span className="sr-only">: {p.name}</span></Link>
                  {p.live ? <a href={p.live} className="text-link tap">Try it live<span className="sr-only">: {p.name}</span></a> : null}
                </p>
              </div>
            </article>
          ))}
          <p className="orr-pin"><span>{pin.label}</span></p>
          <div className="orr-dots" aria-hidden="true">{planets.map((p, i) => <button key={p.id} type="button" tabIndex={-1} data-go={i} />)}</div>
        </div>
      </section>
      <OrreryScene />
    </>
  );
}
