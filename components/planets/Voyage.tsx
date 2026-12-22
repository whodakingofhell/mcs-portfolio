"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import { planets, stops, type Stop } from "@/content/planets";
import { projects } from "@/content/projects";
import { letterflight } from "./letters";
import "./voyage.css";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const total = stops.reduce((n, s) => n + s.screens, 0);
const starts = stops.map((_, i) => stops.slice(0, i).reduce((n, s) => n + s.screens, 0));

/** Where the camera is for a scroll position inside one stop. It waits above the map, and at the end of a project. */
function clipAt(kind: Stop["kind"], p: number) {
  if (kind === "map") return p < 0.45 ? (p / 0.45) * 0.605 : p < 0.74 ? 0.605 : 0.605 + ((p - 0.74) / 0.26) * 0.395;
  if (kind === "back") return 1 - p;
  return kind === "project" ? clamp(p / 0.72) : p;
}
/** How visible the words are at that position. */
function wordsAt(kind: Stop["kind"], p: number) {
  if (kind === "map") return ss(0.36, 0.45, p) * (1 - ss(0.74, 0.8, p));
  if (kind === "back") return ss(0.4, 0.5, p) * (1 - ss(0.88, 0.95, p));
  if (kind === "project") return ss(0.64, 0.72, p) * (1 - ss(0.93, 0.97, p));
  return ss(0.12, 0.2, p) * (1 - ss(0.7, 0.8, p));
}

function Sign({ d, box }: { d: string; box: string }) {
  return <svg viewBox={box} aria-hidden="true"><path transform="scale(1,-1)" fill="currentColor" fillRule="evenodd" d={d} /></svg>;
}

function Words({ stop }: { stop: Stop }) {
  const project = projects.find((p) => p.slug === stop.project);
  return (
    <div className="voyage-words">
      <h2>
        <span className="sr-only">{stop.title}</span>
        <span aria-hidden="true">{stop.title.split(" ").map((w, i) => <Fragment key={i}>{i ? " " : null}<span className="voyage-word">{Array.from(w).map((c, k) => <i key={k}>{c}</i>)}</span></Fragment>)}</span>
      </h2>
      <div>
        {stop.old ? <p className="voyage-old">{stop.old}</p> : null}
        <p>{project ? project.outcome : stop.text}</p>
      </div>
      {project ? <Link href={`/work/${project.slug}`} className="voyage-link">Read how it works<span className="sr-only">: {stop.title}</span></Link> : null}
      {stop.kind === "back" ? <Link href="/#contact" className="voyage-link">Contact me</Link> : null}
    </div>
  );
}

/** One pinned picture. Scrolling flies it from stop to stop, and every cut happens on black. */
export function Voyage() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const ac = new AbortController(), { signal } = ac;
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio: 4/5)");
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const items = Array.from(root.querySelectorAll<HTMLElement>(".voyage-stop")), videos = items.map((e) => e.querySelector("video")!), words = items.map((e) => e.querySelector<HTMLElement>(".voyage-words")!), stills = items.map((e) => e.querySelector<HTMLElement>(".voyage-still")!);
    const picks = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-go]")), plates = root.querySelector<HTMLElement>(".voyage-plates")!, nav = root.querySelector<HTMLElement>(".voyage-nav")!;
    const ready = stops.map(() => false);
    const letters = items.map((e, k) => letterflight(e, stops[k], videos[k], stills[k].querySelector("img")!));
    let raf = 0, last = 0, at = -1, shown = -1, flight = 0;

    const drop = (i: number) => {
      if (!videos[i].hasAttribute("src")) return;
      ready[i] = false;
      videos[i].removeAttribute("src");
      videos[i].load();
    };
    const load = (i: number) => {
      const v = videos[i];
      if (!v || v.hasAttribute("src") || mq.matches || saveData) return;
      // "mid" is the wide clip at laptop size: as sharp there, and lighter to fetch.
      const size = tall.matches ? "tall" : innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide";
      v.src = `${stops[i].clip}-${size}-${stops[i].version}.mp4`;
      v.preload = "auto";
      // iPhones only fetch frames after a play call. Muted inline clips may do that without a tap.
      v.play().then(() => v.pause()).catch(() => {});
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const target = Math.min(total - 0.001, clamp(-root.getBoundingClientRect().top / (root.offsetHeight - innerHeight || 1)) * total);
      // After a jump the camera starts at the new place instead of racing through everything between.
      at = at < 0 || Math.abs(target - at) > 2.5 ? target : at + (target - at) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - at) < 0.002) at = target;
      let i = starts.length - 1;
      while (i > 0 && starts[i] > at) i--;
      const stop = stops[i], p = clamp((at - starts[i]) / stop.screens), v = videos[i];
      if (i !== shown) {
        shown = i;
        items.forEach((e, k) => e.classList.toggle("on", k === i));
        items.forEach((_, k) => { if (k < i - 1 || k > i + 1) drop(k); });
        words.forEach((e, k) => { if (k !== i) e.style.visibility = "hidden"; });
        letters[i].measure();
        const planet = stop.kind === "project" ? stops[i - 1].id : stop.id;
        picks.forEach((a) => a.toggleAttribute("aria-current", a.dataset.go === planet));
      }
      load(i);
      if (ready[i] || p > 0.3) load(i + 1);
      if (ready[i] && !v.seeking) {
        const t = clipAt(stop.kind, p) * (stop.until ?? 1) * (v.duration - 0.04);
        if (Math.abs(v.currentTime - t) > 0.012) v.currentTime = t;
      }
      // Planet clips begin and end on black by themselves. Project clips stay on their last frame, so they dip to black here.
      // Planets come up out of black, and the ends of a flight go fully dark whatever the last frame holds.
      const light = stop.kind === "project" ? 1 - ss(0.94, 0.995, p) : stop.kind === "back" ? 1 - ss(0.95, 0.99, p) : stop.kind === "sky" ? ss(0, 0.03, p) : stop.kind === "planet" ? ss(0, 0.05, p) * (1 - ss(0.92, 0.985, p)) : 1;
      items[i].style.opacity = light.toFixed(3);
      stills[i].style.opacity = ready[i] ? "0" : ss(0.04, 0.14, p).toFixed(3);
      const w = wordsAt(stop.kind, p);
      words[i].style.setProperty("--w", w.toFixed(3));
      const seen = letters[i].draw(p, clipAt(stop.kind, p), ready[i]);
      words[i].style.visibility = w < 0.01 && !seen ? "hidden" : "visible";
      const map = stop.kind === "map" ? w : 0;
      plates.style.opacity = map.toFixed(3);
      plates.style.visibility = map < 0.4 ? "hidden" : "visible";
      nav.classList.toggle("on", !(stop.kind === "map" && p < 0.74));
      if (at !== target || (ready[i] && v.seeking)) kick();
    };
    const kick = () => {
      if (raf || mq.matches) return;
      if (!last || performance.now() - last > 100) last = performance.now() - 16;
      raf = requestAnimationFrame(frame);
    };
    const land = () => { cancelAnimationFrame(flight); flight = 0; };
    /** Jump to a stop on black, then fly on by itself until its words are up. Any touch hands the scroll back. */
    const go = (id: string) => {
      const i = stops.findIndex((s) => s.id === id), unit = (root.offsetHeight - innerHeight) / total, top = root.getBoundingClientRect().top + scrollY;
      const from = top + starts[i] * unit + 2, to = top + (starts[i] + stops[i].screens * (stops[i].kind === "map" ? 0.55 : 0.36)) * unit;
      land();
      load(i);
      scrollTo({ top: from, behavior: "instant" });
      const t0 = performance.now();
      const step = (now: number) => {
        const k = clamp((now - t0) / 3200);
        scrollTo({ top: from + (to - from) * (1 - (1 - k) ** 2.2), behavior: "instant" });
        flight = k < 1 ? requestAnimationFrame(step) : 0;
      };
      flight = requestAnimationFrame(step);
    };
    videos.forEach((v, i) => {
      v.addEventListener("loadeddata", () => { v.pause(); ready[i] = true; kick(); }, { signal });
      v.addEventListener("seeked", kick, { signal });
      v.addEventListener("error", () => { ready[i] = false; kick(); }, { signal });
    });
    picks.forEach((a) => a.addEventListener("click", (e) => {
      if (mq.matches) return;
      e.preventDefault();
      go(a.dataset.go!);
    }, { signal }));
    for (const e of ["wheel", "touchstart", "keydown"] as const) addEventListener(e, land, { signal, passive: true });
    addEventListener("scroll", kick, { signal, passive: true });
    addEventListener("resize", () => resize(), { signal });
    const resize = () => { if (shown >= 0) letters[shown].measure(); kick(); };
    document.fonts.ready.then(() => { if (!signal.aborted) resize(); });
    const reset = () => {
      letters.forEach((l) => l.clear());
      videos.forEach((_, i) => drop(i));
      shown = -1;
      if (mq.matches) for (const e of [...items, ...words, ...stills, plates]) e.removeAttribute("style");
      kick();
    };
    mq.addEventListener("change", reset, { signal });
    tall.addEventListener("change", reset, { signal });
    kick();
    return () => {
      ac.abort();
      land();
      cancelAnimationFrame(raf);
      videos.forEach((_, i) => drop(i));
    };
  }, []);

  return (
    <div ref={ref} className="voyage" style={{ "--screens": total } as React.CSSProperties}>
      <div className="voyage-stage">
        {stops.map((s) => (
          <section key={s.id} id={s.id} className="voyage-stop" data-kind={s.kind} aria-label={s.title}>
            <picture className="voyage-still">
              <source media="(max-aspect-ratio: 4/5)" srcSet={`${s.clip}-tall-${s.version}-${s.still}.webp`} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${s.clip}-wide-${s.version}-${s.still}.webp`} alt="" loading="lazy" decoding="async" />
            </picture>
            <video muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />
            <Words stop={s} />
          </section>
        ))}
        <div className="voyage-plates">
          <div>
            {planets.map((p) => (
              <a key={p.id} href={`#${p.id}`} data-go={p.id} style={{ "--wx": p.wide[0], "--wy": p.wide[1], "--ws": p.wide[2], "--tx": p.tall[0], "--ty": p.tall[1], "--ts": p.tall[2] } as React.CSSProperties}>
                <span><b>{p.name}</b> {p.project}</span>
              </a>
            ))}
          </div>
        </div>
        <nav className="voyage-nav" aria-label="Planets">
          <a href="#map" data-go="map">Map</a>
          {planets.map((p) => (
            <a key={p.id} href={`#${p.id}`} data-go={p.id}><Sign d={p.sign} box={p.box} /><span>{p.name}</span></a>
          ))}
        </nav>
      </div>
    </div>
  );
}
