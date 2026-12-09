/**
 * Tiny timeline helper on top of the Web Animations API.
 * Every track loops over the same duration, so all pieces stay in sync.
 * Only transform and opacity are animated (project motion rule).
 */
export type Frame = { opacity?: number; transform?: string };
export type Step = { at: number; dur: number; to: Frame; ease?: string };
export type Track = { el: Element | null; from: Frame; steps: Step[] };
export type Timeline = { duration: number; stillAt: number; tracks: Track[] };

export const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
export const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";

export function track(el: Element | null, from: Frame, ...steps: Step[]): Track {
  return { el, from, steps };
}

export function step(at: number, dur: number, to: Frame, ease = EASE): Step {
  return { at, dur, to, ease };
}

function frames(t: Track, duration: number): Keyframe[] {
  const clamp = (n: number) => Math.min(1, Math.max(0, n / duration));
  let cur: Frame = { ...t.from };
  const out: Keyframe[] = [{ ...cur, offset: 0 }];
  let end = 0;
  for (const s of [...t.steps].sort((a, b) => a.at - b.at)) {
    // Steps on one track run in sequence: an overlapping step waits for the previous one.
    const at = Math.max(s.at, end);
    end = at + s.dur;
    out.push({ ...cur, offset: clamp(at), easing: s.ease ?? EASE });
    cur = { ...cur, ...s.to };
    out.push({ ...cur, offset: clamp(end) });
  }
  out.push({ ...cur, offset: 1 });
  return out;
}

/**
 * Reduced-motion version of a track: nothing slides or scales.
 * A step that fades and moves snaps to its end position first, then fades.
 * A step that only moves fades out, jumps while invisible, and fades back in.
 */
function fadeFrames(t: Track, duration: number): Keyframe[] {
  const clamp = (n: number) => Math.min(1, Math.max(0, n / duration));
  const steps = [...t.steps].sort((a, b) => a.at - b.at);
  let cur: Frame = { opacity: 1, ...t.from };
  const first = steps.find((s) => s.to.transform !== undefined);
  if (first && first.to.opacity !== undefined) cur.transform = first.to.transform;
  const out: Keyframe[] = [{ ...cur, offset: 0 }];
  let end = 0;
  for (const s of steps) {
    const at = Math.max(s.at, end);
    end = at + s.dur;
    const moves = s.to.transform !== undefined && s.to.transform !== cur.transform;
    if (moves && s.to.opacity === undefined && (cur.opacity ?? 1) > 0) {
      const mid = clamp(at + s.dur / 2);
      out.push({ ...cur, offset: clamp(at) });
      out.push({ ...cur, opacity: 0, offset: mid });
      cur = { ...cur, transform: s.to.transform };
      out.push({ ...cur, opacity: 0, offset: mid });
      out.push({ ...cur, offset: clamp(end) });
    } else {
      out.push({ ...cur, offset: clamp(at) });
      cur = { ...cur, transform: s.to.transform ?? cur.transform };
      out.push({ ...cur, offset: clamp(at) }); // jump, never a slide
      cur = { ...cur, ...s.to };
      out.push({ ...cur, offset: clamp(end) });
    }
  }
  out.push({ ...cur, offset: 1 });
  return out;
}

/**
 * opacityOnly: the reduced-motion version. Nothing slides or scales; pieces only
 * fade in and out in the same order, so the story still reads without motion.
 */
export function startTimeline(tl: Timeline, opacityOnly = false): Animation[] {
  return tl.tracks
    .filter((t): t is Track & { el: Element } => t.el !== null)
    .map((t) => {
      const kf = opacityOnly ? fadeFrames(t, tl.duration) : frames(t, tl.duration);
      const a = t.el.animate(kf, {
        duration: tl.duration,
        iterations: Infinity,
        fill: "both",
      });
      a.pause();
      return a;
    });
}

/** Whole-scene fade so element resets at the loop seam are never seen. */
export function sceneFade(el: Element | null, duration: number): Track {
  return track(el, { opacity: 0 }, step(0, 400, { opacity: 1 }), step(duration - 600, 500, { opacity: 0 }));
}
