"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Welcome intro: a support ticket flips from Open to Resolved, then lifts away.
 * Plays once per browser session. The decision to play is made by an inline
 * script in <head> (data-intro="play"), so returning visitors never see a flash.
 * Under reduced motion it plays a fade-only version. Content underneath is always in the HTML.
 */
const DURATION_MS = 1700;

export function Intro() {
  const timer = useRef<number | undefined>(undefined);

  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    document.documentElement.dataset.intro = "done";
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.intro !== "play") return;
    timer.current = window.setTimeout(finish, DURATION_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("keydown", onKey);
    };
  }, [finish]);

  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-ticket">
        <div className="flex items-center justify-between gap-6">
          <span className="font-mono text-xs text-ink-muted">Ticket #0001</span>
          <span className="intro-status">
            <span className="intro-open font-mono text-xs">Open</span>
            <span className="intro-resolved font-mono text-xs">Resolved</span>
          </span>
        </div>
        <p className="mt-5 text-2xl font-semibold text-ink">Welcome.</p>
        <p className="mt-1 text-ink-muted">Request: show me what Mark builds.</p>
        <div className="intro-bar mt-6" />
      </div>
      <button type="button" onClick={finish} className="intro-skip tap font-mono text-xs text-ink-muted" tabIndex={-1}>
        Skip
      </button>
    </div>
  );
}

/** Inline, runs before paint. Kept tiny and dependency-free. */
export const introBootScript = `try{var d=document.documentElement;if(!sessionStorage.getItem("intro-seen")&&!navigator.webdriver&&!/^\\/lab\\/[^\\/]+\\/site(\\/|$)/.test(location.pathname)){d.dataset.intro="play";sessionStorage.setItem("intro-seen","1")}}catch(e){}`;
