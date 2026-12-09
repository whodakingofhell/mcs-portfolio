"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Looping Blender render for one project (light and dark versions).
 * Plays muted and inline while on screen; reduced motion shows the still frame.
 * Files: public/3d/<name>-<theme>.{webm,mp4,jpg}
 */
type Clip = { mp4: string; webm?: string; poster: string };

/** Theme-aware Blender loop (name) or a single clip (clip). */
export function StageRender({
  name,
  clip,
  label,
  caption = "3D render made for this site",
}: {
  name?: string;
  clip?: Clip;
  label: string;
  caption?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [still, setStill] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "dark" ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => mo.disconnect();
  }, []);

  // Play only while visible, so four loops never decode at once.
  useEffect(() => {
    const v = video.current;
    if (!v || still || paused) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio > 0.2) v.play().catch(() => {});
      else v.pause();
    }, { threshold: [0, 0.2] });
    io.observe(v);
    return () => io.disconnect();
  }, [still, theme, paused]);

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (paused) v.play().catch(() => {});
    else v.pause();
    setPaused(!paused);
  }

  const base = `/3d/${name}-${theme}`;
  const src: Clip = clip ?? { mp4: `${base}.mp4`, webm: `${base}.webm`, poster: `${base}.jpg` };
  return (
    <figure className="stage-render grid gap-2">
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src.poster} alt={label} width={640} height={480} className="block h-auto w-full" />
      ) : (
        <video
          key={clip ? "clip" : theme}
          ref={video}
          muted
          loop
          playsInline
          preload="metadata"
          poster={src.poster}
          aria-label={label}
          width={640}
          height={480}
          className="block h-auto w-full"
        >
          {src.webm && <source src={src.webm} type="video/webm" />}
          <source src={src.mp4} type="video/mp4" />
        </video>
      )}
      <figcaption className="flex items-center justify-between gap-4">
        <span className="font-mono text-xs text-ink-muted">{caption}</span>
        {!still && (
          <button type="button" onClick={toggle} className="text-link tap text-sm">
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
