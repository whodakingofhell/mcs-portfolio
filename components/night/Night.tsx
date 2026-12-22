import Link from "next/link";
import { night } from "@/content/opening";
import { projects } from "@/content/projects";
import { NightClip } from "./NightClip";
import "./night.css";

const src = (kind: "wide" | "tall", frame: string) => `${night.clip}-${kind}-${night.version}-${frame}.webp`;

function Still({ frame }: { frame: string }) {
  return (
    <picture className="night-still">
      <source media="(max-aspect-ratio: 4/5)" srcSet={src("tall", frame)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("wide", frame)} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

/** Shot 4 and the first project. Scroll moves one rendered camera shot; without motion it is two stills with the same words. */
export function Night() {
  const project = projects.find((p) => p.slug === night.project);
  if (!project) return null;
  return (
    <section id="night" className="night" aria-labelledby="night-title">
      <div className="night-frame">
        <div className="night-window">
        <NightClip />
        <div className="night-panel">
          <Still frame={night.stills[0]} />
          <p className="night-line night-text">
            {night.statement.split(" ").map((w, i) => (
              <span key={i}>{w} </span>
            ))}
          </p>
        </div>
        <div className="night-panel">
          <Still frame={night.stills[1]} />
          <div className="night-card night-text">
            <h2 id="night-title">{night.title}</h2>
            <div>
              <p>{project.outcome}</p>
              <p className="night-note">{night.note}</p>
            </div>
            <Link href={`/work/${project.slug}`} className="night-link">
              Read how it works
            </Link>
          </div>
        </div>
       </div>
      </div>
    </section>
  );
}
