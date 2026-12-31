import Link from "next/link";
import { hero, hole, pace, pin, planets, scrollTo } from "@/content/orrery";
import { WorkMedia } from "@/components/home/WorkMedia";
import { PickLink } from "@/components/home/PickLink";
import { OrreryScene } from "./OrreryScene";
import "./orrery.css";

const screens = pace.hero + pace.stop * planets.length + pace.out + 1;

/** The opening: a black glass galaxy, and one planet for each project. All words and links are in the page; the scene attaches after load. */
export function Orrery() {
  return (
    <>
      {/* Without scripts this holds a real element, and orrery.css then shows the plain list. */}
      <noscript><i hidden /></noscript>
      <div className="orr-poster" aria-hidden="true" />
      <canvas className="orr-canvas" aria-hidden="true" />
      <section id="top" className="op-dive orr" aria-labelledby="orr-title" style={{ "--screens": screens } as React.CSSProperties}>
        <span id="work" className="orr-work" style={{ top: `${scrollTo(0, 0.78) * 100}svh` }} />
        <div className="orr-stage">
          <div className="orr-hero">
            <p className="orr-greet" role="status" hidden />
            <h1 id="orr-title" className="orr-line">{hero.headline[0]} <span>{hero.headline[1]}</span></h1>
            <p className="orr-role">{hero.role}</p>
            <p className="orr-acts">
              <PickLink pick="A role on your team">{hero.action}</PickLink>
              <button type="button" className="orr-play" data-tour="" data-sound="none"><i aria-hidden="true" />{hero.tour}</button>
            </p>
          </div>
          <p className="orr-hint"><span aria-hidden="true">{hero.hint}</span>
            <button type="button" className="text-link tap" hidden data-index="" aria-haspopup="dialog">All projects</button>
            <button type="button" className="text-link tap" data-look="">{hero.look}</button></p>
          <div className="orr-free" role="region" aria-label="Free view">
            <p>{hero.how}</p>
            <button type="button" className="btn-line" data-done="">{hero.done}</button>
          </div>
          <button type="button" className="orr-hole" data-hole="" aria-label={hole.open}><span>{hole.name}{" "}<small>{hole.prompt}</small></span></button>
          <div className="orr-probe" role="region" aria-label={hole.name}>
            <div className="orr-clocks" aria-hidden="true"><p>{hole.far}<b data-far="">0:00.0</b></p><p>{hole.near}<b data-own="">0:00.0</b></p></div>
            <label><span>{hole.distance} <output data-at="" /></span><input type="range" className="range" min={0} max={1000} step={1} defaultValue={948} /></label>
            <p className="orr-fact" aria-live="polite" data-fact="">{hole.facts[0].line}</p>
            <p className="orr-ends"><button type="button" className="text-link tap" data-idea="">{hole.more}</button><button type="button" className="btn-line" data-away="">{hole.back}</button></p>
            <p className="orr-note">{hole.note}</p>
          </div>
          <nav className="orr-tags" aria-label="Projects">
            {planets.map((p, i) => <a key={p.id} href={`#${p.id}`} data-go={i} data-id={p.id} style={{ "--orbit": p.tint.map((c) => Math.round(c * 255)).join(" ") } as React.CSSProperties}><i aria-hidden="true" /><span>{p.name}</span></a>)}
          </nav>
          {planets.map((p, i) => (
            <article key={p.id} id={p.id} className="orr-stop" aria-labelledby={`${p.id}-t`} data-film={p.film ? "" : undefined}>
              <div className="orr-portal" style={{ "--tint": p.tint.map((c) => Math.round(c * 255)).join(" ") } as React.CSSProperties}>
                {p.film ? (
                  <>
                    <picture>
                      <source media="(max-aspect-ratio: 4/5)" srcSet={`${p.film.clip}-tall-${p.film.version}-${p.film.still}.webp`} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${p.film.clip}-wide-${p.film.version}-${p.film.still}.webp`} srcSet={["mid", "wide"].map((k) => `${p.film!.clip}-${k}-${p.film!.version}-${p.film!.still}.webp ${k === "mid" ? 1600 : 2560}w`).join(", ")} sizes="100vw" alt="" loading="lazy" decoding="async" />
                    </picture>
                    <video muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />
                  </>
                ) : p.screen ? null : <div className="orr-demo"><WorkMedia slug={p.project} /></div>}
                {p.screen ? (
                  <figure className={`orr-screen${p.screen.place ? ` ${p.screen.place}` : ""}`} style={{ "--ar": p.screen.width / p.screen.height } as React.CSSProperties}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.screen.src} width={p.screen.width} height={p.screen.height} alt={p.screen.alt} loading="lazy" decoding="async" />
                    <figcaption>{p.screen.note}</figcaption>
                  </figure>
                ) : null}
              </div>
              <div className="orr-words">
                <p className="orr-name">{p.name}
                  <button type="button" hidden data-index={i} aria-haspopup="dialog" aria-label={`${i + 1} / ${planets.length}, viewing ${p.name}. All projects`}>
                    {i + 1} / {planets.length}
                  </button>
                </p>
                <h2 id={`${p.id}-t`} aria-label={p.line}>
                  {p.line.split(" ").map((w, i) => <span key={i} className="orr-word" aria-hidden="true">{Array.from(w).map((c, k) => <i key={k}>{c}</i>)}</span>)}
                </h2>
                <p>{p.proof}</p>
                <p className="orr-links">
                  <Link href={p.destination ?? `/work/${p.project}`} className="text-link tap">{p.destination ? "Watch the reels" : "How it works"}<span className="sr-only">: {p.name}</span></Link>
                  {p.live ? <a href={p.live} className="text-link tap">Try it live<span className="sr-only">: {p.name}</span></a> : null}
                </p>
              </div>
            </article>
          ))}
          <p className="orr-pin"><span>{pin.label}</span></p>
          <div className="orr-dots" aria-hidden="true">{planets.map((p, i) => <button key={p.id} type="button" tabIndex={-1} data-go={i} />)}</div>
        </div>
        <dialog className="orr-index" aria-labelledby="project-index-title">
          <div className="orr-index-head">
            <h2 id="project-index-title">All projects</h2>
            <form method="dialog"><button className="tap" type="submit">Close</button></form>
          </div>
          {planets.map((p, i) => (
            <Link key={p.id} href={p.destination ?? `/work/${p.project}`} prefetch={false}>
              <i aria-hidden="true" style={p.id === "prism" ? { background: "radial-gradient(circle at 32% 25%, #ffe3a6, #ed70af 36%, #623cc6 68%, #130832)", borderRadius: "50%" } : { backgroundPositionY: `${i * 100 / 7}%` }} />
              <span><strong>{p.name}</strong>{p.line}</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          ))}
        </dialog>
      </section>
      <button type="button" className="orr-tour" hidden><i aria-hidden="true" />{hero.stop}</button>
      <OrreryScene />
    </>
  );
}
