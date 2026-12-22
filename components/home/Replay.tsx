"use client";

/** Back to the first frame of the shot. */
export function Replay() {
  return (
    <button type="button" className="replay" onClick={() => window.dispatchEvent(new Event("mcs:top"))}>
      <span className="display-2">Fall in again</span>
      <span>Back to the galaxy</span>
    </button>
  );
}
