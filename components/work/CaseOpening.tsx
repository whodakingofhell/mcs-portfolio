import Link from "next/link";
import { WorkMedia } from "@/components/home/WorkMedia";
import { rewindTo } from "@/content/cases";
import type { Planet } from "@/content/orrery";
import { FilmRewind } from "./FilmRewind";

const src = (name: string, small = false) => `/work/${name}-v1${small ? "-sm" : ""}.webp`;

/** Top of a project page: inside the project's planet. It opens on the film's last picture, or on the project's own demo when there is no film. */
export function CaseOpening({ planet }: { planet: Planet }) {
  const { film } = planet;
  const still = (kind: "wide" | "tall") => film && `${film.clip}-${kind}-${film.version}-${film.still}.webp`;
  return (
    <header className={`cs-open ${film ? "cs-film" : "cs-demo"}`}>
      <div className="cs-frame">
        {film ? (
          <div className="cs-scene" aria-hidden="true">
            <picture>
              <source media="(max-aspect-ratio: 4/5)" srcSet={still("tall")} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={still("wide")} alt="" fetchPriority="high" />
            </picture>
            <FilmRewind clip={film.clip} version={film.version} loop={film.loop} to={rewindTo[planet.project] ?? film.from} />
          </div>
        ) : (
          <div className="cs-disc">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(`${planet.id}-dark`)} srcSet={`${src(`${planet.id}-dark`, true)} 800w, ${src(`${planet.id}-dark`)} 1400w`} sizes="(min-width: 60rem) 60vw, 130vw" width={1400} height={1400} alt="" fetchPriority="high" />
            <div className="cs-in"><WorkMedia slug={planet.project} /></div>
          </div>
        )}
        <div className="cs-words">
          <Link href={`/#${planet.id}`} className="text-link tap">All projects</Link>
          <h1><span className="cs-name">{planet.name}</span> <span className="cs-line">{planet.line}</span></h1>
          <p>{planet.proof}</p>
          {planet.live ? <a href={planet.live} className="btn-primary">Try it live</a> : null}
        </div>
      </div>
    </header>
  );
}

/** The way on: the next project's planet, waiting at the end of the page. */
export function NextPlanet({ planet }: { planet: Planet }) {
  const wide = planet.id === "saturn";
  return (
    <Link href={`/work/${planet.project}`} className={`cs-next${wide ? " cs-ringed" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(planet.id)} srcSet={`${src(planet.id, true)} ${wide ? 1200 : 800}w, ${src(planet.id)} ${wide ? 2400 : 1400}w`} sizes={wide ? "(min-width: 60rem) 80vw, 170vw" : "(min-width: 60rem) 50vw, 110vw"} width={wide ? 2400 : 1400} height={wide ? 1500 : 1400} alt="" loading="lazy" decoding="async" />
      <span className="cs-next-words">
        <span>Next project</span>
        <strong>{planet.name}</strong>
        <span className="cs-line">{planet.line}</span>
      </span>
    </Link>
  );
}
