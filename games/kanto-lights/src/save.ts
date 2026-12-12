// Player profile, coins and cosmetics. Everything lives in localStorage on this device.
// Shop rule: cosmetics only, earned by playing, prices always visible, nothing changes the odds of winning.

export type Slot = "shells" | "board" | "lights" | "paper";

export interface Item {
  id: string;
  slot: Slot;
  name: string;
  note: string;
  price: number; // 0 = starter item, owned from the start
  colors: string[];
}

export const ITEMS: Item[] = [
  { id: "shells-sigay", slot: "shells", name: "Sigay shells", note: "Cream cowries from the beach", price: 0, colors: ["#efe2c4", "#c9b48b"] },
  { id: "shells-glass", slot: "shells", name: "Sea glass", note: "Frosted green pebbles", price: 40, colors: ["#bfe0cf", "#86b59f"] },
  { id: "shells-sampaloc", slot: "shells", name: "Sampalok seeds", note: "Glossy brown seeds", price: 35, colors: ["#8a4f2a", "#5a2f17"] },
  { id: "shells-gold", slot: "shells", name: "Fiesta gold", note: "Painted gold for the big night", price: 60, colors: ["#f3c65a", "#b8841e"] },

  { id: "board-narra", slot: "board", name: "Narra board", note: "Classic red-brown wood", price: 0, colors: ["#8c4a2c", "#5e2f1b"] },
  { id: "board-kamagong", slot: "board", name: "Kamagong board", note: "Dark, heavy ebony", price: 50, colors: ["#3b2a24", "#211612"] },
  { id: "board-bamboo", slot: "board", name: "Bamboo board", note: "Light and striped", price: 45, colors: ["#c9a45e", "#93733a"] },

  { id: "lights-warm", slot: "lights", name: "Warm bulbs", note: "The street's string lights", price: 0, colors: ["#ffc768"] },
  { id: "lights-capiz", slot: "lights", name: "Capiz white", note: "Soft pearly bulbs", price: 30, colors: ["#fff3dc"] },
  { id: "lights-fiesta", slot: "lights", name: "Fiesta mix", note: "Red, gold, green, white", price: 45, colors: ["#f06a4f", "#ffc768", "#7fc98a", "#fff3dc"] },

  { id: "paper-hapon", slot: "paper", name: "Papel de Hapon", note: "Thin colored paper", price: 0, colors: ["#e8574a", "#f3c65a", "#4f9a7c", "#f4ead4"] },
  { id: "paper-capiz", slot: "paper", name: "Capiz shell", note: "Pastel shell panes", price: 50, colors: ["#f2b9a5", "#f5e2a8", "#b9dccb", "#fbf4e6"] },
  { id: "paper-dusk", slot: "paper", name: "Dusk paper", note: "Deep colors for late nights", price: 55, colors: ["#b8432f", "#d99a2b", "#2f6f63", "#e9dcc0"] },
];

export const REWARD = {
  sungkaWin: 30,
  sungkaDraw: 22,
  sungkaLoss: 15,
  parol: [0, 12, 18, 25], // by stars
};

export interface Save {
  v: 1;
  name: string;
  coins: number;
  earned: number;
  owned: string[];
  equip: Record<Slot, string>;
  muted: boolean;
  clock: number; // in-game minutes since the first evening
  parolBest: Record<string, number>;
  stats: { sungkaWins: number; sungkaGames: number; lanterns: number };
}

const KEY = "kanto.save.v1";

function fresh(): Save {
  return {
    v: 1,
    name: "",
    coins: 0,
    earned: 0,
    owned: ITEMS.filter((i) => i.price === 0).map((i) => i.id),
    equip: { shells: "shells-sigay", board: "board-narra", lights: "lights-warm", paper: "paper-hapon" },
    muted: false,
    clock: 0,
    parolBest: {},
    stats: { sungkaWins: 0, sungkaGames: 0, lanterns: 0 },
  };
}

function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const d = JSON.parse(raw);
    const f = fresh();
    const s: Save = { ...f, ...d, equip: { ...f.equip, ...(d.equip || {}) }, stats: { ...f.stats, ...(d.stats || {}) } };
    s.coins = Math.max(0, Math.floor(Number(s.coins) || 0));
    s.owned = Array.isArray(s.owned) ? s.owned.filter((id) => ITEMS.some((i) => i.id === id)) : f.owned;
    for (const i of ITEMS) if (i.price === 0 && !s.owned.includes(i.id)) s.owned.push(i.id);
    for (const slot of Object.keys(s.equip) as Slot[]) if (!s.owned.includes(s.equip[slot])) s.equip[slot] = f.equip[slot];
    s.name = cleanName(String(s.name || ""));
    return s;
  } catch {
    return fresh();
  }
}

export const save: Save = load();

export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ }
}

export function cleanName(n: string) {
  return n.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 14);
}

export function displayName() {
  return save.name || "Guest";
}

export function earn(n: number) {
  save.coins += n;
  save.earned += n;
  persist();
}

export function buy(id: string): boolean {
  const it = ITEMS.find((i) => i.id === id);
  if (!it || save.owned.includes(id) || save.coins < it.price) return false;
  save.coins -= it.price;
  save.owned.push(id);
  save.equip[it.slot] = id;
  persist();
  return true;
}

export function equip(id: string) {
  const it = ITEMS.find((i) => i.id === id);
  if (!it || !save.owned.includes(id)) return;
  save.equip[it.slot] = id;
  persist();
}

export function equipped(slot: Slot): Item {
  return ITEMS.find((i) => i.id === save.equip[slot]) || ITEMS.find((i) => i.slot === slot && i.price === 0)!;
}
