"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const COLS = 8;

/** Staircase wipe on page changes: cobalt columns lift away left to right.
 *  The first load is left to the welcome intro, so this only plays on navigation. */
export function StairWipe() {
  const pathname = usePathname();
  const first = useRef(true);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setRun((n) => n + 1);
  }, [pathname]);
  if (!run) return null;
  return (
    <div key={run} className="stair" aria-hidden="true">
      {Array.from({ length: COLS }, (_, i) => <span key={i} style={{ ["--i" as string]: i }} />)}
    </div>
  );
}
