// The street: drawn as low-res pixel art (200 px tall) and scaled up with crisp pixels.
// The world is wider than the screen; the camera pans along it. Time of day drives the sky and the lights.
import { equipped } from "./save";

export const LH = 200;
export const HOUSES = [
  { id: "sungka", x: 90 },
  { id: "parol", x: 220 },
  { id: "tiangge", x: 350 },
  { id: "preso", x: 480 },
  { id: "jeep", x: 610 },
] as const;
export const WORLD_W = 700;
const GROUND = 158;

const c = document.getElementById("world") as HTMLCanvasElement;
const ctx = c.getContext("2d")!;
const low = document.createElement("canvas");
const g = low.getContext("2d")!;
export let LW = 200;
export let scale = 1;
export let camX = 0;
let LHV = LH;
let yOff = 0;
let targetX = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function resize() {
  const vw = innerWidth, vh = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  // Phones show one house big; wide screens show most of the street. The ground sits at the bottom, sky fills the rest.
  scale = Math.min(vh / LH, Math.max(vh / (vw < vh ? 240 : 320), vw / 560));
  LW = Math.ceil(vw / scale);
  LHV = Math.ceil(vh / scale);
  yOff = LHV - LH;
  low.width = LW;
  low.height = LHV;
  c.width = Math.round(vw * dpr);
  c.height = Math.round(vh * dpr);
  setCam(targetX, true);
}

export function setCam(x: number, snap = false) {
  targetX = Math.max(0, Math.min(WORLD_W - LW, x));
  if (WORLD_W < LW) targetX = (WORLD_W - LW) / 2;
  if (snap || reduce) camX = targetX;
}
export const camTarget = () => targetX;
export const focusHouse = (i: number) => setCam(HOUSES[i].x - LW / 2);

// Screen position (CSS px) of a world point.
export function toScreen(wx: number, wy: number) {
  return { x: (wx - camX) * scale, y: (wy + yOff) * scale };
}

// ---------- color helpers ----------
const hx = (s: string) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function mix(a: string, b: string, t: number) {
  const A = hx(a), B = hx(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join("");
}
const R = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(Math.round(x - camX), Math.round(y), w, h); };

// Sky keyframes by hour (top, horizon).
const SKY: [number, string, string][] = [
  [0, "#070b16", "#141a2c"],
  [4.5, "#0a0f1e", "#1d2136"],
  [5.5, "#2a2f4a", "#d98a5c"],
  [6.5, "#7fa6c4", "#f3d2a2"],
  [9, "#79b3d6", "#cfe3e6"],
  [15, "#7aaed0", "#e8dcc0"],
  [17, "#a5805f", "#f4b26a"],
  [18, "#5a3a4e", "#f08a4b"],
  [18.8, "#2a2440", "#a5503a"],
  [19.6, "#121628", "#3b2a36"],
  [21, "#090e1b", "#1a1a2a"],
  [24, "#070b16", "#141a2c"],
];

function skyAt(h: number) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [a, at, ah] = SKY[i], [b, bt, bh] = SKY[i + 1];
    if (h >= a && h <= b) { const t = (h - a) / (b - a); return [mix(at, bt, t), mix(ah, bh, t)]; }
  }
  return [SKY[0][1], SKY[0][2]];
}

export function darkness(h: number) {
  // 0 at midday, 1 at deep night.
  if (h >= 6.5 && h <= 17) return 0;
  if (h > 17 && h < 20) return (h - 17) / 3;
  if (h >= 20 || h < 4.5) return 1;
  return 1 - (h - 4.5) / 2;
}

// ---------- deterministic noise ----------
function hash(n: number) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }

// ---------- drawing ----------
let tick = 0;

export function draw(hour: number, hovered: number) {
  tick++;
  if (!reduce) camX += (targetX - camX) * 0.14;
  const dark = darkness(hour);
  const lightsOn = hour >= 17.6 || hour < 6.2;
  const [top, hor] = skyAt(hour);

  g.setTransform(1, 0, 0, 1, 0, yOff);
  // sky in 4 px bands for a pixel look
  for (let y = -yOff - 4; y < GROUND; y += 4) { g.fillStyle = mix(top, hor, Math.max(0, (y + yOff) / (GROUND + yOff))); g.fillRect(0, y, LW, 4); }

  // stars
  if (dark > 0.4) {
    for (let i = 0; i < 70; i++) {
      const sx = hash(i * 7 + 1) * WORLD_W, sy = hash(i * 13 + 5) * (90 + yOff) - yOff;
      const tw = reduce ? 1 : (Math.sin(tick / 40 + i) > -0.6 ? 1 : 0);
      if (tw) { g.fillStyle = `rgba(255,243,220,${(dark - 0.4) * (0.5 + hash(i) * 0.5)})`; g.fillRect(Math.round(sx - camX * 0.3), Math.round(sy), 1, 1); }
    }
  }
  // sun / moon (moves slowly with the camera for depth)
  const celestial = hour >= 6 && hour < 18.3;
  const arc = celestial ? (hour - 6) / 12.3 : ((hour + 24 - 18.3) % 24) / 11.7;
  const bx = 30 + arc * (LW - 60), by = 110 - Math.sin(arc * Math.PI) * 85;
  if (celestial) { g.fillStyle = mix("#fff3cf", "#ffb15e", Math.max(0, (hour - 15) / 3)); g.fillRect(Math.round(bx) - 4, Math.round(by) - 4, 9, 9); g.fillRect(Math.round(bx) - 5, Math.round(by) - 2, 11, 5); }
  else { g.fillStyle = "#f2ead6"; g.fillRect(Math.round(bx) - 4, Math.round(by) - 4, 8, 8); g.fillRect(Math.round(bx) - 5, Math.round(by) - 2, 10, 4); g.fillStyle = top; g.fillRect(Math.round(bx), Math.round(by) - 4, 5, 6); }

  // far rooftops (parallax)
  const farCol = mix("#6c5a52", "#0d0f19", dark * 0.9 + 0.1);
  for (let i = 0; i < 40; i++) {
    const w = 18 + Math.floor(hash(i * 3) * 22), h = 14 + Math.floor(hash(i * 5 + 2) * 26);
    const x = i * 26 - camX * 0.5 + camX;
    R(x, GROUND - 26 - h, w, h + 26, farCol);
    R(x - 2, GROUND - 28 - h, w + 4, 3, farCol);
    if (lightsOn && hash(i * 11) > 0.55) R(x + 5, GROUND - 18 - h + 6, 3, 3, mix("#ffd27a", farCol, 0.35));
  }
  // coconut trees silhouette
  for (const tx of [40, 300, 560]) {
    const col = mix("#3c4a36", "#0a0d12", dark);
    for (let k = 0; k < 40; k++) R(tx + Math.round(Math.sin(k / 9) * 3), GROUND - 10 - k, 2, 1, col);
    for (let a = 0; a < 5; a++) for (let k = 0; k < 12; k++) R(tx + 1 + Math.round(Math.cos(a * 1.25 + 0.3) * k), GROUND - 50 + Math.round(Math.sin(a * 1.25 + 0.3) * k * 0.5 + k * k * 0.04), 2, 1, col);
  }

  const shade = (col: string, f = 0.62) => mix(col, "#0b0a12", dark * f);

  // road and sidewalk
  R(0 + camX, GROUND, LW, 4, shade("#9b8b76"));
  R(0 + camX, GROUND + 4, LW, 2, shade("#6b5d4e"));
  R(0 + camX, GROUND + 6, LW, LH - GROUND - 6, shade("#4a4440"));
  for (let x = Math.floor(camX / 24) * 24; x < camX + LW; x += 24) R(x + 4, GROUND + 22, 12, 2, shade("#d8c79e", 0.5));

  houseSungka(90, shade, lightsOn, hovered === 0);
  houseParol(220, shade, lightsOn, hovered === 1);
  houseTiangge(350, shade, lightsOn, hovered === 2);
  lotPreso(480, shade, lightsOn);
  jeep(610, shade, lightsOn);

  // lamp posts
  for (const lx of [155, 415, 675]) {
    R(lx, GROUND - 62, 2, 62, shade("#3a3a3a"));
    R(lx - 6, GROUND - 62, 8, 2, shade("#3a3a3a"));
    R(lx - 7, GROUND - 60, 4, 2, lightsOn ? "#ffe3a3" : shade("#bdb7a6"));
    if (lightsOn) { g.fillStyle = "rgba(255,210,130,0.10)"; g.beginPath(); g.moveTo(lx - 5 - camX, GROUND - 58); g.lineTo(lx - 22 - camX, GROUND + 6); g.lineTo(lx + 12 - camX, GROUND + 6); g.fill(); }
  }

  // string lights across the street
  const lights = equipped("lights").colors;
  for (let seg = 0; seg < 6; seg++) {
    const x0 = seg * 120 + 10, x1 = x0 + 120;
    for (let x = x0; x < x1; x++) {
      const t = (x - x0) / 120, y = 52 + Math.sin(t * Math.PI) * 12;
      R(x, y, 1, 1, shade("#2a2522", 0.3));
      if ((x - x0) % 10 === 5) {
        const col = lights[((x / 10) | 0) % lights.length];
        const on = lightsOn && (reduce || hash(x + ((tick / 50) | 0)) > 0.04);
        R(x, y + 1, 2, 3, on ? col : shade("#8a8070"));
        if (on && dark > 0.3) { g.fillStyle = col + "33"; g.fillRect(Math.round(x - 2 - camX), Math.round(y - 1), 6, 7); }
      }
    }
  }

  // fireflies at night
  if (dark > 0.7 && !reduce) for (let i = 0; i < 10; i++) {
    const fx = (hash(i * 17) * WORLD_W + tick * 0.15 * (hash(i) - 0.5)) % WORLD_W;
    const fy = GROUND - 20 - hash(i * 29) * 40 + Math.sin(tick / 30 + i) * 4;
    if (Math.sin(tick / 25 + i * 2) > 0.2) R(fx, fy, 1, 1, "#e9f59a");
  }

  g.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(low, 0, 0, LW, LHV, 0, 0, LW * scale * (c.width / innerWidth), LHV * scale * (c.height / innerHeight));
}

type Shade = (col: string, f?: number) => string;

function windowLight(x: number, y: number, w: number, h: number, on: boolean, shade: Shade) {
  R(x, y, w, h, on ? "#ffcf7a" : shade("#3b4d5a"));
  if (on) { g.fillStyle = "rgba(255,200,110,0.18)"; g.fillRect(Math.round(x - 3 - camX), y - 3, w + 6, h + 6); }
}

// Nipa house on stilts with capiz window. Lola's sungka board sits on the porch.
function houseSungka(cx: number, shade: Shade, on: boolean, hi: boolean) {
  const x = cx - 44;
  for (const sx of [4, 30, 58, 84]) R(x + sx, GROUND - 22, 4, 22, shade("#5a3b26"));
  R(x, GROUND - 26, 92, 6, shade("#7a5434"));
  for (let i = 0; i < 88; i += 4) R(x + 2 + i, GROUND - 70, 3, 44, shade(i % 8 ? "#c9a46a" : "#b38b52"));
  // thatched roof
  for (let r = 0; r < 34; r++) {
    const w = 104 - r * 2.6;
    R(cx - w / 2, GROUND - 72 - r, w, 1, shade(r % 3 ? "#9c7b45" : "#7d5f33"));
  }
  windowLight(x + 12, GROUND - 60, 22, 16, on, shade);
  for (let i = 0; i < 4; i++) R(x + 12 + i * 6 - 1, GROUND - 60, 1, 16, shade("#5a3b26"));
  windowLight(x + 58, GROUND - 60, 22, 16, on, shade);
  for (let i = 0; i < 4; i++) R(x + 58 + i * 6 - 1, GROUND - 60, 1, 16, shade("#5a3b26"));
  // stairs
  for (let s = 0; s < 4; s++) R(x + 38 + s * 3, GROUND - 20 + s * 5, 14, 2, shade("#6b4a2e"));
  // sungka board on the porch: boat shape with pits
  const b = equipped("board").colors;
  R(x + 14, GROUND - 32, 30, 5, shade(b[0]));
  R(x + 16, GROUND - 27, 26, 2, shade(b[1]));
  for (let i = 0; i < 6; i++) R(x + 18 + i * 4, GROUND - 31, 2, 2, shade(b[1]));
  if (hi) R(x + 12, GROUND - 34, 34, 1, "#fed899");
}

// Lantern workshop: concrete shopfront, roll-up door open, parols hanging and glowing.
function houseParol(cx: number, shade: Shade, on: boolean, hi: boolean) {
  const x = cx - 46;
  R(x, GROUND - 82, 92, 82, shade("#c8b9a2"));
  R(x, GROUND - 86, 92, 4, shade("#8d7a63"));
  R(x + 6, GROUND - 60, 80, 60, shade("#3b2c24"));
  for (let i = 0; i < 6; i++) R(x + 6, GROUND - 60 + i * 2, 80, 1, shade("#6d655b"));
  R(x + 6, GROUND - 6, 80, 6, on ? "#5a3e28" : shade("#4a3a2e"));
  const paper = equipped("paper").colors;
  for (let k = 0; k < 4; k++) {
    const px = x + 16 + k * 20, py = GROUND - 46 + (k % 2) * 6;
    R(px, GROUND - 60, 1, py - (GROUND - 60), shade("#2a2220"));
    star(px, py + 6, 6, on ? paper[k % paper.length] : shade(paper[k % paper.length], 0.5));
    if (on) { g.fillStyle = paper[k % paper.length] + "30"; g.fillRect(Math.round(px - 8 - camX), py - 2, 17, 17); }
  }
  windowLight(x + 6, GROUND - 78, 18, 12, on, shade);
  windowLight(x + 68, GROUND - 78, 18, 12, on, shade);
  if (hi) R(x + 6, GROUND - 61, 80, 1, "#fed899");
}

function star(cx: number, cy: number, r: number, col: string) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const a = Math.atan2(y, x) + Math.PI / 2;
    const k = Math.cos((a * 5) / 2) ** 2;
    const rad = r * (0.45 + 0.55 * k);
    if (x * x + y * y <= rad * rad) R(cx + x, cy + y, 1, 1, col);
  }
  R(cx - 1, cy + r, 1, 4, col);
  R(cx + 1, cy + r, 1, 3, col);
}

// Tiangge stall: striped awning, table of goods.
function houseTiangge(cx: number, shade: Shade, on: boolean, hi: boolean) {
  const x = cx - 46;
  R(x + 4, GROUND - 60, 3, 60, shade("#5a4030"));
  R(x + 85, GROUND - 60, 3, 60, shade("#5a4030"));
  for (let i = 0; i < 92; i += 8) R(x + i, GROUND - 66, 8, 12, shade(i % 16 ? "#efe2c4" : "#b8432f"));
  for (let i = 0; i < 92; i += 8) R(x + i + 2, GROUND - 54, 4, 3, shade(i % 16 ? "#efe2c4" : "#b8432f"));
  R(x + 8, GROUND - 26, 76, 4, shade("#8c6a48"));
  R(x + 10, GROUND - 22, 3, 22, shade("#5a4030"));
  R(x + 79, GROUND - 22, 3, 22, shade("#5a4030"));
  const goods = ["#f3c65a", "#7fc98a", "#e8574a", "#bfe0cf", "#8a4f2a", "#f4ead4"];
  for (let i = 0; i < 9; i++) R(x + 12 + i * 8, GROUND - 31, 5, 5, shade(goods[i % goods.length]));
  if (on) { R(x + 45, GROUND - 52, 2, 3, "#ffe3a3"); g.fillStyle = "rgba(255,215,140,0.16)"; g.fillRect(Math.round(x + 10 - camX), GROUND - 50, 72, 30); }
  if (hi) R(x + 8, GROUND - 27, 76, 1, "#fed899");
}

// Empty lot with a can on a slipper: a future game.
function lotPreso(cx: number, shade: Shade, on: boolean) {
  const x = cx - 46;
  R(x, GROUND - 20, 92, 20, shade("#8f8778"));
  for (let i = 0; i < 92; i += 12) R(x + i, GROUND - 20, 1, 20, shade("#6f6759"));
  R(x + 40, GROUND - 30, 8, 10, shade("#b9c2c6"));
  R(x + 40, GROUND - 27, 8, 3, shade("#c8452f"));
  R(x + 22, GROUND - 22, 10, 2, shade("#3d6f8a"));
  if (on) R(x + 43, GROUND - 31, 2, 1, "#ffffff");
}

// Parked jeepney with chrome horse: the future route game.
function jeep(cx: number, shade: Shade, on: boolean) {
  const x = cx - 44;
  R(x, GROUND - 34, 88, 24, shade("#d9dde0"));
  R(x + 2, GROUND - 40, 84, 6, shade("#b8432f"));
  for (let i = 0; i < 7; i++) windowLight(x + 6 + i * 11, GROUND - 31, 8, 8, on && i % 3 === 0, shade);
  R(x, GROUND - 18, 88, 3, shade("#3d6f8a"));
  R(x + 84, GROUND - 44, 4, 4, shade("#e8e8e8"));
  for (const wx of [14, 66]) { R(x + wx, GROUND - 10, 10, 10, shade("#1d1b1b")); R(x + wx + 3, GROUND - 7, 4, 4, shade("#8a8a8a")); }
  if (on) R(x + 86, GROUND - 24, 3, 3, "#fff3cf");
}

addEventListener("resize", resize);
resize();
