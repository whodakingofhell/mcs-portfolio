"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Marks lines and headings as they come into view. CSS does the moving. */
export function Reveals() {
  const path = usePathname();
  useEffect(() => {
    (window as { mcsLive?: boolean }).mcsLive = true;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".rise:not(.in), .rule:not(.in)").forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [path]);
  return null;
}
