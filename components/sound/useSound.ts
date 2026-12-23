"use client";
import { useSyncExternalStore } from "react";
import { onSoundChange, soundChoice } from "@/lib/sound";

/** "on", "off", or null while the visitor has not chosen (and on the server). */
export const useSound = () => useSyncExternalStore(onSoundChange, soundChoice, () => null);
