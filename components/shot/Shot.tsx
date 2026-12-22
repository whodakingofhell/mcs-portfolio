import Link from "next/link";
import type { ShotContent } from "@/content/opening";
import { projects } from "@/content/projects";
import { ShotClip } from "./ShotClip";
import "./shot.css";

function Still({ shot, frame }: { shot: ShotContent; frame: string }) {
  const src = (kind: "wide" | "tall") => `${shot.clip}-${kind}-${shot.version}-${frame}.webp`;
  return (
    <picture className="shot-still">
      <source media="(max-aspect-ratio: 4/5)" srcSet={src("tall")} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("wide")} alt="" loading="lazy" decoding="async" />
    </picture>
  );
}

/** One rendered camera shot, usually a project, moved by the scroll. Without motion it is two stills with the same words.
    tone: for a shot inside the page below. Its white arrives as light over the page's backdrop, and the frame takes over once that is full. */
export function Shot({ shot, tone }: { shot: ShotContent; tone?: string }) {
  const project = projects.find((p) => p.slug === shot.project);
  if (shot.project && !project) return null;
  const link = project ? { href: `/work/${project.slug}`, label: "Read how it works" } : shot.link;
  return (
    <section id={shot.id} className={shot.follows ? "shot shot-follows" : tone ? "shot shot-lit" : "shot"} style={{ "--screens": shot.screens } as React.CSSProperties} aria-labelledby={`${shot.id}-title`} data-tone={tone}>
      <div className="shot-frame">
        <div className="shot-window">
          <ShotClip clip={shot.clip} version={shot.version} early={!shot.follows && !tone} />
          <div className="shot-panel">
            <Still shot={shot} frame={shot.stills[0]} />
            {shot.statement ? (
              <p className="shot-line shot-text">
                {shot.statement.split(" ").map((w, i) => (
                  <span key={i}>{w} </span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="shot-panel">
            <Still shot={shot} frame={shot.stills[1]} />
            <div className="shot-card shot-text">
              <h2 id={`${shot.id}-title`}>{shot.title}</h2>
              <div>
                <p>{project ? project.outcome : shot.text}</p>
                <p className="shot-note">{shot.note}</p>
              </div>
              {link ? <Link href={link.href} className="shot-link">{link.label}</Link> : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
