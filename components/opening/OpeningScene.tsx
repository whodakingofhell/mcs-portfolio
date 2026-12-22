"use client";
import { useEffect, useRef } from "react";

/** Attaches the WebGL scene to the server-rendered opening. Its code is a separate chunk, so the headline never waits for it. */
export function OpeningScene() {
  const stats = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let off: (() => void) | undefined, gone = false;
    const q = <T extends Element>(s: string) => document.querySelector<T>(s)!;
    const show = new URLSearchParams(location.search).has("stats");
    if (show && stats.current) stats.current.hidden = false;
    import("./galaxy").then(({ mountGalaxy }) => {
      if (gone) return;
      off = mountGalaxy({
        canvas: q("#op-canvas"),
        dive: q(".op-dive"),
        stage: q(".op-stage"),
        head: q(".op-head"),
        chars: Array.from(document.querySelectorAll<HTMLElement>(".op-char")),
        bar: q(".op-bar"),
        hint: q(".op-hint"),
        stay: q(".op-stay"),
        scrim: q(".op-scrim"),
        orbit: Array.from(document.querySelectorAll<HTMLElement>(".op-orbit > span")),
        screens: Array.from(document.querySelectorAll<HTMLElement>(".op-screens img")),
        place: q(".op-place"),
        next: q("#night"),
        stats: show ? stats.current : null,
      });
    });
    return () => {
      gone = true;
      off?.();
    };
  }, []);
  return <p ref={stats} className="op-stats" hidden>Measuring frame rate</p>;
}
