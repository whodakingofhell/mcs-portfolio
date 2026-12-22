"use client";
import { useEffect, useRef } from "react";
import { end } from "@/content/home";
import "./end.css";

/** The surprise after the contact form. Without the scene it is a plain thank-you with the same two ways on. */
export function End() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current;
    if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGL2RenderingContext || !window.DecompressionStream) return;
    const ac = new AbortController(), q = (s: string) => section.querySelector<HTMLElement>(s)!;
    let off: (() => void) | null = null;
    const plain = () => { if (!ac.signal.aborted) section.removeAttribute("data-live"); };
    section.dataset.live = "";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./endScene")
        .then(({ mountEnd }) => mountEnd({ section, canvas: q("canvas") as unknown as HTMLCanvasElement, panel: q(".end-panel"), works: q(".end-works"), hold: q(".end-hold") as HTMLButtonElement, lines: [...end.lines], orbit: end.orbit }, ac.signal))
        .then((stop) => { if (ac.signal.aborted) stop?.(); else if (stop) off = stop; else plain(); })
        .catch(plain);
    }, { rootMargin: "200% 0px" });
    io.observe(section);
    return () => { ac.abort(); io.disconnect(); off?.(); section.removeAttribute("data-live"); };
  }, []);
  return (
    <section ref={ref} id="end" className="end on-dark" aria-labelledby="end-title">
      <div className="end-stage">
        <canvas aria-hidden="true" />
        <button type="button" className="end-hold btn-line" data-sound="none">{end.hold}</button>
        <nav className="end-works" aria-label="Projects you passed">
          {end.works.map((w) => (
            <a key={w.slug} href={`/work/${w.slug}`}>
              <svg viewBox="-4 -4 108 88" aria-hidden="true">
                {w.join.map((l, i) => <polyline key={i} points={l.map((n) => w.at[n]!.join()).join(" ")} />)}
                {w.at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.5 : 2.3} />)}
              </svg>
              {w.name}
            </a>
          ))}
        </nav>
        <div className="end-panel">
          <h2 id="end-title" className="display">{end.title}</h2>
          <p>{end.text}</p>
          <div>
            <button type="button" className="btn-primary" onClick={() => window.dispatchEvent(new Event("mcs:top"))}>{end.again}</button>
            <a href="#contact" className="btn-line">{end.write}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
