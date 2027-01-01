"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const chapters = [
  ["Glowè", "Skincare", "Take the day off."],
  ["SQUISH", "Citrus soda", "A splash of color."],
  ["VOLT", "Energy drink", "Catch the spark."],
];

export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const drag = useRef<{ x: number; time: number; playing: boolean } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [silent, setSilent] = useState(true);
  const [clean, setClean] = useState(false);
  const [name, category, line] = chapters[active];

  useEffect(() => {
    const el = video.current!;
    const portrait = matchMedia("(max-aspect-ratio: 1/1)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function load() {
      const time = el.currentTime;
      const run = !reduce.matches && (!el.src || !el.paused);
      const file = portrait.matches ? "tall" : "wide";
      el.poster = "/films/studio-" + file + "-v3-0120.webp";
      el.src = "/films/studio-" + file + "-v3.mp4";
      el.currentTime = time || (reduce.matches ? 4 : 0);
      if (run) void el.play().catch(() => setPlaying(false));
    }
    function preference() { if (reduce.matches) el.pause(); }
    function escape(e: KeyboardEvent) { if (e.key === "Escape") setClean(false); }
    load();
    portrait.addEventListener("change", load);
    reduce.addEventListener("change", preference);
    window.addEventListener("keydown", escape);
    return () => {
      portrait.removeEventListener("change", load);
      reduce.removeEventListener("change", preference);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  function seek(i: number) {
    const el = video.current!;
    el.currentTime = i * 5 + (el.paused ? 3.85 : .22);
    setActive(i);
  }
  function endDrag() {
    const start = drag.current;
    drag.current = null;
    if (start?.playing) void video.current?.play().catch(() => setPlaying(false));
  }
  return (
    <div data-scene={active} className="film-room" ref={root} data-clean={clean}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary || (e.target as Element).closest("button,a")) return;
        const el = video.current!;
        if (!el.readyState) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, time: el.currentTime, playing: !el.paused };
        el.pause();
      }}
      onLostPointerCapture={endDrag}
      onPointerMove={e => {
        if (drag.current) {
          const start = drag.current;
          video.current!.currentTime = Math.max(0, Math.min(14.98, start.time + (e.clientX - start.x) / innerWidth * 10));
          return;
        }
        if (e.pointerType !== "mouse") return;
        e.currentTarget.style.setProperty("--light-x", (e.clientX / innerWidth * 100) + "%");
        e.currentTarget.style.setProperty("--light-y", (e.clientY / innerHeight * 100) + "%");
        e.currentTarget.style.setProperty("--drift", (e.clientX / innerWidth - .5) * 16 + "px");
      }}
      onKeyDown={e => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault(); seek((active + (e.key === "ArrowRight" ? 1 : 2)) % 3);
        }
      }}>
      <video ref={video} muted={silent} loop playsInline aria-label="Three original product studio concepts. Instrumental soundtrack."
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={e => {
          const t = e.currentTarget.currentTime;
          setActive(Math.min(2, Math.floor(t / 5)));
          root.current?.style.setProperty("--elapsed", String((t % 5) / 5));
        }} />
      <div className="film-veil" />
      <header>
        <Link href="/" className="film-credit">Chester Santos <span> / Portfolio ↗</span></Link>
        <a href="/films/campaign.html#veyr">Campaigns</a>
        <a href="/films/reels.html">Reels</a>
        <button onClick={() => setSilent(!silent)} aria-pressed={!silent}>Sound {silent ? "off" : "on"}</button>
        <Link href="/#contact">Hire me ↗</Link>
      </header>
      <div className="film-copy" key={name}>
        <p>Motion study &nbsp; 0{active + 1} &nbsp; / &nbsp; {category}</p>
        <h1>{name}</h1>
        <div>{line}</div>
      </div>
      <footer>
        <button className="film-play" aria-label={playing ? "Pause film" : "Play film"}
          onClick={() => playing ? video.current?.pause() : void video.current?.play().catch(() => setPlaying(false))}>{playing ? "Ⅱ" : "▶"}</button>
        <nav aria-label="Film chapters">
          {chapters.map(([label], i) => <button key={label} aria-pressed={active === i} onClick={() => seek(i)}>{label}</button>)}
        </nav>
        <button className="film-view" title={clean ? "Show controls" : "Hide titles and controls"} onClick={() => setClean(!clean)}>{clean ? "Show controls" : "Film only"}</button>
      </footer>
    </div>
  );
}
