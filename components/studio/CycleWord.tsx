"use client";
import { useEffect, useState } from "react";

/** One word in a pill that swaps every few seconds. Screen readers get the full list once. */
export function CycleWord({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % words.length), 2400);
    return () => window.clearInterval(t);
  }, [words.length]);
  return (
    <>
      <span className="cycle-pill" aria-hidden="true">
        <span key={i} className="cycle-word">{words[i]}</span>
      </span>
      <span className="sr-only">{words.join(", ")}</span>
    </>
  );
}
