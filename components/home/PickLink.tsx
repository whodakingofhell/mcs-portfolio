"use client";
import { usePathname } from "next/navigation";

/** Jumps to the contact form with the right choice already picked. From another page the choice travels in the address. */
export function PickLink({ pick, children }: { pick: string; children: React.ReactNode }) {
  const home = usePathname() === "/";
  return (
    <a href={home ? "#contact" : `/?for=${encodeURIComponent(pick)}#contact`} className="btn-primary" onClick={() => window.dispatchEvent(new CustomEvent("mcs:pick", { detail: pick }))}>
      {children}
    </a>
  );
}
