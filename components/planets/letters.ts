import type { Stop } from "@/content/planets";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Scroll window of one stop in which the letters come in and leave again. */
const windows: Record<Stop["kind"], readonly [number, number, number, number]> = {
  map: [0.35, 0.47, 0.73, 0.8],
  sky: [0.07, 0.32, 0.64, 0.86],
  planet: [0.07, 0.27, 0.68, 0.84],
  project: [0.58, 0.75, 0.92, 0.985],
  back: [0.24, 0.54, 0.84, 0.965],
};

/** Where the galaxy's centre is in the picture, for every tenth of its clip. From cam() in blender/planets/galaxy.py. */
const core = {
  wide: [[0.494, 0.481], [0.493, 0.481], [0.5, 0.489], [0.543, 0.503], [0.632, 0.453], [0.738, 0.283], [0.8, 0.052], [0.788, -0.116], [0.721, -0.181], [0.642, -0.204], [0.579, -0.243]],
  tall: [[0.493, 0.493], [0.492, 0.493], [0.5, 0.496], [0.55, 0.501], [0.653, 0.483], [0.776, 0.42], [0.849, 0.336], [0.834, 0.274], [0.756, 0.25], [0.665, 0.241], [0.591, 0.227]],
} as const;

const GW = 32, GH = 18;

/**
 * The title's letters as part of the scene. They ride in on it and leave with it, and each one takes the colour of the light around it.
 * Only 2D scaling is used, so the browser redraws the glyphs at every size and they stay sharp.
 */
export function letterflight(item: HTMLElement, stop: Stop, video: HTMLVideoElement, still: HTMLImageElement) {
  const els = Array.from(item.querySelectorAll<HTMLElement>(".voyage-words h2 i")), n = els.length;
  // A fixed shuffle, so the order never changes between visits.
  const chance = els.map((_, i) => ((Math.sin((i + 1) * 12.9898) * 43758.5453) % 1 + 1) % 1);
  const tint = els.map(() => [223, 234, 255]);
  let W = 1, H = 1, home: { x: number; y: number; h: number }[] = [], sampled = 0, resting = false;
  let light: CanvasRenderingContext2D | null = null, grid: Uint8ClampedArray | null = null;

  const measure = () => {
    for (const e of els) e.style.transform = "";
    const box = item.getBoundingClientRect();
    W = box.width || 1;
    H = box.height || 1;
    home = els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, h: r.height }; });
    resting = false;
    sampled = 0;
  };
  const clear = () => { for (const e of els) e.removeAttribute("style"); resting = false; };

  /** A tiny copy of the picture as it is on screen: enough to know the colour of the light at each letter. */
  const sample = (live: boolean) => {
    const src = live ? video : still, sw = live ? video.videoWidth : still.naturalWidth, sh = live ? video.videoHeight : still.naturalHeight;
    if (!sw || !sh || (live && video.readyState < 2)) return;
    if (!light) {
      const c = document.createElement("canvas");
      c.width = GW;
      c.height = GH;
      light = c.getContext("2d", { willReadFrequently: true });
    }
    if (!light) return;
    const k = Math.max(W / sw, H / sh), cw = W / k, ch = H / k;
    light.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, GW, GH);
    grid = light.getImageData(0, 0, GW, GH).data;
  };
  const colour = (i: number, x: number, y: number) => {
    if (!grid) return tint[i];
    const u = Math.floor(clamp(x / W) * (GW - 1)), v = Math.floor(clamp(y / H) * (GH - 1));
    let r = 0, g = 0, b = 0;
    for (let q = -2; q <= 2; q++) for (let w = -1; w <= 1; w++) {
      const o = (Math.min(GH - 1, Math.max(0, v + q)) * GW + Math.min(GW - 1, Math.max(0, u + w))) * 4;
      r += grid[o];
      g += grid[o + 1];
      b += grid[o + 2];
    }
    const top = Math.max(r, g, b), k = clamp(top / 15 / 40) * 0.62;
    // Bright enough to read on black, but in the scene's own hue. In the dark they are starlight.
    [r, g, b].forEach((c, j) => { tint[i][j] = mix(tint[i][j], mix([223, 234, 255][j], (c / (top || 1)) * 255, k), 0.3); });
    return tint[i];
  };

  /** Returns whether any letter shows. p is the place in the stop, t the place in the clip. */
  const draw = (p: number, t: number, live: boolean) => {
    const [a, b, c, d] = windows[stop.kind];
    if (p <= a || p >= d) {
      if (!resting) for (const e of els) e.style.opacity = "0";
      resting = true;
      return false;
    }
    resting = false;
    const now = performance.now();
    if (now - sampled > 110) { sampled = now; sample(live); }
    const kin = clamp((p - a) / (b - a)), kout = clamp((p - c) / (d - c)), size = Math.min(W, H);
    const map = W / H > 0.8 ? core.wide : core.tall, ratio = W / H > 0.8 ? 16 / 9 : 9 / 16, at = clamp(t) * 10, j = Math.min(9, Math.floor(at));
    const pw = Math.max(W, H * ratio), ox = W / 2 + (mix(map[j][0], map[j + 1][0], at - j) - 0.5) * pw, oy = H / 2 + (mix(map[j][1], map[j + 1][1], at - j) - 0.5) * (pw / ratio);
    els.forEach((e, i) => {
      const { x: tx, y: ty, h } = home[i], f = n > 1 ? i / (n - 1) : 0;
      const order = stop.letters === "lamps" ? chance[i] : f;
      const k = ss(0, 1, clamp(kin * 1.55 - order * 0.55)), q = ss(0, 1, clamp(kout * 1.45 - order * 0.45)), e0 = 1 - k;
      let x = tx, y = ty, s = 1, turn = 0, o = ss(0, 0.35, k), extra = "", dark = 0, glow = 0;
      if (stop.letters === "arms" || stop.letters === "back") {
        // Out of the galaxy's arms: round its centre on a closing spiral, small as its star clouds until they arrive.
        const dx = tx - ox, dy = ty - oy, m = e0, r = mix(Math.hypot(dx, dy), size * (0.16 + 0.26 * f), m), th = Math.atan2(dy, dx) + m * (2.5 + f * 1.4);
        x = ox + Math.cos(th) * r;
        y = oy + Math.sin(th) * r * mix(1, 0.72, m);
        // On a narrow screen the arm is wider than the picture, so they keep inside the edges.
        x = Math.min(W - h * 0.3, Math.max(Math.min(tx, h * 0.3), x));
        s = mix(1, 0.2, m);
        turn = m * 1.1;
      } else if (stop.letters === "rings") {
        // Along the ring like its ice, then down into the line.
        const sx = W * (1.06 + f * 0.25), sy = H * 0.4, cx = tx + W * 0.12, cy = H * 0.34;
        x = e0 * e0 * sx + 2 * e0 * k * cx + k * k * tx;
        y = e0 * e0 * sy + 2 * e0 * k * cy + k * k * ty;
        s = mix(1, 0.24, e0);
        turn = e0 * 0.09;
      } else if (stop.letters === "ground") {
        // Lying on the plain, then standing up in the low sun.
        extra = ` translateY(${(h / 2).toFixed(1)}px) scaleY(${Math.max(0.02, Math.sin((k * Math.PI) / 2)).toFixed(3)}) skewX(${(-e0 * 58).toFixed(1)}deg) translateY(${(-h / 2).toFixed(1)}px)`;
        dark = e0 * 0.85;
        o = ss(0, 0.12, k);
      } else if (stop.letters === "dot") {
        // Out of the black dot that crosses the Sun.
        x = mix(tx, W * 0.5, e0);
        y = mix(ty, H * 0.6, e0) - Math.sin(k * Math.PI) * H * 0.05;
        s = mix(1, 0.03, e0);
        dark = ss(0.15, 0.75, e0);
        o = k > 0.001 ? 1 : 0;
      } else if (stop.letters === "lamps") {
        // Lit one by one, like the towns and the painted stars.
        o = ss(0, 0.5, k);
        glow = Math.sin(clamp(k) * Math.PI);
      } else {
        const z = mix(1, 0.42, e0);
        x = W / 2 + (tx - W / 2) * z;
        y = H * 0.46 + (ty - H * 0.46) * z;
        s = z;
      }
      if (q > 0) {
        if (stop.letters === "back") {
          // Drawn back in, down to the bright centre.
          const dx = x - ox, dy = y - oy, r = Math.hypot(dx, dy) * (1 - q), th = Math.atan2(dy, dx) + q * 2.7;
          x = ox + Math.cos(th) * r;
          y = oy + Math.sin(th) * r;
          s *= mix(1, 0.05, q);
          turn += q * 1.6;
          o *= 1 - ss(0.75, 1, q);
        } else if (stop.letters === "lamps") o *= 1 - q;
        else {
          // The camera flies on, and the letters go past it.
          const z = 1 + q * q * 2.4;
          x = W / 2 + (x - W / 2) * z;
          y = H * 0.4 + (y - H * 0.4) * z;
          s *= z;
          o *= 1 - ss(0.35, 0.95, q);
        }
      }
      const c0 = colour(i, x, y), g = 1 - dark;
      e.style.opacity = o.toFixed(3);
      e.style.color = `rgb(${Math.round(mix(c0[0], 255, glow) * g)} ${Math.round(mix(c0[1], 176, glow) * g)} ${Math.round(mix(c0[2], 84, glow) * g)})`;
      e.style.transform = k === 1 && q === 0 ? "" : `translate(${(x - tx).toFixed(1)}px,${(y - ty).toFixed(1)}px) rotate(${turn.toFixed(3)}rad) scale(${s.toFixed(3)})${extra}`;
    });
    return true;
  };
  return { measure, clear, draw };
}
