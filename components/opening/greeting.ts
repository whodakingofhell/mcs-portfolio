/**
 * The first few seconds: stars leave their orbits, spell a greeting and go home again.
 * Only for a visitor with a private link, who is greeted by company name. The name sits after the # in the link, which browsers
 * never send to a server, and it only counts when it carries a signature that Ches's own link maker can produce.
 */
import { greeting } from "@/content/opening";

const MAX = 32;
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** The company named in "#hello=Acme%20Studio~<signature>", or null when there is none or the signature is wrong. */
export async function invited(hash: string): Promise<string | null> {
  const m = /^#hello=([^~]{1,300})~([\w-]{86})$/.exec(hash);
  if (!m) return null;
  try {
    const name = decodeURIComponent(m[1]);
    if (!name || Array.from(name).length > MAX) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", ...greeting.key }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bytes(m[2]), new TextEncoder().encode(`mcs-hello-1:${name}`));
    return ok ? name : null;
  } catch {
    return null;
  }
}

/** Breaks a long name so the letters can be as large as the space allows. */
function fit(pen: CanvasRenderingContext2D, font: (px: number) => void, name: string, w: number, h: number) {
  font(100);
  const words = name.split(" ");
  let best = { px: 0, rows: [name] };
  for (let cut = 0; cut < 1 << Math.min(5, words.length - 1); cut++) {
    const rows = [words[0]];
    for (let i = 1; i < words.length; i++) {
      if (i <= 5 && cut & (1 << (i - 1))) rows.push(words[i]);
      else rows[rows.length - 1] += ` ${words[i]}`;
    }
    rows.unshift(greeting.hello);
    const px = Math.min((w / Math.max(...rows.map((r) => pen.measureText(r).width))) * 100, h / (rows.length * 0.98));
    if (px > best.px * 1.04) best = { px, rows };
  }
  return best;
}

/** A place for every star that joins in: x and y in CSS pixels from the middle, 1 when it has a place, and its turn in the queue. */
export function spell(name: string, W: number, H: number, room: number, family: string) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const to = new Float32Array(room * 4);
  if (!pen) return { to, dot: 0 };
  const font = (px: number) => {
    pen.font = `600 ${px}px ${family}`;
    if ("fontStretch" in pen) pen.fontStretch = "semi-condensed";
    if ("letterSpacing" in pen) pen.letterSpacing = `${(-0.03 * px).toFixed(2)}px`;
  };
  const w = Math.min(W * 0.88, 1120), { px, rows } = fit(pen, font, name, w, H * (W < H ? 0.4 : 0.5));
  const h = Math.ceil(px * (rows.length * 0.98 + 0.3)), up = 2;
  pen.canvas.width = Math.ceil(w * up);
  pen.canvas.height = h * up;
  pen.scale(up, up);
  font(px);
  pen.textAlign = "center";
  rows.forEach((r, i) => pen.fillText(r, w / 2, px * (0.98 * i + 0.88)));
  const im = pen.getImageData(0, 0, pen.canvas.width, pen.canvas.height), iw = im.width;
  let ink = 0;
  for (let i = 3; i < im.data.length; i += 4) if (im.data[i] > 128) ink++;
  // As fine as the number of stars allows, but no finer than the eye can use.
  const gap = Math.max(1.3, Math.sqrt(ink / up / up / (room * 0.97)));
  const at: [number, number][] = [];
  for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) {
    const jx = x + (Math.random() - 0.5) * gap * 0.7, jy = y + (Math.random() - 0.5) * gap * 0.7;
    const ix = Math.min(iw - 1, Math.max(0, (jx * up) | 0)), iy = Math.min(im.height - 1, Math.max(0, (jy * up) | 0));
    if (im.data[(iy * iw + ix) * 4 + 3] > 128) at.push([jx - w / 2, h / 2 - jy]);
  }
  // Any star may land in any letter.
  for (let i = at.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [at[i], at[j]] = [at[j], at[i]];
  }
  for (let i = 0; i < Math.min(room, at.length); i++) to.set([at[i][0], at[i][1] + H * 0.03, 1, Math.min(1, Math.max(0, (at[i][0] / w + 0.5) * 0.6 + Math.random() * 0.4))], i * 4);
  return { to, dot: gap * 1.25 };
}
