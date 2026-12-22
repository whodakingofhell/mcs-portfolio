import Link from "next/link";
import { hello } from "@/content/home";
import { PickLink } from "./PickLink";
import "./hello.css";

/** The introduction as a book. Scrolling opens the cover. Without motion the same three pages lie side by side. */
export function Hello() {
  return (
    <section id="hello" className="hello" aria-labelledby="hello-title">
      <div className="hello-stage">
        <div className="book">
          <div className="book-cover">
            <div className="book-front">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/me/portrait-560.webp" srcSet="/me/portrait-560.webp 560w, /me/portrait-1152.webp 1152w" sizes="(min-width: 60rem) 44rem, 90vw" width={1152} height={1440} loading="lazy" decoding="async" alt="Mark Chester Santos in a dark barong, arms folded, smiling" />
              <div>
                <h2 id="hello-title">{hello.title}</h2>
                <p>{hello.role}</p>
              </div>
            </div>
            <div className="book-inside">
              <p className="book-big">{hello.promise}</p>
              <div>
                <p>{hello.text}</p>
                <p className="book-quiet">{hello.place}</p>
              </div>
            </div>
          </div>
          <div className="book-page">
            <p className="book-big book-phone">{hello.promise}</p>
            <h3>{hello.listTitle}</h3>
            <ul>
              {hello.list.map((x) => (
                <li key={x.slug}>
                  <Link href={`/work/${x.slug}`}>
                    <strong>{x.name}</strong>
                    <span>{x.line}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <PickLink pick={hello.pick}>{hello.action}</PickLink>
          </div>
        </div>
      </div>
    </section>
  );
}
