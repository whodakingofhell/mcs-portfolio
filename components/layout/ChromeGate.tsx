"use client";

import { usePathname } from "next/navigation";

/** Concept demo sites (/lab/<slug>/site) are full-screen mockups of another brand, so the portfolio chrome steps aside there. */
export const isDemoPath = (p: string | null) => !!p && /^\/lab\/[^/]+\/site(\/|$)/.test(p);

export function ChromeGate({ children }: { children: React.ReactNode }) {
  return isDemoPath(usePathname()) ? null : <>{children}</>;
}
