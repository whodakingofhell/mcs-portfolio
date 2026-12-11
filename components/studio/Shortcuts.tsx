"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const KEYS: [string, string][] = [
  ["/", "Open or close this panel"],
  ["W", "Jump to work"],
  ["D", "Jump to design"],
  ["M", "Open the motion page"],
  ["C", "Jump to contact"],
  ["T", "Switch light or dark"],
  ["Esc", "Close"],
];

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** "/" opens a small keyboard panel. Single-key shortcuts can be switched off, and the choice is remembered. */
export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => { try { setOn(localStorage.getItem("mcs-keys") !== "off"); } catch {} }, []);
  const toggleKeys = () => { const next = !on; setOn(next); try { localStorage.setItem("mcs-keys", next ? "on" : "off"); } catch {} };

  useEffect(() => {
    const go = (hash: string) => { setOpen(false); router.push(`/#${hash}`); };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "/" || k === "?") { e.preventDefault(); setOpen((o) => !o); return; }
      if (!on) return;
      if (k === "w") go("work");
      else if (k === "d") go("design");
      else if (k === "c") go("contact");
      else if (k === "m") { setOpen(false); router.push("/motion"); }
      else if (k === "t") document.querySelector<HTMLButtonElement>(".theme-toggle")?.click();
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mcs:shortcuts", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mcs:shortcuts", onOpen); };
  }, [router, on]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={dlg} className="keys-panel" aria-labelledby="keys-title" onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="p-6">
        <h2 id="keys-title" className="font-mono text-xs text-ink-muted">Keyboard</h2>
        <ul className="mt-3 divide-y divide-border">
          {KEYS.map(([k, d]) => (
            <li key={k} className="flex items-center justify-between gap-6 py-2.5 text-sm">
              <span>{d}</span><kbd className="kbd">{k}</kbd>
            </li>
          ))}
        </ul>
        <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={on} onChange={toggleKeys} />
          Single-key shortcuts on
        </label>
        <button type="button" className="keys-close tap mt-3 w-full" onClick={() => setOpen(false)}>Close</button>
      </div>
    </dialog>
  );
}

export function ShortcutHint() {
  return (
    <button type="button" className="keys-hint tap" onClick={() => window.dispatchEvent(new Event("mcs:shortcuts"))}>
      Press <kbd className="kbd">/</kbd> for shortcuts
    </button>
  );
}
