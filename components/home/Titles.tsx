"use client";
import { useEffect } from "react";

/** Loads the 3D headings when the visitor nears the first one. */
export function Titles() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".home");
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGL2RenderingContext || !window.DecompressionStream) return;
    const ac = new AbortController();
    let off: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./titles").then(({ mountTitles }) => mountTitles(root, ac.signal)).then((stop) => { if (ac.signal.aborted) stop(); else off = stop; }).catch(() => {});
    }, { rootMargin: "250% 0px" });
    io.observe(root);
    return () => { ac.abort(); io.disconnect(); off?.(); };
  }, []);
  return null;
}
