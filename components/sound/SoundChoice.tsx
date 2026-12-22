"use client";
import { useEffect, useState } from "react";
import { setSound } from "@/lib/sound";
import { useSound } from "./useSound";
import "./sound.css";

/** First visit only: with or without sound. It never blocks the page. Scrolling past it means silent, and it asks again next time. */
export function SoundChoice() {
  const choice = useSound();
  const [top, setTop] = useState(false);
  useEffect(() => {
    if (choice) return;
    const look = () => setTop(!!document.querySelector(".op-dive") && scrollY < innerHeight * 0.25);
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, [choice]);
  if (choice || !top) return null;
  return (
    <div className="sound-choice" role="region" aria-label="Sound" data-sound="none">
      <button type="button" className="sound-yes" onClick={() => setSound(true)}>Enter with sound</button>
      <button type="button" onClick={() => setSound(false)}>Enter silent</button>
    </div>
  );
}
