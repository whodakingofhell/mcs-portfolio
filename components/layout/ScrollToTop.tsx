"use client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** Every new page starts at the top. Pinned GSAP sections and smooth scroll on the home page
 *  used to leave the next page clamped to its bottom. Links with a #hash keep their jump. */
export function ScrollToTop() {
  const pathname = usePathname();
  const first = useRef(true);
  const back = useRef(false);
  useEffect(() => {
    // Back and forward keep the browser's own scroll restore.
    const onPop = () => { back.current = true; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (back.current) { back.current = false; return; }
    if (window.location.hash) return;
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    // GSAP pin spacers are torn down a frame later; settle again once they are gone.
    requestAnimationFrame(() => { window.scrollTo(0, 0); html.style.scrollBehavior = prev; });
  }, [pathname]);
  return null;
}
