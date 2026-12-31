"use client";

import { usePathname } from "next/navigation";
import { DemoBack } from "./DemoBack";

/** Concept demo sites (/lab/<slug>/site) are full-screen mockups of another brand, so the portfolio chrome steps aside there. */
export const isDemoPath = (p: string | null) => !!p && /^\/lab\/[^/]+\/site(\/|$)/.test(p);

export function ChromeGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/films" || isDemoPath(path) ? null : <>{children}</>;
}

/** Rendered once in the root layout: the way back to the portfolio on demo pages only. */
export function DemoBackGate() {
  return isDemoPath(usePathname()) ? <DemoBack /> : null;
}
