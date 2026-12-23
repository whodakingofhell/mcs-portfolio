import Link from "next/link";
import { hello } from "@/content/home";
import { HelloScene } from "./HelloScene.tsx";
import { PickLink } from "./PickLink";
import "./hello.css";

/**
 * The introduction. Every word is in the page, so it reads without the scene; with it, the promise and the name are built from numbers.
 */
export function Hello() {
  return (
    <section id="hello" className="hello on-dark" aria-labelledby="hello-title">
      <div className="hello-stage">
        <canvas className="hello-canvas" aria-hidden="true" />
        <p className="hello-promise">{hello.promise}</p>
        <div className="hello-say">
          <p>{hello.text}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hello-photo" src="/hello/cover-800.webp" width={800} height={800} loading="lazy" decoding="async" alt="Mark Chester Santos in a dark barong, arms folded, smiling" />
        <div className="hello-panel">
          <h2 id="hello-title">{hello.title}</h2>
          <p className="hello-role">{hello.role}</p>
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
          <p className="hello-go"><PickLink pick={hello.pick}>{hello.action}</PickLink> <Link href="/about" className="text-link tap">{hello.more}</Link></p>
        </div>
      </div>
      <HelloScene />
    </section>
  );
}
