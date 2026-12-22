import { about } from "@/content/home";
import { PickLink } from "./PickLink";
import { Title3D } from "./Title3D";
import "./story.css";

/** Three short chapters, one photo each. A big word stands in 3D behind the photo, like the name on a magazine cover. */
export function About() {
  return (
    <section id="about" aria-label={about.name} className="on-dark story" data-tone="black">
      {about.chapters.map((c, i) => {
        const Head = i === 0 ? "h2" : "h3";
        return (
          <article key={c.photo.img} className={`chapter chapter-${c.photo.img}`} data-span="">
            <div className="chapter-in">
              <Title3D as="p" className="chapter-word">{c.word}</Title3D>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="chapter-photo" src={`/hello/${c.photo.img}-${c.photo.small}.webp`} srcSet={c.photo.large > c.photo.small ? `/hello/${c.photo.img}-${c.photo.small}.webp ${c.photo.small}w, /hello/${c.photo.img}-${c.photo.large}.webp ${c.photo.large}w` : undefined} sizes={c.photo.sizes} width={c.photo.w} height={c.photo.h} loading="lazy" decoding="async" alt={c.photo.alt} />
              <div className="chapter-copy">
                <Head className="chapter-title">{c.title}</Head>
                {c.text.map((t) => <p key={t}>{t}</p>)}
                {"action" in c && <PickLink pick={c.pick}>{c.action}</PickLink>}
              </div>
              {"card" in c && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="chapter-card" src={`/me/${c.card.img}-400.webp`} srcSet={`/me/${c.card.img}-400.webp 400w, /me/${c.card.img}-1080.webp 1080w`} sizes="(min-width: 60rem) 20rem, 34vw" width={1080} height={1074} loading="lazy" decoding="async" alt={c.card.alt} />
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
