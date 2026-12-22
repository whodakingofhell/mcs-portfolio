"use client";
import { useEffect, useRef } from "react";
import { cue } from "@/lib/cue";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The clip ends here and holds, so the project can be read before the page moves on. */
const HOLD = 0.8;
/** The first frames are plain white, which the shot before has already shown. */
const SKIP = 0.03;

/** Ties the clip to the scroll. The stills underneath stand in until it is ready, or if it never is. */
export function ShotClip({ clip, version, early }: { clip: string; version: string; early: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current, root = video?.closest<HTMLElement>(".shot");
    if (!video || !root) return;
    const ac = new AbortController(), { signal } = ac;
    const skip = early ? 0 : SKIP;
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), tallQuery = matchMedia("(max-aspect-ratio: 4/5)");
    const shell = root.querySelector<HTMLElement>(".shot-window")!, words = Array.from(root.querySelectorAll<HTMLElement>(".shot-line span"));
    const [first, second] = Array.from(root.querySelectorAll<HTMLElement>(".shot-panel"));
    const cues = [cue("land", 0.68)];
    // The clock's three bells light up one after another.
    if (root.id === "booking") cues.push(cue("bell1", 0.684), cue("bell2", 0.72), cue("bell3", 0.756));
    let raf = 0, last = 0, p = 0, near = false, ready = false;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

    const load = () => {
      ready = false;
      video.style.opacity = "0";
      if (mq.matches || saveData || !near) return;
      // "mid" is the wide clip at laptop size: as sharp there, and lighter to fetch.
      const kind = tallQuery.matches ? "tall" : version !== "v1" && innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide";
      video.preload = "auto";
      video.src = `${clip}-${kind}-${version}.mp4`;
      // iPhones only fetch frames after a play call. Muted inline clips may do that without a tap.
      video.play().then(() => video.pause()).catch(() => {});
    };
    const set = (el: HTMLElement, v: number) => {
      el.style.opacity = v.toFixed(3);
      el.style.visibility = v < 0.01 ? "hidden" : "visible";
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const top = root.getBoundingClientRect().top, track = root.offsetHeight - innerHeight || 1, lead = early ? innerHeight * 0.55 : 0, target = clamp((lead - top) / (track + lead));
      // The shot before stays in view until its cloud has closed. Then this frame, also white, takes its place.
      root.classList.toggle("shot-on", top <= 0);
      p += (target - p) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - p) < 0.0005) p = target;
      if (ready && !video.seeking) {
        const at = (skip + (1 - skip) * clamp(p / HOLD)) * (video.duration - 0.04);
        if (Math.abs(video.currentTime - at) > 0.012) video.currentTime = at;
      }
      const stills = first.querySelector<HTMLElement>(".shot-still")!, house = second.querySelector<HTMLElement>(".shot-still")!;
      set(stills, ready ? 0 : ss(0.04, 0.16, p) * (1 - ss(0.5, 0.62, p)));
      set(house, ready ? 0 : ss(0.5, 0.62, p));
      const line = first.querySelector<HTMLElement>(".shot-text");
      if (line) set(line, ss(0.14, 0.17, p) * (1 - ss(0.42, 0.48, p)));
      words.forEach((w, i) => (w.style.opacity = mix(0.22, 1, ss(0, 1, (p - 0.15) / 0.2 * (words.length + 4) / 4 - i / 4)).toFixed(2)));
      set(second.querySelector<HTMLElement>(".shot-text")!, ss(0.7, 0.78, p));
      for (const c of cues) c(p);
      // The shot closes into a window on white before the page goes on.
      const out = ss(0.88, 1, p);
      shell.style.transform = out ? `scale(${mix(1, tallQuery.matches ? 0.86 : 0.74, out).toFixed(4)})` : "";
      shell.style.borderRadius = `${(out * 2.5).toFixed(2)}rem`;
      if (p !== target || (ready && video.seeking)) kick();
    };
    const kick = () => {
      if (raf || mq.matches || !near) return;
      if (!last || performance.now() - last > 100) last = performance.now() - 16;
      raf = requestAnimationFrame(frame);
    };
    const reset = () => {
      if (mq.matches) for (const e of root.querySelectorAll<HTMLElement>(".shot-still, .shot-text, .shot-window, .shot-line span")) e.removeAttribute("style");
      load();
      kick();
    };
    video.addEventListener("loadeddata", () => {
      video.pause();
      ready = true;
      video.style.opacity = "1";
      kick();
    }, { signal });
    video.addEventListener("seeked", kick, { signal });
    video.addEventListener("error", () => { ready = false; kick(); }, { signal });
    addEventListener("scroll", kick, { signal, passive: true });
    addEventListener("resize", kick, { signal });
    mq.addEventListener("change", reset, { signal });
    tallQuery.addEventListener("change", reset, { signal });
    // The clip is only fetched once the visitor is two screens away.
    const io = new IntersectionObserver(([e]) => {
      const was = near;
      near = e.isIntersecting;
      if (near && !was) {
        if (!video.src) load();
        kick();
      }
    }, { rootMargin: "200% 0px" });
    io.observe(root);
    return () => {
      ac.abort();
      io.disconnect();
      cancelAnimationFrame(raf);
      video.removeAttribute("src");
      video.load();
    };
  }, [clip, version, early]);
  return <video ref={ref} className="shot-clip" muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />;
}
