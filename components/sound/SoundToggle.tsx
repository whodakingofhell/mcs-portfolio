"use client";
import { setSound } from "@/lib/sound";
import { useSound } from "./useSound";
import "./sound.css";

/** Sound switch for the header. It takes the text colour around it. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSound() === "on";
  return (
    <button type="button" data-sound="none" aria-pressed={on} onClick={() => setSound(!on)} className={`sound-toggle ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7.5v5h3l4 3.5V4L6 7.5z" fill="currentColor" />
        {on ? <path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.3 5a7 7 0 0 1 0 10" /> : <path d="m13.5 7.8 4.4 4.4m0-4.4-4.4 4.4" />}
      </svg>
      <span className="sound-word">Sound</span>
      <span className="sound-state" aria-hidden="true">{on ? "on" : "off"}</span>
    </button>
  );
}
