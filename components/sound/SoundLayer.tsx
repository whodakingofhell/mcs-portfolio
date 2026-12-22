"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { begin, expectIntro, moving, pageShown, play, setScene } from "@/lib/sound";
import { SoundChoice } from "./SoundChoice";

const PRESSABLE = "a[href], button, summary, select, [role=button], input[type=checkbox], input[type=radio]";

/** Which sound a press makes. Runs before the click is handled, so aria-expanded still shows the old state. */
function soundFor(el: Element) {
  if (el.matches("details[open] > summary")) return "close";
  const set = el.closest<HTMLElement>("[data-sound]")?.dataset.sound;
  if (set) return set;
  if (el.matches("summary")) return "open";
  const open = el.getAttribute("aria-expanded");
  return open === null ? "tap" : open === "true" ? "close" : "open";
}

/** Connects the page to lib/sound: presses, scene cues, scroll speed and the first-visit choice. Rendered once, in the layout. */
export function SoundLayer() {
  const path = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    expectIntro();
    const ac = new AbortController(), { signal } = ac;
    let y = scrollY, at = 0;
    const press = (e: Event) => {
      const el = e.target instanceof Element ? e.target.closest(PRESSABLE) : null;
      // The sound buttons start audio themselves.
      if (el?.closest("[data-sound=none]")) return;
      begin();
      if (el && !el.matches(":disabled, [aria-disabled=true]")) void play(soundFor(el));
    };
    document.addEventListener("click", press, { signal, capture: true });
    addEventListener("keydown", (e) => { if (!/^(Tab|Shift|Control|Alt|Meta|Escape)$/.test(e.key)) begin(); }, { signal });
    addEventListener("mcs:sound", (e) => void play(String((e as CustomEvent).detail)), { signal });
    addEventListener("scroll", () => {
      const now = performance.now();
      if (now - at < 50) return;
      if (at && now - at < 400) moving(Math.abs(scrollY - y) / (now - at));
      y = scrollY;
      at = now;
    }, { signal, passive: true });
    document.addEventListener("visibilitychange", pageShown, { signal });
    return () => ac.abort();
  }, []);

  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      setScene(seen.size > 0);
    }, { rootMargin: "-2px" }); // a scene that only touches the edge of the screen is over
    if (path === "/") document.querySelectorAll("#top.op-dive, #hello, .shot, [data-galaxy]").forEach((e) => io.observe(e));
    return () => {
      io.disconnect();
      setScene(false);
    };
  }, [path]);

  return ready && path === "/" ? <SoundChoice /> : null;
}
