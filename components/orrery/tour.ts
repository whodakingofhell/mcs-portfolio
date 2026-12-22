/** Plays the page like a film: it scrolls by itself and slows down where there is something to read. Any touch hands the page back. */
import { pace, planets } from "@/content/orrery";

type Leg = [to: number, seconds: number];

export function playTour(done: () => void, late: (share: number) => void) {
  const H = innerHeight, y = (e: Element) => e.getBoundingClientRect().top + scrollY, hello = document.getElementById("hello")!, letter = document.getElementById("contact")!, end = document.getElementById("morning")!;
  const legs: Leg[] = [];
  planets.forEach((_, i) => {
    const at = (p: number) => (pace.hero + (i + p) * pace.stop) * H;
    legs.push([at(0.34), i ? 1.5 : 2.2], [at(0.44), 1.4], [at(0.76), 1.1], [at(0.84), 1.7]);
  });
  const h = y(hello), hl = hello.offsetHeight - H;
  legs.push([h + hl * 0.12, 1.8], [h + hl * 0.5, 3.6], [h + hl * 0.84, 3.6], [h + hl * 0.92, 1.8]);
  legs.push([y(letter) + H * 0.1, 1.6], [y(letter) + H * 0.2, 1]);
  const m = y(end), ml = end.offsetHeight - H;
  legs.push([m, 1.4], [m + ml, 6.5]);
  const all = legs.reduce((s, l) => s + l[1], 0), t0 = performance.now(), from = scrollY, ac = new AbortController();
  // speeds are matched where two legs meet, so it never stops dead between them
  const xs = [0], ys = [from];
  for (const [to, s] of legs) { xs.push(xs[xs.length - 1] + s); ys.push(to); }
  const slope = xs.map((_, i) => { if (!i || i === xs.length - 1) return 0; const a = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]), b = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  let raf = 0, i = 0;
  const stop = () => { cancelAnimationFrame(raf); ac.abort(); done(); };
  const step = (now: number) => {
    const t = Math.min(all, (now - t0) / 1000);
    while (i < xs.length - 2 && t > xs[i + 1]) i++;
    const d = xs[i + 1] - xs[i], k = Math.min(1, (t - xs[i]) / d), k2 = k * k, k3 = k2 * k;
    scrollTo({ top: (2 * k3 - 3 * k2 + 1) * ys[i] + (k3 - 2 * k2 + k) * d * slope[i] + (3 * k2 - 2 * k3) * ys[i + 1] + (k3 - k2) * d * slope[i + 1], behavior: "instant" });
    late(t / all);
    if (t < all) raf = requestAnimationFrame(step); else stop();
  };
  for (const n of ["wheel", "touchstart", "keydown", "mousedown", "resize"] as const) addEventListener(n, (e) => { if (!(e.target instanceof Element && e.target.closest(".orr-tour"))) stop(); }, { signal: ac.signal, passive: true });
  raf = requestAnimationFrame(step);
  return stop;
}
