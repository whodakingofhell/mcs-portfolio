import type { RefObject } from "react";
import type { Dare } from "@/content/proof";
import { all, blend, clamp, ease, I, mix, move, mul, rx, ry, rz, size, spot, type Kit, type M, type Machine, type V3 } from "./stage";

/** What the page tells the machine. `n` goes up with every try, so a machine knows when to start over. */
export type Cue = {
  till: { n: number; locked: boolean; sold: (0 | 1)[]; rounds: (0 | 1 | 2)[] };
  log: { n: number; broken: number; edited: number[] };
  day: { n: number; slot: readonly [number, number]; taken: (readonly [number, number])[]; hit: number | "hours" | null };
  file: { n: number; bytes: number[]; photo: boolean };
  price: { n: number; asked: number; real: number };
  code: { n: number; code: string; ok: boolean };
};
type Of<K extends Dare["kind"]> = RefObject<Cue[K]>;

const steel: V3 = [0.42, 0.44, 0.47], dark: V3 = [0.13, 0.14, 0.155], brass: V3 = [0.72, 0.52, 0.27], hot: V3 = [1, 0.2, 0.05], TAU = Math.PI * 2;
const x = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
/** Seconds since the last try. */
const clock = () => { let n = 0, at = -99; return (cue: { n: number }, t: number, still: boolean) => { if (cue.n !== n) { n = cue.n; at = t; } return still && n ? 99 : t - at; }; };
const chase = (from: number, to: number, dt: number, speed = 6) => from + (to - from) * (1 - Math.exp(-dt * speed));

/** Two tills on a rail, one item in a lock that closes behind the first hand. */
const till = (cue: Of<"till">, tint: V3, still: boolean): Machine => {
  const since = clock(), sides: [V3, V3] = [tint, [1, 0.7, 0.36]]; let shut = 0;
  return {
    half: (w) => [w < 1.2 ? 3.05 : 4, cue.current.rounds.length ? 2.25 : 1.75], tilt: [0.3, 0.16],
    draw: (k, t, dt) => {
      const c = cue.current, s = since(c, t, still), run = c.n > 0, reach = Math.min(3.2, 2.3 * k.wide), [won, second] = c.sold, both = second !== undefined;
      shut = chase(shut, run && c.locked && s > 0.55 ? 1 : 0, dt, 9);
      // the lock: two jaws that turn and meet
      for (const d of [0, Math.PI]) {
        const turn = d + mix(0.62, 0, shut);
        k.arc(all(rz(turn), move(0, mix(0.2, 0, shut))), { color: steel, rough: 0.28 }, [0.07, Math.PI - 0.07, 1.02], [0.13, 0.2]);
        k.arc(all(rz(turn), move(0, mix(0.2, 0, shut))), { color: dark, rough: 0.5, lit: x(tint, 0.1 + 0.9 * shut) }, [0.12, Math.PI - 0.12, 1.02], [0.02, 0.215]);
        k.block(all(rz(turn), move(1.02, mix(0.2, 0, shut) + 0.09), size(0.2, 0.1, 0.26)), { color: brass, rough: 0.3 }, 0.3);
      }
      // the item, and where it goes
      const go = ease(s, 0.95, 1.75), item = (to: number, real: boolean) => {
        const m = all(move(to * go * (reach - 0.62), 0.08 * Math.sin(t * 1.1) * (1 - go), 0), ry(t * 0.35 * (1 - go)), rx(0.12), size(0.36));
        if (real) { k.block(m, { color: [0.5, 0.42, 0.34], rough: 0.42 }, 0.12); k.block(mul(m, size(1.015, 0.14, 1.015)), { color: dark, rough: 0.2, lit: x(tint, 0.5) }, 0.1); k.block(mul(m, size(0.14, 1.015, 1.015)), { color: dark, rough: 0.2, lit: x(tint, 0.5) }, 0.1); }
        else for (const a of [-1, 1]) for (const b of [-1, 1]) { // sold, but not there: only its outline leaves
          const e = (p: V3, q: V3) => k.streak(spot(m, p), spot(m, q), 0.035, x(hot, 0.9)), f = (p: V3, q: V3) => { e(p, q); e(q, p); };
          f([-1, a, b], [1, a, b]); f([a, -1, b], [a, 1, b]); f([a, b, -1], [a, b, 1]);
        }
      };
      if (!run) item(0, true); else { item(won === 1 ? 1 : -1, true); if (both && s > 0.9) item(second === 1 ? 1 : -1, false); }
      for (const side of [-1, 1] as const) {
        const id = side < 0 ? 0 : 1, mine = c.sold.includes(id), out = side * reach, col = sides[id];
        k.block(all(move(side * (reach + 1.2) / 2, -0.62, 0), size((reach - 1.2) / 2 + 0.1, 0.035, 0.05)), { color: steel, rough: 0.25 }, 0.4);
        // the till: base, keys and a tilted screen
        k.block(all(move(out, -0.62, 0), size(0.46, 0.13, 0.4)), { color: dark, rough: 0.35 }, 0.3);
        for (let i = 0; i < 12; i++) k.block(all(move(out - 0.24 + (i % 4) * 0.16, -0.47, 0.06 + Math.floor(i / 4) * 0.11), size(0.055, 0.03, 0.036)), { color: steel, rough: 0.5 }, 0.4);
        k.block(all(move(out, -0.86, 0.05 + 0.3 * (run && mine ? ease(s, 1.7, 2.1) : 0)), size(0.44, 0.1, 0.38)), { color: steel, rough: 0.4 }, 0.25);
        k.block(all(move(out, -0.98, 0), size(0.5, 0.03, 0.46)), { color: brass, rough: 0.3 }, 0.4);
        const paid = run && s > 1.7 && mine, refused = run && s > 1.2 && !mine;
        k.block(all(move(out, -0.12, -0.2), rx(-0.28), size(0.4, 0.27, 0.035)), { color: dark, rough: 0.12, lit: x(paid ? (both && id === second ? hot : col) : refused ? hot : col, paid ? 0.5 : refused ? 0.22 : 0.06) }, 0.3);
        k.text(all(move(out, -0.11, -0.155), rx(-0.28), size(0.26)), paid ? "1" : refused ? "0" : "", [1, 1, 1]);
        // the hand of light that reaches for the item
        const arrive = side < 0 === (won !== 1) ? 0.5 : 0.72, inn = ease(s, 0, arrive), back = ease(s, arrive + 0.1, arrive + 1), stop = mine ? 0.3 : 1.22;
        const at = run ? mix(mix(reach - 0.5, stop, inn), reach - 0.5, back) : reach - 0.5 + 0.06 * Math.sin(t * 2 + id * 2);
        k.glow([side * at, 0, 0], 0.5, x(col, 1.6)); k.ball(all(move(side * at, 0, 0), size(0.07)), { color: col, lit: x(col, 1.6) });
        if (run && inn < 1 && inn > 0) k.streak([side * (at + 1.2), 0, 0], [side * at, 0, 0], 0.1, x(col, 1.5));
        if (run && !mine && s > arrive && s < arrive + 0.6) k.glow([side * 1.2, 0, 0], 0.9 * (1 - ease(s, arrive, arrive + 0.6)) + 0.1, x(hot, 2.4));
      }
      k.lamp([0, 0, 1.1], x(run && both && s > 0.9 ? hot : tint, 1.2 + 2.2 * Math.exp(-Math.abs(s - 0.7) * 3)));
      // one bead for every race
      const R = Math.min(2.1, 2.3 * k.wide * 0.86);
      if (c.rounds.length) for (let i = 0; i < 200; i++) {
        const a = Math.PI / 2 - (i / 200) * TAU, r = c.rounds[i], p: V3 = [Math.cos(a) * R, Math.sin(a) * R, -0.35];
        k.glow(p, r === undefined ? 0.05 : r === 2 ? 0.2 : 0.14, r === undefined ? [0.25, 0.27, 0.3] : x(r === 2 ? hot : sides[r], 1.3));
      }
    },
  };
};

/** A chain with one link for each line. Checking sends a light along it, and it stops at the link that no longer fits. */
const log = (cue: Of<"log">, tint: V3, still: boolean): Machine => {
  const since = clock(), fall = [0, 0, 0, 0, 0, 0], warm = [0, 0, 0, 0, 0, 0];
  return {
    half: (w) => (w < 1.2 ? [2.8, 2.7] : [4, 1.75]), tilt: [0.2, 0.12],
    draw: (k, t, dt) => {
      const c = cue.current, s = since(c, t, still), slope = k.wide < 1.2 ? -0.72 : -0.1, run = s * 3.2, end = c.broken < 0 ? 6 : c.broken, done = c.n > 0 && run > end + 0.4;
      const base = rz(slope), at = (i: number) => (i - 2.5) * 1.13;
      for (const e of [-1, 1]) { // where the chain is held
        const gone = e > 0 && done && c.broken >= 0, m = all(base, move(e * 3.62, 0, 0));
        k.arc(all(m, ry(Math.PI / 2)), { color: brass, rough: 0.3 }, [0, TAU, 0.42], [0.1, 0.14]);
        k.arc(all(m, ry(Math.PI / 2)), { color: dark, lit: x(tint, gone ? 0.05 : 0.5) }, [0, TAU, 0.42], [0.015, 0.155]);
      }
      let head: V3 | null = null;
      for (let i = 0; i < 6; i++) {
        const broken = done && c.broken >= 0, loose = broken && i > c.broken;
        fall[i] = chase(fall[i], loose ? 1 : 0, dt, 2.2 - i * 0.12); warm[i] = chase(warm[i], c.edited.includes(i) ? 1 : 0, dt, 5);
        const sag = 0.1 * Math.sin((i / 5) * Math.PI) + 0.03 * Math.sin(t * 0.9 + i * 0.7), far = i - Math.max(0, c.broken);
        const m = all(base, move(at(i), -sag - fall[i] * (0.25 + 0.16 * far), fall[i] * 0.12 * far), rz(-fall[i] * (0.1 + 0.09 * far) + 0.03 * Math.sin(t * 0.7 + i)), rx((i % 2 ? Math.PI / 2 : 0) + 0.35 + fall[i] * 0.5 * Math.sin(i * 2)));
        const passed = c.n > 0 && run > i && i < end, flash = c.n > 0 ? Math.exp(-Math.abs(run - i - 0.5) * 2.4) * (i <= end ? 1 : 0) : 0;
        const look = { color: blend(steel, brass, passed ? 0.75 : 0.1), rough: loose ? 0.5 : 0.24, lit: x(warm[i] > 0.02 ? blend(tint, hot, warm[i]) : tint, (passed ? 0.05 : 0) + flash * 0.4 + warm[i] * 0.16) };
        if (broken && i === c.broken) {
          const open = ease(s - (end + 0.4) / 3.2, 0, 0.5);
          for (const d of [-1, 1] as const) k.link(all(m, move(d * 0.09 * open, 0, 0), rz(d * 0.16 * open)), { ...look, lit: x(hot, 0.35) }, d);
          for (const y of [-0.34, 0.34]) k.glow(spot(m, [0, y, 0]), 0.34 + 0.08 * Math.sin(t * 7 + y * 9), x(hot, 1.6));
          const p = spot(m);
          for (let j = 0; j < 14; j++) { const q = ((t * 0.55 + j * 0.37) % 1), a = j * 2.4; k.glow([p[0] + Math.cos(a) * q * 0.7, p[1] + Math.sin(a) * q * 0.5 - q * q * 0.9, p[2] + 0.25], 0.045, x(hot, 2.4 * (1 - q))); }
          head = p;
        } else k.link(m, look);
        if (flash > 0.3 && !done) head = spot(m);
      }
      if (c.n > 0 && !done) { const p = spot(base, [at(clamp(run - 0.5, 0, 5)), 0, 0]); k.glow(p, 0.9, x(tint, 1.6)); k.streak(spot(base, [at(clamp(run - 0.5, 0, 5)) - 1.6, 0, 0]), p, 0.16, x(tint, 1.6)); head = p; }
      k.lamp(head ? [head[0], head[1] + 0.3, head[2] + 0.7] : [0, 1, 1.4], x(done && c.broken >= 0 ? hot : tint, head ? 3 : 0.7));
    },
  };
};

/** The working day as a dial. A new booking has to find room on it. */
const day = (cue: Of<"day">, tint: V3, still: boolean): Machine => {
  const since = clock(), from = 9 * 60, to = 18 * 60, a0 = Math.PI, a1 = -Math.PI / 2; let mine = 0, long = 0, lift = 0.5; // nine to six takes the same three quarters as on a clock
  const at = (m: number) => mix(a0, a1, (m - from) / (to - from)), hours = (h: number) => String(((h + 11) % 12) + 1);
  return {
    half: () => [2.45, 2.4], tilt: [0.42, 0.3],
    draw: (k, t, dt) => {
      const c = cue.current, s = since(c, t, still), bad = c.n > 0 && c.hit !== null, ok = c.n > 0 && c.hit === null;
      mine = mine ? chase(mine, c.slot[0], dt, 10) : c.slot[0]; long = long ? chase(long, c.slot[1], dt, 10) : c.slot[1];
      const shake = bad ? Math.sin(s * 34) * Math.exp(-s * 5) * 0.09 : 0;
      lift = chase(lift, ok ? 0 : bad && s < 0.35 ? 0.1 : 0.5, dt, bad && s < 0.35 ? 16 : 6);
      k.arc(I, { color: dark, rough: 0.42 }, [a1 - 0.03, a0 + 0.03, 1.62], [0.27, 0.09]);
      for (const r of [1.32, 1.92]) k.arc(move(0, 0, 0.05), { color: brass, rough: 0.25 }, [a1 - 0.05, a0 + 0.05, r], [0.03, 0.09]);
      k.arc(move(0, 0, -0.1), { color: dark, rough: 0.35 }, [0, TAU, 1.12], [0.17, 0.06]);
      for (let m = from; m <= to; m += 10) { const h = m % 60 === 0, a = at(m); k.block(all(rz(a), move(h ? 2.08 : 2.04, 0, 0.02), size(h ? 0.1 : 0.045, h ? 0.016 : 0.008, 0.03)), { color: h ? brass : steel, rough: 0.3 }, 0.4); }
      for (let h = 9; h <= 18; h += 1) { const a = at(h * 60); k.text(all(move(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.12), size(0.24)), hours(h), h % 3 ? [0.4, 0.42, 0.44] : [1, 1, 1]); }
      c.taken.forEach(([b, m], i) => {
        const struck = bad && c.hit === i ? Math.exp(-s * 1.4) : 0;
        k.arc(move(0, 0, 0.17), { color: blend(steel, tint, 0.45), rough: 0.26, lit: x(hot, struck * 0.9) }, [at(b + m) + 0.012, at(b) - 0.012, 1.62], [0.21, 0.13]);
      });
      if (!ok) {
        const col = bad && s < 1.6 ? blend(hot, tint, ease(s, 0.5, 1.6)) : tint, m = all(rz(shake), move(0, 0, 0.17 + lift));
        k.arc(m, { color: blend(steel, col, 0.6), rough: 0.16, lit: x(col, 0.42) }, [at(mine + long) + 0.012, at(mine) - 0.012, 1.62], [0.21, 0.09]);
        const mid = at(mine + long / 2), p = spot(m, [Math.cos(mid) * 1.62, Math.sin(mid) * 1.62, 0]);
        k.glow(p, 0.75, x(col, 0.5)); k.lamp([p[0] * 0.96, p[1] * 0.96, p[2] + 0.25], x(col, bad && s < 0.6 ? 5 : 2.2));
        if (bad && s < 1) for (let j = 0; j < 18; j++) { const q = ease(s, 0, 1), a = j * 2.4, v = 0.4 + (j % 5) * 0.16; k.glow([p[0] + Math.cos(a) * q * v, p[1] + Math.sin(a) * q * v - q * q * 0.4, 0.4 + q * 0.4], 0.05, x(hot, 3 * (1 - q))); }
      } else {
        const [b, m] = c.slot, mid = at(b + m / 2), p: V3 = [Math.cos(mid) * 1.62, Math.sin(mid) * 1.62, 0.9], g = Math.exp(-s * 1.2);
        k.lamp(p, x(tint, 1 + 4 * g)); k.glow([p[0], p[1], 0.3], 1.1 * g + 0.05, x(tint, 1.4 * g));
      }
      // the hand points at the start of the visitor's booking
      const hand = at(mine);
      k.block(all(rz(hand + shake), move(0.36, 0, 0.2), size(0.42, 0.028, 0.03)), { color: brass, rough: 0.2 }, 0.4);
      k.ball(all(move(0, 0, 0.1), size(0.11)), { color: steel, rough: 0.2 });
    },
  };
};

/** The first twelve bytes go through a reader. A photo's opening bytes light up, a program is thrown out. */
const file = (cue: Of<"file">, tint: V3, still: boolean): Machine => {
  const since = clock();
  return {
    half: () => [2.5, 1.9], tilt: [0.38, 0.2],
    draw: (k, t) => {
      const c = cue.current, s = since(c, t, still), run = c.n > 0, scan = ease(s, 0.2, 1.6), line = mix(-2.1, 2.1, run ? scan : 0.5 + 0.12 * Math.sin(t * 0.6)), known = c.photo ? 3 : 2, out = run && !c.photo ? Math.max(0, s - 1.75) : 0;
      // the reader: a frame that slides over the bytes
      const frame = all(move(line, 0, 0), ry(Math.PI / 2));
      for (const q of [0, 1, 2, 3]) k.arc(all(frame, rz((q * Math.PI) / 2)), { color: steel, rough: 0.24 }, [0.06, Math.PI / 2 - 0.06, 1.32], [0.1, 0.13]);
      k.arc(frame, { color: dark, lit: x(tint, 0.7) }, [0, TAU, 1.215], [0.012, 0.05]);
      for (const y of [-1.5, 1.5]) k.block(all(move(0, y, 0), size(2.3, 0.03, 0.05)), { color: brass, rough: 0.3 }, 0.4);
      for (let i = 0; i < 12; i++) {
        const col = i % 6, row = i < 6 ? 0.36 : -0.36, px = (col - 2.5) * 0.7, read = run && line > px, mark = read && i < known, b = c.bytes[i], a = i * 1.7;
        const g = c.photo ? 0 : out, away = g * (0.4 + (i % 4) * 0.12);
        const m = all(move(px + Math.cos(a) * away * 1.1, row + Math.sin(a) * away * 0.6 - g * g * 2.6, 0.05 * Math.sin(t + i) + away * 1.2), rx(g * (1 + (i % 3))), ry(g * (1.4 - (i % 4) * 0.7)), size(0.29));
        if (g > 1.6) continue;
        const light = mark ? (c.photo ? tint : hot) : tint, near = run ? Math.exp(-((line - px) ** 2) * 14) * (1 - ease(s, 1.6, 1.9)) : 0;
        k.block(m, { color: mark ? blend(dark, light, 0.25) : dark, rough: 0.14, lit: x(light, (mark ? 0.42 : 0) + near * 0.5) }, 0.2);
        k.text(all(m, move(0, 0, 1.03), size(0.82)), b === undefined ? "" : b.toString(16).toUpperCase().padStart(2, "0"), read ? [1, 1, 1] : [0.45, 0.47, 0.5]);
      }
      if (run && s < 1.7) for (const y of [-1.1, 1.1]) k.streak([line, 0, 0.35], [line, y, 0.35], 0.12, x(tint, 0.9));
      if (out > 0 && out < 1) k.glow([-1.4, 0.3, 0.6], 1.8 * (1 - out), x(hot, 1.6));
      k.lamp([out > 0 ? -1.2 : line, 0, 1.1], x(out > 0 ? hot : tint, 2.6));
    },
  };
};

/** A game disc on the shop's own scale: the price sent with it is left at the door. */
const price = (cue: Of<"price">, tint: V3, still: boolean): Machine => {
  const since = clock(); let spin = 0;
  return {
    half: (w) => (w < 1.2 ? [2.1, 2.35] : [3.4, 2.1]), tilt: [0.34, 0.14],
    draw: (k, t, dt) => {
      const c = cue.current, s = since(c, t, still), run = c.n > 0, hit = Math.exp(-Math.abs(s - 0.8) * 4), low = k.wide < 1.2, bed = all(rx(-0.24), ry(-0.16 + 0.1 * Math.sin(t * 0.5)));
      spin += (still ? 0 : dt) * (0.5 + (run ? 9 * Math.exp(-Math.max(0, s - 0.6) * 1.3) * ease(s, 0.5, 0.8) : 0));
      const disc = all(bed, rz(spin), size(1.46));
      k.disc(disc, { color: [0.6, 0.62, 0.65], rough: 0.05 });
      k.arc(all(disc, move(0, 0, 0.02)), { color: steel, rough: 0.2 }, [0, TAU, 0.17], [0.035, 0.03]);
      // the counter it turns in
      for (let q = 0; q < 3; q++) k.arc(all(bed, rz(q * (TAU / 3) + 0.5 - t * 0.05)), { color: dark, rough: 0.35 }, [0, 1.7, 1.78], [0.12, 0.2]);
      k.arc(bed, { color: brass, rough: 0.28 }, [0, TAU, 1.94], [0.025, 0.12]);
      k.arc(bed, { color: dark, lit: x(tint, 0.35 + (run ? hit : 0)) }, [0, TAU, 1.64], [0.012, 0.1]);
      const name = (v: number) => `₱${v}`, go = ease(s, 0, 0.8), away = run ? ease(s, 0.8, 1.5) : 0, show = run ? ease(s, 1, 1.5) : 0;
      const start: V3 = low ? [-0.9, 1.75, 1] : [-2.7, 0.35, 0.7], stop: V3 = low ? [0, 0.2, 1.1] : [-0.9, 0.1, 0.9];
      const p = run ? [0, 1, 2].map((i) => mix(start[i], stop[i], go)) : start;
      if (!run || s < 1.5) k.text(all(move(p[0] - away * 0.5, p[1] - away * away * 1.6, p[2] + away * 0.3), ry(0.34), rz(-away * 0.9), size(low ? 0.5 : 0.62)), name(c.asked), run && s > 0.8 ? x(hot, 1.2 * (1 - away)) : [1, 1, 1]);
      if (run && s < 0.8) k.streak([p[0] - 1.3, p[1] + 0.3, p[2] - 0.2], [p[0], p[1], p[2] - 0.2], 0.2, x(tint, 0.9));
      if (hit > 0.05) for (let j = 0; j < 16; j++) { const q = clamp((s - 0.8) / 0.8), a = j * 2.4, v = 0.3 + (j % 5) * 0.2; if (q > 0) k.glow([stop[0] + Math.cos(a) * q * v, stop[1] + Math.sin(a) * q * v, 1.1], 0.05, x(hot, 3 * (1 - q))); }
      if (show > 0) k.text(all(ry(0.34), move(0, low ? -0.9 : -0.55, mix(0.6, 1.3, show)), size((low ? 0.62 : 0.8) * mix(0.7, 1, show))), name(c.real), x([1, 1, 1], show));
      k.lamp([stop[0], stop[1], 1.6], x(hit > 0.2 ? hot : tint, 1.2 + 3 * hit));
      k.glow([0, 0, 0.1], 0.3, x(tint, 0.7));
    },
  };
};

/** Six rings, one digit each. A fresh code lines their gaps up and the light gets in. A used one doesn't move them. */
const code = (cue: Of<"code">, tint: V3, still: boolean): Machine => {
  const since = clock(), turn = [0.9, 2.4, 4.1, 5.3, 1.7, 3.4], rest = [...turn]; let open = 0;
  return {
    half: () => [2.55, 2.4], tilt: [0.4, 0.22],
    draw: (k, t, dt) => {
      const c = cue.current, s = since(c, t, still), run = c.n > 0, inside = run && c.ok, no = run && !c.ok, kick = no ? Math.exp(-s * 4) * Math.sin(s * 30) * 0.12 : 0;
      open = chase(open, inside && s > 0.9 ? 1 : 0, dt, 4);
      for (let i = 0; i < 6; i++) {
        rest[i] += (still ? 0 : dt) * (i % 2 ? 1 : -1) * (0.05 + i * 0.012);
        const goal = inside && s > i * 0.12 ? Math.round(turn[i] / TAU) * TAU : rest[i];
        turn[i] = chase(turn[i], goal, dt, inside ? 7 : 3);
        const r = 0.58 + i * 0.3, gap = 0.16 / r + 0.05, z = 0.05 * i - 0.12 + 0.03 * Math.sin(t * 0.8 + i), m = all(move(0, 0, z), rz(turn[i] + kick * (i % 2 ? 1 : -1)));
        k.arc(m, { color: i % 2 ? steel : dark, rough: 0.26 + 0.03 * i, lit: x(no ? hot : tint, no && i === 5 ? 0.5 * Math.exp(-s * 1.5) : 0) }, [gap, TAU - gap, r], [0.115, 0.12]);
        k.arc(m, { color: brass, rough: 0.2 }, [gap + 0.03, TAU - gap - 0.03, r + 0.105], [0.012, 0.128]);
        for (const e of [gap, -gap]) k.block(all(m, rz(e), move(r, 0, 0), size(0.12, 0.02, 0.135)), { color: brass, rough: 0.2, lit: x(tint, 0.5 * open) }, 0.3);
        // the digit sits beside the gap and turns with its ring
        const a = turn[i] + kick * (i % 2 ? 1 : -1) + gap + 0.17 / r + 0.06;
        k.text(all(move(Math.cos(a) * r, Math.sin(a) * r, z + 0.135), size(0.27)), c.code[i] ?? "", [1, 1, 1]);
      }
      const beat = 0.5 + 0.5 * Math.sin(t * 1.3), core = mix(0.35 + 0.15 * beat, 2.2, open);
      k.ball(size(0.26 + 0.02 * beat), { color: dark, rough: 0.1, lit: x(tint, core) }); k.glow([0, 0, 0.1], 0.7 + 0.9 * open, x(tint, core * 0.8));
      const reach = inside ? mix(3.4, 0.2, ease(s, 0.8, 1.15)) : no ? 2.22 : 3.4, on = run ? ease(s, 0.1, 0.25) * (inside ? 1 : 1 - ease(s, 0.7, 1.3)) : 0;
      if (on > 0) { k.streak([3.6, 0, 0.02], [reach, 0, 0.02], 0.14, x(no ? hot : tint, 2.4 * on)); k.streak([reach, 0, 0.02], [3.6, 0, 0.02], 0.09, x(no ? hot : tint, 1.8 * on)); }
      if (no && s < 1.2) for (let j = 0; j < 20; j++) { const q = clamp(s / 1.1), a = (j / 20) * Math.PI - Math.PI / 2, v = 0.3 + (j % 5) * 0.2; k.glow([2.25 + Math.abs(Math.cos(a)) * q * v, Math.sin(a) * q * v, 0.1 + q * 0.3], 0.055, x(hot, 3 * (1 - q))); }
      k.lamp(no ? [2.3, 0, 0.6] : [0.3 * open, 0, 0.7], x(no ? hot : tint, no ? 4 * Math.exp(-s * 1.5) + 0.8 : 1.4 + 2.4 * open));
    },
  };
};

export const machines: { [K in Dare["kind"]]: (cue: Of<K>, tint: V3, still: boolean) => Machine } = { till, log, day, file, price, code };
export type { Kit, M };
