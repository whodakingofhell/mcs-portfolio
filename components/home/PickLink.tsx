"use client";

/** Jumps to the contact form with the right choice already picked. */
export function PickLink({ pick, children }: { pick: string; children: React.ReactNode }) {
  return (
    <a href="#contact" className="btn-primary" onClick={() => window.dispatchEvent(new CustomEvent("mcs:pick", { detail: pick }))}>
      {children}
    </a>
  );
}
