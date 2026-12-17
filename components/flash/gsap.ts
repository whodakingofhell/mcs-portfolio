"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let ready = false;
/** GSAP with ScrollTrigger registered once (client only). */
export function getGsap() {
  if (!ready && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    ready = true;
  }
  return { gsap, ScrollTrigger };
}

/** Motion runs only for people who haven't asked for reduced motion. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Pinned, scroll-scrubbed scenes need a wide, tall enough screen. */
export const DESKTOP = "(min-width: 64rem) and (min-height: 40rem)";
/** Phones and small tablets: lighter, unpinned versions of the same scenes. */
export const PHONE = "(max-width: 63.99rem)";
