"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DEFAULT_LENS, parseLens } from "@/lib/lens";
import type { LensId } from "@/lib/types";

interface LensContextValue {
  lens: LensId;
  setLens: (lens: LensId) => void;
}

const LensContext = createContext<LensContextValue | null>(null);

/**
 * Holds the active lens. The page renders statically with the default lens,
 * then <LensUrlSync> reads ?lens= on the client. Changing the lens writes it
 * back to the URL so a filtered view can be shared as a link.
 */
export function LensProvider({ children }: { children: React.ReactNode }) {
  const [lens, setLensState] = useState<LensId>(DEFAULT_LENS);

  const setLens = useCallback((next: LensId) => {
    setLensState(next);
    const url = new URL(window.location.href);
    if (next === DEFAULT_LENS) url.searchParams.delete("lens");
    else url.searchParams.set("lens", next);
    window.history.replaceState(null, "", url);
  }, []);

  const value = useMemo(() => ({ lens, setLens }), [lens, setLens]);

  return (
    <LensContext.Provider value={value}>
      <Suspense fallback={null}>
        <LensUrlSync onLens={setLensState} />
      </Suspense>
      {children}
    </LensContext.Provider>
  );
}

function LensUrlSync({ onLens }: { onLens: (lens: LensId) => void }) {
  const lensParam = useSearchParams().get("lens");
  useEffect(() => {
    onLens(parseLens(lensParam));
  }, [lensParam, onLens]);
  return null;
}

export function useLens(): LensContextValue {
  const ctx = useContext(LensContext);
  if (!ctx) throw new Error("useLens must be used inside <LensProvider>");
  return ctx;
}
