"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nav, site } from "@/content/site";
import { SoundToggle } from "@/components/sound/SoundToggle";

/** The header bar and its full-screen menu. The bar steps aside while scrolling down and returns on the way up. */
export function SiteBar() {
  const menu = useRef<HTMLDialogElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY;
      if (Math.abs(y - last) < 12) return;
      setAway(y > last && y > innerHeight * 0.5);
      last = y;
    };
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const close = () => menu.current?.close();
  return (
    <>
      <header className={`site-bar${away ? " away" : ""}`}>
        <Link href="/">{site.shortName}</Link>
        <button type="button" aria-haspopup="dialog" data-sound="open" onClick={() => menu.current?.showModal()}>Menu</button>
        <Link href="/#contact">Contact</Link>
        <SoundToggle />
      </header>
      <dialog ref={menu} className="menu" aria-label="Menu" data-lenis-prevent="">
        <div className="menu-in">
          <div className="menu-top"><button type="button" data-sound="close" onClick={close}>Close</button></div>
          <nav aria-label="Main">
            <ul className="menu-links">
              {nav.map((n, i) => (
                <li key={n.href} style={{ "--i": i } as React.CSSProperties}><Link href={n.href} onClick={close}>{n.label}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="menu-foot">
            <a href={`mailto:${site.email}`} className="text-link tap">{site.email}</a>
            <a href={site.github} className="text-link tap">GitHub</a>
            <a href={site.linkedin} className="text-link tap">LinkedIn</a>
            <Link href="/ai" className="text-link tap" onClick={close}>Plain-text version</Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
