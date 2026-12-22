"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

/** Runs in <head> before paint so the page never flashes the wrong theme. */
export const themeBootScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t="dark"}document.documentElement.dataset.theme=t}catch(e){}if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("motion");setTimeout(function(){window.mcsLive||document.documentElement.classList.remove("motion")},6000)}`;

/** Light/dark switch. Starts dark; a click is remembered. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    setTheme(next);
  }

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      className="theme-toggle text-link tap"
    >
      {dark ? "Light theme" : "Dark theme"}
    </button>
  );
}
