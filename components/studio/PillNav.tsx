"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { nav } from "@/content/site";
import { Scramble } from "./Scramble";

/** Pill nav: the pill for the section in view (or the page you're on) fills solid. */
export function PillNav() {
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (pathname !== "/") {
      const hit = nav.find((n) => !n.href.includes("#") && pathname.startsWith(n.href));
      setActive(hit ? hit.href : pathname.startsWith("/work") ? "/#work" : pathname.startsWith("/design") ? "/#design" : null);
      return;
    }
    const ids = new Set(nav.filter((n) => n.href.startsWith("/#")).map((n) => n.href.slice(2)));
    // Watch every section, so a section that isn't in the nav clears the active pill.
    const els = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(ids.has(vis[0].target.id) ? `/#${vis[0].target.id}` : null);
      else if (window.scrollY < 200) setActive(null);
    }, { rootMargin: "-40% 0px -55% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [pathname]);
  return (
    <nav aria-label="Primary" className="order-3 w-full md:order-none md:ml-auto md:w-auto">
      <ul className="pill-nav">
        {nav.map((item) => (
          <li key={item.href}>
            <a href={item.href} className="pill" aria-current={active === item.href ? (item.href.includes("#") ? "location" : "page") : undefined}>
              <Scramble text={item.label} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
