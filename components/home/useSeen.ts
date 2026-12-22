"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element has been on screen by `ratio`. */
export function useSeen<T extends HTMLElement>(ratio = 0.3) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); }, { threshold: ratio });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ratio, seen]);
  return [ref, seen] as const;
}
