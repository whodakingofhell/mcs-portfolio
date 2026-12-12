// Sungka rules (a traditional Filipino mancala). Pure functions so the bot, the screen and online play share one truth.
// Board: 0..6 = player 0 houses, 7 = player 0 store, 8..14 = player 1 houses, 15 = player 1 store.
// Sowing goes up the indexes (counterclockwise on screen) and skips the other player's store.

export const SHELLS = 7;
export type Side = 0 | 1;

export interface State {
  b: number[];
  turn: Side;
  over: boolean;
}

export type Step =
  | { k: "drop"; i: number }
  | { k: "lift"; i: number; n: number }
  | { k: "capture"; from: number; to: number; n: number };

export interface Result {
  s: State;
  steps: Step[];
  extra: boolean;
  captured: number;
}

export const store = (p: Side) => (p === 0 ? 7 : 15);
export const houses = (p: Side) => (p === 0 ? [0, 1, 2, 3, 4, 5, 6] : [8, 9, 10, 11, 12, 13, 14]);
export const owner = (i: number): Side => (i < 8 ? 0 : 1);

export function start(): State {
  const b = new Array(16).fill(SHELLS);
  b[7] = 0;
  b[15] = 0;
  return { b, turn: 0, over: false };
}

export function legal(s: State, i: number) {
  return !s.over && owner(i) === s.turn && i !== store(s.turn) && s.b[i] > 0;
}

export function moves(s: State) {
  return houses(s.turn).filter((i) => s.b[i] > 0);
}

const sideEmpty = (b: number[], p: Side) => houses(p).every((i) => b[i] === 0);

export function play(s0: State, pit: number): Result {
  const s: State = { b: s0.b.slice(), turn: s0.turn, over: s0.over };
  const steps: Step[] = [];
  const me = s.turn;
  const mine = store(me);
  const theirs = store((1 - me) as Side);
  let hand = s.b[pit];
  s.b[pit] = 0;
  steps.push({ k: "lift", i: pit, n: hand });
  let i = pit;
  let extra = false;
  let captured = 0;
  let guard = 0;

  for (;;) {
    while (hand > 0) {
      i = (i + 1) % 16;
      if (i === theirs) continue;
      s.b[i]++;
      hand--;
      steps.push({ k: "drop", i });
    }
    if (i === mine) { extra = true; break; }
    if (s.b[i] > 1 && ++guard < 400) {
      // Landed on shells: pick them all up and keep sowing.
      hand = s.b[i];
      s.b[i] = 0;
      steps.push({ k: "lift", i, n: hand });
      continue;
    }
    // Landed in an empty house. On your own side you take it plus everything across.
    if (owner(i) === me && i !== mine) {
      const across = 14 - i;
      if (s.b[across] > 0) {
        captured = s.b[across] + 1;
        steps.push({ k: "capture", from: across, to: mine, n: s.b[across] });
        steps.push({ k: "capture", from: i, to: mine, n: 1 });
        s.b[mine] += captured;
        s.b[across] = 0;
        s.b[i] = 0;
      }
    }
    break;
  }

  let next: Side = extra ? me : ((1 - me) as Side);
  if (sideEmpty(s.b, next)) next = (1 - next) as Side; // nothing to sow, so the other side keeps going
  if (sideEmpty(s.b, 0) && sideEmpty(s.b, 1)) s.over = true;
  s.turn = next;
  return { s, steps, extra, captured };
}

export function score(s: State): [number, number] {
  return [s.b[7], s.b[15]];
}

// ---------- bot ----------
function evaluate(s: State, me: Side) {
  const [a, b] = score(s);
  const diff = me === 0 ? a - b : b - a;
  // Shells still on your side are worth a little: they can still reach your store.
  const onMine = houses(me).reduce((t, i) => t + s.b[i], 0);
  const onTheirs = houses((1 - me) as Side).reduce((t, i) => t + s.b[i], 0);
  return diff * 10 + (onMine - onTheirs);
}

function search(s: State, depth: number, me: Side, alpha: number, beta: number): number {
  if (depth <= 0 || s.over) return evaluate(s, me);
  const ms = moves(s);
  if (!ms.length) return evaluate(s, me);
  const maxing = s.turn === me;
  let best = maxing ? -Infinity : Infinity;
  for (const m of ms) {
    const r = play(s, m);
    // An extra turn costs only a third of a ply, so chains are seen further.
    const v = search(r.s, r.s.turn === s.turn ? depth - 0.34 : depth - 1, me, alpha, beta);
    if (maxing) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
    else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}

export type BotLevel = "easy" | "hard";

export function botMove(s: State, level: BotLevel, rand = Math.random): number {
  const ms = moves(s);
  if (ms.length === 1) return ms[0];
  if (level === "easy") {
    // Looks one move ahead, then sometimes just plays something friendly.
    if (rand() < 0.35) return ms[Math.floor(rand() * ms.length)];
    let best = ms[0], bv = -Infinity;
    for (const m of ms) { const v = evaluate(play(s, m).s, s.turn) + rand() * 6; if (v > bv) { bv = v; best = m; } }
    return best;
  }
  let best = ms[0], bv = -Infinity;
  for (const m of ms) {
    const r = play(s, m);
    const v = search(r.s, r.s.turn === s.turn ? 4 : 3, s.turn, -Infinity, Infinity);
    if (v > bv) { bv = v; best = m; }
  }
  return best;
}
