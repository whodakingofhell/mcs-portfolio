"use client";
import { useEffect } from "react";
import { hello } from "@/content/home";

/** Turns the plain introduction into the pinned 3D one. Its code and files load once the visitor is under way. */
export function HelloScene() {
  useEffect(() => {
    const section = document.querySelector<HTMLElement>("#hello");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGL2RenderingContext || !window.DecompressionStream || !window.OffscreenCanvas;
    if (!section || still || document.documentElement.classList.contains("op-still")) return;
    const ac = new AbortController(), q = (s: string) => section.querySelector<HTMLElement>(s)!;
    let off: (() => void) | null = null;
    const plain = () => { if (!ac.signal.aborted) section.removeAttribute("data-live"); };
    section.dataset.live = "";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./helloScene")
        .then(({ mountHello }) => mountHello({
          section, canvas: q("canvas") as unknown as HTMLCanvasElement, say: q(".hello-say"), panel: q(".hello-panel"), lines: [...hello.lines], name: [...hello.nameLines],
        }, ac.signal))
        .then((stop) => { if (ac.signal.aborted) stop?.(); else if (stop) off = stop; else plain(); })
        .catch(plain);
    }, { rootMargin: "350% 0px" });
    io.observe(section);
    const enter = () => section.classList.toggle("in", section.getBoundingClientRect().top <= 1);
    enter();
    addEventListener("scroll", enter, { signal: ac.signal, passive: true });
    addEventListener("resize", enter, { signal: ac.signal });
    return () => { ac.abort(); io.disconnect(); off?.(); section.removeAttribute("data-live"); };
  }, []);
  return null;
}
