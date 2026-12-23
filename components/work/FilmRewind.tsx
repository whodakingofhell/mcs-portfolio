"use client";
import { useEffect, useRef } from "react";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/**
 * The page opens on the last picture of the film. Scrolling runs it backwards, so the camera leaves the way it came in.
 * Large screens only: phones, reduced motion and data saver keep the still, which is the same picture.
 */
export function FilmRewind({ clip, version, to, loop }: { clip: string; version: string; to: number; /** the story ends here; what follows only repeats */ loop?: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current, open = video?.closest<HTMLElement>(".cs-open");
    if (!video || !open) return;
    const scene = open.querySelector<HTMLElement>(".cs-scene")!, words = open.querySelector<HTMLElement>(".cs-words")!;
    const ac = new AbortController(), { signal } = ac;
    // The same test as the pinned layout in case.css.
    const roomy = matchMedia("(min-width: 60rem) and (min-aspect-ratio: 4/5) and (prefers-reduced-motion: no-preference)");
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    let raf = 0, last = 0, p = 0, ready = false;

    const paint = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 50) / 1000, target = clamp(-open.getBoundingClientRect().top / (open.offsetHeight - innerHeight || 1));
      last = now;
      p += (target - p) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - p) < 0.0008) p = target;
      const gone = 1 - soft(0.04, 0.26, p);
      words.style.opacity = gone.toFixed(3);
      words.style.visibility = gone < 0.02 ? "hidden" : "";
      scene.style.opacity = (1 - soft(0.58, 0.9, p)).toFixed(3);
      if (ready && !video.seeking) {
        const end = (loop ?? video.duration) - 0.04, at = end + (to - end) * soft(0, 0.84, p);
        if (Math.abs(video.currentTime - at) > 0.012) video.currentTime = at;
        else video.style.opacity = "1";
      }
      if (p !== target || (ready && video.seeking)) kick();
    };
    const kick = () => {
      if (raf || !roomy.matches) return;
      if (performance.now() - last > 100) last = performance.now() - 16;
      raf = requestAnimationFrame(paint);
    };
    const load = () => {
      if (!roomy.matches || saver || video.hasAttribute("src")) return;
      video.src = `${clip}-${innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide"}-${version}.mp4`;
      video.preload = "auto";
      video.load();
    };
    const fit = () => {
      if (roomy.matches) { load(); kick(); return; }
      cancelAnimationFrame(raf);
      raf = 0;
      for (const e of [scene, words, video]) e.removeAttribute("style");
    };
    video.addEventListener("loadeddata", () => { ready = true; kick(); }, { signal });
    video.addEventListener("seeked", () => { video.style.opacity = "1"; kick(); }, { signal });
    video.addEventListener("error", () => { ready = false; video.style.opacity = ""; }, { signal });
    addEventListener("scroll", kick, { signal, passive: true });
    addEventListener("resize", kick, { signal });
    roomy.addEventListener("change", fit, { signal });
    // The words and the still come first. The film follows once the page has finished loading.
    if (document.readyState === "complete") load(); else addEventListener("load", load, { signal, once: true });
    kick();
    return () => {
      ac.abort();
      cancelAnimationFrame(raf);
      video.removeAttribute("src");
      video.load();
    };
  }, [clip, version, to, loop]);
  return <video ref={ref} muted playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1} aria-hidden="true" />;
}
