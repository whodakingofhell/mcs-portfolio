"use client";

import { useEffect, useRef } from "react";

/** Rendered star lantern on black. Plays only on screen; a still frame when reduced motion is on. */
export function StarLoop({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "20%" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} className="star" muted loop playsInline preload="none" poster={`/star/${name}.webp`} aria-hidden="true" tabIndex={-1} width={600} height={600}>
      <source src={`/star/${name}-1200.webm`} type="video/webm" media="(min-width: 60rem)" />
      <source src={`/star/${name}-1200.mp4`} type="video/mp4" media="(min-width: 60rem)" />
      <source src={`/star/${name}.webm`} type="video/webm" />
      <source src={`/star/${name}.mp4`} type="video/mp4" />
    </video>
  );
}
