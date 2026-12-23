import { about } from "@/content/home";
import { PickLink } from "./PickLink";
import { Title3D } from "./Title3D";
import "./story.css";

/** Who Chester is, as three glossary entries. Each word stands in 3D behind its photo, like the name on a magazine cover. */
export function About() {
  return (
    <section id="about" aria-label="About, as a glossary" className="on-dark story">
      {about.entries.map((c, i) => {
        const Head = i === 0 ? "h2" : "h3";
        return (
          <article key={c.word} className={`chapter chapter-${c.word.toLowerCase()}`} data-span="">
            <div className="chapter-in">
              <Title3D as="p" className="chapter-word">{c.word}</Title3D>
              {"photo" in c ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="chapter-photo" src={`/hello/${c.photo.img}-${c.photo.small}.webp`} srcSet={c.photo.large > c.photo.small ? `/hello/${c.photo.img}-${c.photo.small}.webp ${c.photo.small}w, /hello/${c.photo.img}-${c.photo.large}.webp ${c.photo.large}w` : undefined} sizes={c.photo.sizes} width={c.photo.w} height={c.photo.h} loading="lazy" decoding="async" alt={c.photo.alt} />
              ) : (
                [1, 2, 3].map((n) => <Title3D key={n} as="p" className={`chapter-word chapter-echo echo-${n}`}>{c.word}</Title3D>)
              )}
              <div className="chapter-copy">
                <Head className="chapter-title">{c.split} <span>{c.kind}</span></Head>
                <ol>{c.senses.map((t) => <li key={t}>{t}</li>)}</ol>
                {"action" in c && <PickLink pick={c.pick}>{c.action}</PickLink>}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
