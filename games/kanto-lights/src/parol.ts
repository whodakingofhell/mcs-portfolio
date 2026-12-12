// Parol Workshop puzzle. A five-point star lantern has 10 paper pieces:
// slots 0..4 are the star tips, slots 5..9 are the inner panels (panel i sits under tip i).
// Moves: "turn" spins the five inner panels one step clockwise, "back" spins them the other way,
// and "flip i" swaps tip i with the panel under it. Together these can reach any arrangement.

export type Move = { k: "turn" } | { k: "back" } | { k: "flip"; i: number };

export interface Level {
  id: string;
  target: number[]; // color index per slot
  startAt: number[];
  par: number;
}

export function apply(s: number[], m: Move): number[] {
  const a = s.slice();
  if (m.k === "turn") for (let i = 0; i < 5; i++) a[5 + ((i + 1) % 5)] = s[5 + i];
  else if (m.k === "back") for (let i = 0; i < 5; i++) a[5 + i] = s[5 + ((i + 1) % 5)];
  else { a[m.i] = s[5 + m.i]; a[5 + m.i] = s[m.i]; }
  return a;
}

export const same = (a: number[], b: number[]) => a.every((v, i) => v === b[i]);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Target patterns. Each is symmetric so it reads as a real lantern design, not noise.
const PATTERNS: number[][] = [
  [0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
  [0, 1, 0, 1, 1, 2, 2, 2, 2, 2],
  [1, 1, 1, 1, 1, 0, 2, 0, 2, 2],
  [0, 2, 0, 2, 2, 1, 1, 3, 1, 3],
  [2, 0, 0, 2, 0, 1, 3, 3, 1, 3],
  [0, 1, 2, 1, 2, 3, 3, 3, 3, 3],
  [3, 0, 1, 0, 1, 2, 2, 1, 2, 1],
  [0, 3, 1, 3, 1, 2, 0, 2, 0, 2],
];

// Smallest number of moves from a to b, by breadth-first search. The state space is tiny (10 slots).
export function shortest(a: number[], b: number[], cap = 12): number {
  const key = (s: number[]) => s.join("");
  const goal = key(b);
  if (key(a) === goal) return 0;
  let frontier = [a];
  const seen = new Set([key(a)]);
  const all: Move[] = [{ k: "turn" }, { k: "back" }, ...[0, 1, 2, 3, 4].map((i) => ({ k: "flip", i }) as Move)];
  for (let d = 1; d <= cap; d++) {
    const next: number[][] = [];
    for (const s of frontier) for (const m of all) {
      const n = apply(s, m);
      const k = key(n);
      if (k === goal) return d;
      if (!seen.has(k)) { seen.add(k); next.push(n); }
    }
    frontier = next;
  }
  return cap;
}

export const LEVEL_COUNT = 12;

export function level(n: number): Level {
  const r = rng(9001 + n * 7919);
  const target = PATTERNS[n < PATTERNS.length ? n : 3 + (n % 5)].slice();
  const scramble = 2 + Math.floor(n * 0.75); // 2 moves at first, about 10 by the last lantern
  let s = target.slice();
  let last: Move | null = null;
  for (let i = 0; i < 400 && shortest(s, target, scramble + 1) < scramble; i++) {
    let m: Move;
    const x = r();
    if (x < 0.25) m = { k: "turn" };
    else if (x < 0.4) m = { k: "back" };
    else m = { k: "flip", i: Math.floor(r() * 5) };
    if (last && ((last.k === "turn" && m.k === "back") || (last.k === "back" && m.k === "turn") || (last.k === "flip" && m.k === "flip" && last.i === m.i))) continue;
    s = apply(s, m);
    last = m;
  }
  if (same(s, target)) s = apply(s, { k: "flip", i: 0 });
  const par = shortest(s, target, 14);
  return { id: "p" + n, target, startAt: s, par };
}

export function stars(moves: number, par: number) {
  if (moves <= par) return 3;
  if (moves <= par + 3) return 2;
  return 1;
}
