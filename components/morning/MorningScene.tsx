"use client";
import { useEffect } from "react";
import { morning, path } from "@/content/morning";
import { cue } from "@/lib/cue";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** The sun is up here, and the picture holds so the words can be read. */
const HOLD = 0.84;
export type Look = { cy: number; r: number; sx: number; sy: number; p: number };

/** Ties the sunrise to the scroll and hands the letters the edge of the Earth and the place of the sun. */
export function MorningScene() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".mor")!, video = root.querySelector("video")!, foot = root.querySelector<HTMLElement>(".mor-foot")!, ships = root.querySelector<HTMLElement>(".mor-ships")!, time = root.querySelector<HTMLElement>(".mor-time")!;
    const tell = () => { time.textContent = `It is ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })} in Metro Manila right now.`; };
    tell();
    const clock = setInterval(tell, 20000), ac = new AbortController(), { signal } = ac;
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio: 4/5)");
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (mq.matches || saver) return () => clearInterval(clock);
    root.classList.add("live");
    const rise = cue("earth", 0.42);
    let raf = 0, last = 0, p = 0, near = false, seen = false, ready = false, letters: { draw(l: Look, dt: number, mx: number, my: number): boolean; stop(): void } | undefined, mx = -1e4, my = -1e4;

    const load = () => {
      ready = false;
      video.style.opacity = "0";
      video.preload = "auto";
      video.src = `${morning.clip}-${tall.matches ? "tall" : innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide"}-${morning.version}.mp4`;
      video.play().then(() => video.pause()).catch(() => {});
    };
    const look = (u: number): Look => {
      const t = path[tall.matches ? "tall" : "wide"], i = Math.min(t.length - 2, Math.floor(u * (t.length - 1))), a = t[i], b = t[i + 1], k = clamp((u - a[0]) / (b[0] - a[0])), m = (n: 1 | 2 | 3 | 4) => a[n] + (b[n] - a[n]) * k;
      return { cy: m(1), r: m(2), sx: m(3), sy: m(4), p: u };
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const target = clamp(-root.getBoundingClientRect().top / (root.offsetHeight - innerHeight || 1));
      p += (target - p) * (1 - Math.exp(-dt * 10));
      if (Math.abs(target - p) < 0.0005) p = target;
      const u = clamp(p / HOLD);
      if (ready && !video.seeking) {
        const at = u * (video.duration - 0.04);
        if (Math.abs(video.currentTime - at) > 0.012) video.currentTime = at;
      }
      // The letters follow the picture that is on screen, not the one being fetched.
      const shown = ready ? clamp(video.currentTime / (video.duration - 0.04)) : 1;
      const f = clamp((u - 0.7) / 0.16);
      foot.style.opacity = f.toFixed(3);
      foot.style.visibility = f < 0.01 ? "hidden" : "visible";
      // the ships come out of the dark as the light reaches them, and go on with the scroll
      ships.style.opacity = clamp((shown - 0.42) / 0.3).toFixed(3);
      ships.style.transform = `translate3d(${((p - 1) * 14).toFixed(2)}vw, ${((1 - p) * 3).toFixed(2)}vh, 0)`;
      rise(u);
      const moving = letters?.draw(look(shown), dt, mx, my);
      if (seen && (p !== target || moving || (ready && video.seeking))) kick();
    };
    const kick = () => {
      if (raf || !near) return;
      if (!last || performance.now() - last > 100) last = performance.now() - 16;
      raf = requestAnimationFrame(frame);
    };
    video.addEventListener("loadeddata", () => { video.pause(); ready = true; video.style.opacity = "1"; kick(); }, { signal });
    video.addEventListener("seeked", kick, { signal });
    video.addEventListener("error", () => { ready = false; kick(); }, { signal });
    addEventListener("scroll", kick, { signal, passive: true });
    addEventListener("resize", kick, { signal });
    tall.addEventListener("change", () => { if (video.src) load(); kick(); }, { signal });
    root.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mx = e.clientX; my = e.clientY; kick(); } }, { signal, passive: true });
    root.addEventListener("pointerleave", () => { mx = my = -1e4; kick(); }, { signal });
    // Fetched once the visitor is two screens away.
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near && !video.src) {
        load();
        if (window.WebGL2RenderingContext && window.DecompressionStream) void import("./letters").then(({ mountLetters }) => mountLetters(root, signal, kick)).then((l) => { if (signal.aborted) l?.stop(); else { letters = l; kick(); } }).catch(() => {});
      }
      kick();
    }, { rootMargin: "200% 0px" });
    const on = new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); });
    io.observe(root); on.observe(root);
    return () => {
      ac.abort(); clearInterval(clock); io.disconnect(); on.disconnect(); cancelAnimationFrame(raf); letters?.stop();
      video.removeAttribute("src"); video.load();
    };
  }, []);
  return null;
}
