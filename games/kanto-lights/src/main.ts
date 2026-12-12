// Kanto Lights: one barrio street at dusk, every house is a game.
import "./style.css";
import { save, persist, cleanName, displayName, earn, buy, equip, equipped, ITEMS, REWARD, type Slot } from "./save";
import * as S from "./sungka";
import * as P from "./parol";
import * as Net from "./net";
import { QUESTIONS, pickQuestions } from "./trivia";
import { initAudio, setMuted, setNight, sfx } from "./audio";
import { draw, resize, toScreen, focusHouse, setCam, camTarget, HOUSES, darkness } from "./scene";
import * as scene from "./scene";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | number> = {}, ...kids: (Node | string | null | false)[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false) continue;
    if (k === "text") el.textContent = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
}

// ======================= in-game clock =======================
// 1 real second = 1 in-game minute. The calendar starts on a Friday evening, Dec 1, 5:30 PM.
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const START_MIN = 17 * 60 + 30;
function clockParts(total: number) {
  const m = START_MIN + Math.floor(total);
  const dayIndex = Math.floor(m / 1440);
  const mins = m % 1440;
  let month = 11, date = 1 + dayIndex;
  while (date > MDAYS[month]) { date -= MDAYS[month]; month = (month + 1) % 12; }
  const hh = Math.floor(mins / 60), mm = mins % 60;
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return {
    hour: mins / 60,
    day: `${DAYS[(4 + dayIndex) % 7]}, ${MONTHS[month]} ${date}`,
    time: `${h12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`,
  };
}

// ======================= HUD =======================
const hud = h("header", { class: "hud" });
const clock = h("div", { class: "clock", role: "timer", "aria-live": "off", "aria-label": "Time on the street" }, h("span", { class: "day" }), h("span", { class: "time" }));
const coinsEl = h("span", { class: "coins", "aria-live": "polite" }, h("i", { class: "coin", "aria-hidden": "true" }), h("span", { class: "n" }), h("span", { class: "sr", text: " coins" }));
const muteBtn = h("button", { class: "iconbtn", type: "button" });
const hudLeft = h("div", { class: "hud-left" }, clock);
hud.append(hudLeft, h("div", { class: "hud-right" }, coinsEl, muteBtn));
const h1 = document.querySelector("h1");
if (h1) hud.prepend(h1);
document.body.append(hud);

function renderCoins() { $(".n", coinsEl).textContent = String(save.coins); }
function renderMute() {
  muteBtn.replaceChildren(h("span", { class: "long", text: save.muted ? "Sound off" : "Sound on" }), h("span", { class: "short", "aria-hidden": "true", text: save.muted ? "Off" : "On" }));
  muteBtn.setAttribute("aria-pressed", String(!save.muted));
}
muteBtn.onclick = () => { save.muted = !save.muted; persist(); setMuted(save.muted); renderMute(); };
renderCoins(); renderMute();

let audioStarted = false;
addEventListener("pointerdown", () => { if (!audioStarted) { audioStarted = true; initAudio(save.muted); } }, { capture: true });
addEventListener("keydown", () => { if (!audioStarted) { audioStarted = true; initAudio(save.muted); } }, { capture: true });

// ======================= toast =======================
const toastEl = h("div", { class: "toast", role: "status", hidden: true });
document.body.append(toastEl);
let toastT = 0;
function toast(msg: string, ms = 2600) {
  toastEl.textContent = msg; toastEl.hidden = false;
  clearTimeout(toastT); toastT = window.setTimeout(() => (toastEl.hidden = true), ms);
}
function reward(n: number, why: string) {
  if (n <= 0) return;
  earn(n); renderCoins(); sfx("coin");
  toast(`+${n} coins: ${why}`);
}

// ======================= street =======================
const street = h("nav", { id: "street", "aria-label": "Kanto Lights street" });
const HOUSE_INFO = [
  { title: "Sungka", sub: "Lola's porch", open: () => openSungkaSetup() },
  { title: "Parolan", sub: "Lantern workshop", open: () => openParolSetup() },
  { title: "Tiangge", sub: "Cosmetics stall", open: () => openShop() },
  { title: "Tumbang Preso", sub: "Opens soon", open: null },
  { title: "Jeepney Route", sub: "Opens soon", open: null },
];
const houseBtns = HOUSE_INFO.map((info, i) => {
  const b = h("button", { class: "house", type: "button", "aria-disabled": info.open ? false : "true" }, h("b", { text: info.title }), h("small", { text: info.sub }));
  b.onclick = () => { sfx("tap"); if (info.open) info.open(); else toast(`${info.title} is still being built. It opens in a later update.`); };
  b.addEventListener("focus", () => focusHouse(i));
  street.append(b);
  return b;
});
const panL = h("button", { class: "iconbtn pan left", type: "button", "aria-label": "Walk left", text: "<" });
const panR = h("button", { class: "iconbtn pan right", type: "button", "aria-label": "Walk right", text: ">" });
const friendsBtn = h("button", { class: "btn friends", type: "button", text: "Play with friends" });
const hint = h("p", { class: "hint", text: "Tap a house to play" });
panL.onclick = () => setCam(camTarget() - scene.LW * 0.8);
panR.onclick = () => setCam(camTarget() + scene.LW * 0.8);
friendsBtn.onclick = () => openRoom();
street.append(panL, panR, hint);
document.body.append(street, friendsBtn);

// drag to pan
let drag: { x: number; cam: number; moved: boolean } | null = null;
const world = document.getElementById("world")!;
world.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, cam: camTarget(), moved: false }; });
addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 4) drag.moved = true;
  setCam(drag.cam - dx / scene.scale, true);
});
addEventListener("pointerup", () => (drag = null));
addEventListener("keydown", (e) => {
  if (current !== "street") return;
  if (e.key === "ArrowLeft") panL.click();
  if (e.key === "ArrowRight") panR.click();
});

let hovered = -1;
houseBtns.forEach((b, i) => { b.onmouseenter = () => (hovered = i); b.onmouseleave = () => (hovered = -1); });

const SIGN_LIFT = [118, 112, 94, 66, 66];
function layoutStreet() {
  HOUSES.forEach((hs, i) => {
    const p = toScreen(hs.x, 158 - SIGN_LIFT[i]);
    const b = houseBtns[i];
    b.style.left = p.x + "px";
    b.style.top = Math.max(84, p.y) + "px";
  });
  const narrow = scene.LW < scene.WORLD_W;
  panL.hidden = !narrow || camTarget() <= 1;
  panR.hidden = !narrow || camTarget() >= scene.WORLD_W - scene.LW - 1;
}

// ======================= screens =======================
type ScreenName = "street" | "panel" | "sungka" | "parol";
let current: ScreenName = "street";
const panel = h("section", { class: "screen", hidden: true, role: "dialog", "aria-modal": "true" });
const backBtn = h("button", { class: "iconbtn back", type: "button", text: "Back", hidden: true });
document.body.append(panel);
hudLeft.prepend(backBtn);
let onBack: () => void = () => goStreet();
backBtn.onclick = () => onBack();
addEventListener("keydown", (e) => { if (e.key === "Escape" && current !== "street") onBack(); });

function showPanel(title: string, ...kids: Node[]) {
  hideGames();
  panel.replaceChildren(h("div", { class: "notice" }, h("h2", { text: title, id: "ptitle" }), ...kids));
  panel.setAttribute("aria-labelledby", "ptitle");
  panel.removeAttribute("aria-label");
  panel.hidden = false;
  current = "panel";
  document.body.classList.add("away");
  backBtn.textContent = "Back";
  street.setAttribute("aria-hidden", "true");
  friendsBtn.hidden = true;
  backBtn.hidden = false;
  onBack = () => goStreet();
  const first = panel.querySelector<HTMLElement>("input, button");
  first?.focus();
}

function goStreet() {
  leaveRoom();
  leaveNight();
  hideGames();
  panel.hidden = true;
  backBtn.hidden = true;
  friendsBtn.hidden = false;
  street.removeAttribute("aria-hidden");
  document.body.classList.remove("away");
  current = "street";
  stopBot();
}

function hideGames() {
  sk.root.hidden = true;
  pr.root.hidden = true;
}

function choice(title: string, sub: string, fn: () => void) {
  const b = h("button", { class: "choice", type: "button" }, h("span", {}, h("b", { text: title }), h("small", { text: sub })), h("span", { class: "go", "aria-hidden": "true", text: ">" }));
  b.onclick = () => { sfx("tap"); fn(); };
  return b;
}

// ======================= name =======================
function askName(then: () => void) {
  const input = h("input", { id: "nm", maxlength: 14, autocomplete: "nickname", value: save.name, placeholder: "Your name" }) as HTMLInputElement;
  const go = h("button", { class: "btn", type: "submit", text: "That's me" });
  const form = h("form", {}, h("label", { for: "nm", text: "Your name shows to friends in a room. It stays on this device." }), input, h("div", { class: "row" }, go));
  form.onsubmit = (e) => { e.preventDefault(); save.name = cleanName(input.value) || "Guest"; persist(); then(); };
  showPanel("What should the street call you?", h("p", { text: "Welcome to Kanto Lights. Every house on this street is a game." }), form);
}

// ======================= SUNGKA =======================
type SkMode = { kind: "bot"; level: S.BotLevel } | { kind: "pass" } | { kind: "online"; mySide: S.Side };
const sk = {
  root: h("section", { class: "game", hidden: true, "aria-label": "Sungka" }),
  state: S.start(),
  shown: S.start().b,
  mode: { kind: "pass" } as SkMode,
  busy: false,
  moveNo: 0,
  hand: -1,
  handN: 0,
  board: h("div", { class: "board" }),
  canvas: h("canvas") as HTMLCanvasElement,
  status: h("p", { class: "status", "aria-live": "polite" }),
  players: h("p", { class: "players" }),
  pits: [] as HTMLButtonElement[],
  toolbar: h("div", { class: "toolbar" }),
  vertical: false,
};
sk.board.append(sk.canvas);
for (let i = 0; i < 16; i++) {
  const b = h("button", { class: "pit", type: "button", "data-store": i === 7 || i === 15 ? "true" : "false" }, h("span")) as HTMLButtonElement;
  b.onclick = () => humanMove(i);
  sk.pits.push(b);
  sk.board.append(b);
}
sk.root.append(sk.players, sk.status, sk.board, sk.toolbar);
document.body.append(sk.root);

const BW = 232, BH = 80;
function pitRect(i: number) {
  if (i === 7) return { x: 204, y: 8, w: 24, h: 64 };
  if (i === 15) return { x: 4, y: 8, w: 24, h: 64 };
  const col = i < 7 ? i : 14 - i;
  return { x: 34 + col * 24, y: i < 7 ? 44 : 12, w: 22, h: 24 };
}
function rot(r: { x: number; y: number; w: number; h: number }) {
  return sk.vertical ? { x: r.y, y: BW - r.x - r.w, w: r.h, h: r.w } : r;
}

function layoutBoard() {
  const narrow = innerWidth < 560;
  const availW = innerWidth - 20, availH = innerHeight - (narrow ? 310 : 290);
  sk.vertical = innerHeight > innerWidth * 1.1;
  const W = sk.vertical ? BH : BW, H = sk.vertical ? BW : BH;
  const sc = Math.max(1, Math.min(availW / W, availH / H, 5));
  sk.board.style.setProperty("--pitfont", Math.max(14, Math.round(sc * 5.5)) + "px");
  sk.canvas.width = W; sk.canvas.height = H;
  sk.board.style.width = W * sc + "px";
  sk.board.style.height = H * sc + "px";
  for (let i = 0; i < 16; i++) {
    const r = rot(pitRect(i));
    const b = sk.pits[i];
    b.style.left = (r.x / W) * 100 + "%";
    b.style.top = (r.y / H) * 100 + "%";
    b.style.width = (r.w / W) * 100 + "%";
    b.style.height = (r.h / H) * 100 + "%";
  }
  drawBoard();
}

function seeded(n: number) { let x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); }

function drawBoard() {
  const g = sk.canvas.getContext("2d")!;
  const W = sk.canvas.width, H = sk.canvas.height;
  g.save();
  g.clearRect(0, 0, W, H);
  if (sk.vertical) { g.translate(0, BW); g.rotate(-Math.PI / 2); }
  const [wood, woodD] = equipped("board").colors;
  const shells = equipped("shells").colors;
  // boat-shaped board
  g.fillStyle = "#140b06";
  g.fillRect(0, 4, BW, BH - 8); g.fillRect(2, 2, BW - 4, BH - 4);
  g.fillStyle = woodD; g.fillRect(2, 5, BW - 4, BH - 10); g.fillRect(4, 3, BW - 8, BH - 6);
  g.fillStyle = wood; g.fillRect(4, 5, BW - 8, BH - 12);
  for (let y = 8; y < BH - 8; y += 6) { g.fillStyle = woodD + "55"; g.fillRect(6, y, BW - 12, 1); }
  for (let i = 0; i < 16; i++) {
    const r = pitRect(i);
    const live = !sk.busy && S.legal(sk.state, i) && canTouch(i);
    g.fillStyle = "#140b06";
    g.fillRect(r.x + 1, r.y, r.w - 2, r.h); g.fillRect(r.x, r.y + 1, r.w, r.h - 2);
    g.fillStyle = live ? "#4c382d" : "#2b1a10";
    g.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    if (i === sk.hand) { g.fillStyle = "#fab048"; g.fillRect(r.x, r.y - 2, r.w, 2); g.fillRect(r.x, r.y + r.h, r.w, 2); }
    const n = sk.shown[i];
    const cap = r.h > 30 ? 60 : 14;
    for (let k = 0; k < Math.min(n, cap); k++) {
      const sx = r.x + 3 + Math.floor(seeded(i * 101 + k) * (r.w - 7));
      const sy = r.y + 3 + Math.floor(seeded(i * 37 + k * 7 + 3) * (r.h - 9));
      g.fillStyle = shells[1]; g.fillRect(sx, sy + 1, 3, 2);
      g.fillStyle = shells[0]; g.fillRect(sx, sy, 3, 2);
    }
  }
  g.restore();
  for (let i = 0; i < 16; i++) {
    const n = sk.shown[i];
    const b = sk.pits[i];
    (b.firstChild as HTMLElement).textContent = String(n);
    const live = !sk.busy && S.legal(sk.state, i) && canTouch(i);
    b.disabled = !live;
    b.dataset.live = String(live);
    const whose = i === 7 || i === 15 ? "store" : "house";
    const side = S.owner(i) === 0 ? sideName(0) : sideName(1);
    b.setAttribute("aria-label", `${side} ${whose}${whose === "house" ? " " + ((i % 8) + 1) : ""}, ${n} shells${live ? ". Sow from here" : ""}`);
  }
}

function sideName(p: S.Side) {
  const m = sk.mode;
  if (m.kind === "bot") return p === 0 ? displayName() : m.level === "easy" ? "Lola" : "Tito Ben";
  if (m.kind === "online") return p === m.mySide ? displayName() : peerName || "Friend";
  return p === 0 ? "Player 1" : "Player 2";
}

function canTouch(i: number) {
  const m = sk.mode;
  if (m.kind === "bot") return S.owner(i) === 0;
  if (m.kind === "online") return S.owner(i) === m.mySide;
  return true;
}

function renderSkStatus() {
  const [a, b] = S.score(sk.state);
  sk.players.replaceChildren(
    h("span", { "data-on": String(sk.state.turn === 0 && !sk.state.over), text: `${sideName(0)}: ${a}` }),
    h("span", { "data-on": String(sk.state.turn === 1 && !sk.state.over), text: `${sideName(1)}: ${b}` }),
  );
  if (sk.state.over) return;
  const who = sideName(sk.state.turn);
  const mine = sk.mode.kind === "pass" || (sk.mode.kind === "bot" && sk.state.turn === 0) || (sk.mode.kind === "online" && sk.state.turn === sk.mode.mySide);
  const where = sk.vertical ? (sk.state.turn === 0 ? "right" : "left") : sk.state.turn === 0 ? "bottom" : "top";
  sk.status.replaceChildren(mine ? `${who}, your turn.` : `${who} is thinking...`, h("small", { text: mine ? `Pick a house on the ${where} side.` : "Watch the shells move." }));
}

let botTimer = 0;
let gameToken = 0; // bumps whenever a game starts or the player leaves, so old animations stop quietly
function stopBot() { clearTimeout(botTimer); gameToken++; }

function startSungka(mode: SkMode) {
  stopBot();
  sk.mode = mode;
  sk.state = S.start();
  sk.shown = sk.state.b.slice();
  sk.moveNo = 0;
  sk.busy = false;
  sk.hand = -1;
  panel.hidden = true;
  sk.root.hidden = false;
  current = "sungka";
  document.body.classList.add("away");
  backBtn.hidden = false;
  backBtn.textContent = mode.kind === "online" ? "Leave room" : "Back";
  onBack = () => { backBtn.textContent = "Back"; goStreet(); };
  sk.toolbar.replaceChildren(rulesBtn());
  layoutBoard();
  renderSkStatus();
  sk.pits.find((b) => !b.disabled)?.focus();
  maybeBot();
}

function rulesBtn() {
  const b = h("button", { class: "ghost", type: "button", text: "How to play" });
  b.onclick = () => toast("Pick one of your houses. Drop one shell in each hole going around, skipping the other store. Land on shells: scoop them and keep going. End in your store: go again. End in your own empty house: take it plus the shells across.", 9000);
  return b;
}

function humanMove(i: number) {
  if (sk.busy || !S.legal(sk.state, i) || !canTouch(i)) return;
  if (sk.mode.kind === "online") room?.send({ t: "move", n: sk.moveNo, pit: i });
  runMove(i);
}

async function runMove(i: number) {
  const token = gameToken;
  const before = sk.state;
  const r = S.play(before, i);
  sk.busy = true;
  sk.moveNo++;
  const delay = reduce ? 30 : Math.max(35, Math.min(120, 7000 / r.steps.length));
  for (const st of r.steps) {
    if (st.k === "lift") { sk.shown[st.i] = 0; sk.hand = st.i; sk.handN = st.n; sfx("lift"); }
    else if (st.k === "drop") { sk.shown[st.i]++; sk.hand = st.i; sfx("drop", st.i); }
    else { sk.shown[st.to] += st.n; sk.shown[st.from] = 0; sfx("capture"); }
    drawBoard();
    await wait(st.k === "drop" ? delay : delay * 2.5);
    if (token !== gameToken) return;
  }
  sk.state = r.s;
  sk.shown = r.s.b.slice();
  sk.hand = -1;
  sk.busy = false;
  drawBoard();
  if (r.extra && !r.s.over) toast(`${sideName(before.turn)} ended in the store and goes again.`, 1600);
  else if (r.captured) toast(`${sideName(before.turn)} took ${r.captured} shells.`, 1600);
  if (r.s.over) return endSungka();
  renderSkStatus();
  if (sk.mode.kind !== "bot" || sk.state.turn === 0) sk.pits.find((b) => !b.disabled)?.focus();
  maybeBot();
}

function maybeBot() {
  if (sk.mode.kind !== "bot" || sk.state.turn !== 1 || sk.state.over || current !== "sungka") return;
  const level = sk.mode.level;
  botTimer = window.setTimeout(() => { if (current === "sungka") runMove(S.botMove(sk.state, level)); }, reduce ? 300 : 750);
}

function endSungka() {
  const [a, b] = S.score(sk.state);
  const m = sk.mode;
  let line = "";
  let coins = REWARD.sungkaDraw;
  if (m.kind === "pass") {
    line = a === b ? `A tie, ${a} to ${b}.` : `${sideName(a > b ? 0 : 1)} wins, ${Math.max(a, b)} to ${Math.min(a, b)}.`;
  } else {
    const mySide: S.Side = m.kind === "online" ? m.mySide : 0;
    const mine = mySide === 0 ? a : b, theirs = mySide === 0 ? b : a;
    if (mine > theirs) { line = `You win, ${mine} to ${theirs}.`; coins = REWARD.sungkaWin; save.stats.sungkaWins++; sfx("win"); }
    else if (mine < theirs) { line = `${sideName((1 - mySide) as S.Side)} wins, ${theirs} to ${mine}. Good game.`; coins = REWARD.sungkaLoss; }
    else line = `A tie, ${mine} to ${theirs}.`;
  }
  save.stats.sungkaGames++;
  persist();
  sk.status.replaceChildren(line, h("small", { text: `Every finished game earns coins for the tiangge.` }));
  reward(coins, "Sungka game");
  const again = h("button", { class: "btn", type: "button", text: "Play again" });
  again.onclick = () => {
    if (m.kind === "online") {
      if (!room?.isHost) return toast("The host starts the next game.");
      hostStart("sungka");
    } else startSungka(m);
  };
  sk.toolbar.replaceChildren(again, rulesBtn());
  again.focus();
  renderSkStatus();
}

function openSungkaSetup() {
  showPanel(
    "Sungka on Lola's porch",
    h("p", { text: "Two rows of houses, seven shells each. Sow them around the board and fill your store. Most shells wins." }),
    choice("Play Lola", "Easy. She's patient and a bit generous.", () => startSungka({ kind: "bot", level: "easy" })),
    choice("Play Tito Ben", "Hard. He counts every shell.", () => startSungka({ kind: "bot", level: "hard" })),
    choice("Pass and play", "Two people, one phone. Take turns.", () => startSungka({ kind: "pass" })),
    choice("Play online with a friend", "Make a room and share the code.", () => openRoom("sungka")),
  );
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ======================= PAROL =======================
type PrMode = { kind: "solo" } | { kind: "pass" } | { kind: "online"; myTurnFirst: boolean } | { kind: "night"; round: number };
const pr = {
  root: h("section", { class: "game", hidden: true, "aria-label": "Parol Workshop" }),
  lv: P.level(0),
  n: 0,
  cur: [] as number[],
  moves: 0,
  history: [] as number[][],
  mode: { kind: "solo" } as PrMode,
  flash: [] as number[],
  focusTip: -1,
  canvas: h("canvas", { width: 96, height: 104, "aria-hidden": "true" }) as HTMLCanvasElement,
  target: h("canvas", { width: 96, height: 104, "aria-hidden": "true" }) as HTMLCanvasElement,
  status: h("p", { class: "status", "aria-live": "polite" }),
  flips: h("div", { class: "flips" }),
  toolbar: h("div", { class: "toolbar" }),
  done: false,
};
const orderBox = h("div", { class: "order" }, h("span", { text: "Order card" }), pr.target);
const lanternBox = h("div", { class: "lantern" }, pr.canvas);
queueMicrotask(() => lanternBox.append(...tipLabels));
pr.root.append(pr.status, h("div", { class: "workbench" }, lanternBox, orderBox), pr.flips, pr.toolbar);
document.body.append(pr.root);

const TIP_NAMES = ["Top", "Upper right", "Lower right", "Lower left", "Upper left"];
const flipBtns = TIP_NAMES.map((nm, i) => {
  const b = h("button", { class: "ghost", type: "button", "aria-label": `Flip the ${nm.toLowerCase()} point with its panel`, text: `Flip ${i + 1}` });
  b.onclick = () => humanParol({ k: "flip", i });
  b.addEventListener("focus", () => { pr.focusTip = i; drawParol(); });
  b.addEventListener("blur", () => { pr.focusTip = -1; drawParol(); });
  return b;
});
const turnBtn = h("button", { class: "ghost", type: "button", text: "Spin center >" });
const backTurnBtn = h("button", { class: "ghost", type: "button", text: "< Spin center" });
const undoBtn = h("button", { class: "ghost", type: "button", text: "Undo" });
turnBtn.onclick = () => humanParol({ k: "turn" });
backTurnBtn.onclick = () => humanParol({ k: "back" });
undoBtn.onclick = () => {
  if (pr.mode.kind === "online" || !pr.history.length || pr.done) return;
  pr.cur = pr.history.pop()!; pr.moves++; drawParol(); renderParolStatus();
};
pr.flips.append(...flipBtns);
// Numbers next to each point so "Flip 3" is easy to find on the lantern.
const tipLabels = [0, 1, 2, 3, 4].map((i) => {
  const a = ((-90 + 72 * i) * Math.PI) / 180;
  const el = h("span", { class: "tipnum", "aria-hidden": "true", text: String(i + 1) });
  el.style.left = ((48 + 50 * Math.cos(a)) / 96) * 100 + "%";
  el.style.top = ((50 + 50 * Math.sin(a)) / 104) * 100 + "%";
  return el;
});

// geometry, in the 96x104 low-res canvas
const CX = 48, CY = 50, RO = 44, RI = 18;
const ang = (deg: number) => (deg * Math.PI) / 180;
const tipPt = (i: number) => [CX + RO * Math.cos(ang(-90 + 72 * i)), CY + RO * Math.sin(ang(-90 + 72 * i))];
const innerPt = (k: number) => [CX + RI * Math.cos(ang(-90 + 36 + 72 * k)), CY + RI * Math.sin(ang(-90 + 36 + 72 * k))];
function tri(p: number[], a: number[], b: number[], c: number[]) {
  const d = (p1: number[], p2: number[], p3: number[]) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = d(p, a, b), d2 = d(p, b, c), d3 = d(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
function slotAt(x: number, y: number) {
  const p = [x, y];
  for (let i = 0; i < 5; i++) {
    const a = innerPt((i + 4) % 5), b = innerPt(i);
    if (tri(p, tipPt(i), a, b)) return i;
    if (tri(p, [CX, CY], a, b)) return 5 + i;
  }
  return -1;
}
// slot map is static: compute once
const SLOTMAP: Int8Array = (() => {
  const m = new Int8Array(96 * 104);
  for (let y = 0; y < 104; y++) for (let x = 0; x < 96; x++) m[y * 96 + x] = slotAt(x + 0.5, y + 0.5);
  return m;
})();

function paintLantern(cv: HTMLCanvasElement, colors: number[], lit: boolean, hi: number[], focus: number) {
  const g = cv.getContext("2d")!;
  const pal = equipped("paper").colors;
  const img = g.createImageData(96, 104);
  const rgb = (s: string) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  for (let y = 0; y < 104; y++) for (let x = 0; x < 96; x++) {
    const s = SLOTMAP[y * 96 + x];
    const o = (y * 96 + x) * 4;
    if (s < 0) { img.data[o + 3] = 0; continue; }
    // frame: a pixel next to another slot or empty space is bamboo
    const nb = [SLOTMAP[y * 96 + x - 1], SLOTMAP[y * 96 + x + 1], SLOTMAP[(y - 1) * 96 + x], SLOTMAP[(y + 1) * 96 + x]];
    const edge = x === 0 || y === 0 || nb.some((v) => v !== s);
    let c = edge ? [58, 34, 20] : rgb(pal[colors[s] % pal.length]);
    if (!edge && lit) {
      const dx = x - CX, dy = y - CY, d = Math.sqrt(dx * dx + dy * dy) / RO;
      const k = 1.12 - d * 0.28;
      c = c.map((v) => Math.min(255, v * k));
    }
    if (!edge && hi.includes(s)) c = c.map((v) => Math.min(255, v + 60));
    if (s === focus || s === focus + 5) if (edge) c = [250, 176, 72];
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // tassels on the two lower tips
  for (const i of [2, 3]) {
    const [tx, ty] = tipPt(i);
    g.fillStyle = pal[colors[i] % pal.length];
    for (let k = 0; k < 6; k++) g.fillRect(Math.round(tx) - 1 + (k % 3), Math.round(ty) + k, 1, 1);
  }
}

function layoutParol() {
  const availW = innerWidth - 24, availH = innerHeight - (innerWidth < 560 ? 330 : 360);
  const sc = Math.max(1.5, Math.min(availW / 96 / 1.45, availH / 104, 6));
  pr.canvas.style.width = 96 * sc + "px"; pr.canvas.style.height = 104 * sc + "px";
  const tsc = Math.max(1, Math.floor(sc / 2.4));
  pr.target.style.width = 96 * tsc + "px"; pr.target.style.height = 104 * tsc + "px";
  drawParol();
}

function drawParol() {
  paintLantern(pr.canvas, pr.cur, pr.done, pr.flash, pr.focusTip);
  paintLantern(pr.target, pr.lv.target, true, [], -1);
  lanternBox.style.filter = pr.done ? "drop-shadow(0 0 18px rgba(250,176,72,.7))" : "none";
}

function parolTurnIsMine() {
  if (pr.mode.kind !== "online") return true;
  const evenMove = pr.moves % 2 === 0;
  return pr.mode.myTurnFirst ? evenMove : !evenMove;
}

function renderParolStatus() {
  const solved = P.same(pr.cur, pr.lv.target);
  const left = `Lantern ${pr.n + 1} of ${P.LEVEL_COUNT}. Moves ${pr.moves}, target ${pr.lv.par}.`;
  let who = "Match the order card.";
  if (pr.mode.kind === "pass") who = `Player ${(pr.moves % 2) + 1}'s move. Work together.`;
  if (pr.mode.kind === "online") who = parolTurnIsMine() ? "Your move. Work together." : `${peerName || "Friend"}'s move.`;
  if (pr.mode.kind === "night") who = nightRaceLine();
  if (!solved) pr.status.replaceChildren(who, h("small", { text: left }));
  const lock = pr.done || !parolTurnIsMine();
  [...flipBtns, turnBtn, backTurnBtn].forEach((b) => (b.disabled = lock));
  undoBtn.disabled = lock || !pr.history.length || pr.mode.kind === "online";
}

function startParol(n: number, mode: PrMode) {
  pr.n = n;
  pr.lv = P.level(n);
  pr.cur = pr.lv.startAt.slice();
  pr.moves = 0;
  pr.history = [];
  pr.mode = mode;
  pr.done = false;
  panel.hidden = true;
  pr.root.hidden = false;
  current = "parol";
  document.body.classList.add("away");
  backBtn.hidden = false;
  backBtn.textContent = mode.kind === "online" ? "Leave room" : mode.kind === "night" ? "Leave night" : "Back";
  onBack = () => { if (mode.kind === "online" || mode.kind === "night") goStreet(); else openParolSetup(); };
  pr.toolbar.replaceChildren(backTurnBtn, turnBtn, undoBtn, parolHelp());
  layoutParol();
  renderParolStatus();
  flipBtns[0].focus();
}

function parolHelp() {
  const b = h("button", { class: "ghost", type: "button", text: "How to play" });
  b.onclick = () => toast("Make the lantern match the order card. Spin moves the five center panels around. Flip swaps a point with the panel under it. You can also tap a point to flip it.", 8000);
  return b;
}

const moveCode = (m: P.Move) => (m.k === "flip" ? "f" + m.i : m.k);
const codeMove = (c: string): P.Move | null => {
  if (c === "turn" || c === "back") return { k: c };
  const m = /^f([0-4])$/.exec(c);
  return m ? { k: "flip", i: Number(m[1]) } : null;
};

function humanParol(m: P.Move) {
  if (pr.done || !parolTurnIsMine()) return;
  if (pr.mode.kind === "online") room?.send({ t: "pmove", n: pr.moves, m: moveCode(m) });
  applyParol(m);
}

function applyParol(m: P.Move) {
  pr.history.push(pr.cur);
  pr.cur = P.apply(pr.cur, m);
  pr.moves++;
  pr.flash = m.k === "flip" ? [m.i, 5 + m.i] : [5, 6, 7, 8, 9];
  sfx(m.k === "flip" ? "flip" : "turn");
  setTimeout(() => { pr.flash = []; drawParol(); }, reduce ? 0 : 180);
  if (P.same(pr.cur, pr.lv.target)) finishParol();
  drawParol();
  renderParolStatus();
}

function finishParol() {
  pr.done = true;
  const st = P.stars(pr.moves, pr.lv.par);
  const prev = save.parolBest[pr.lv.id] || 0;
  const coins = st > prev ? REWARD.parol[st] - REWARD.parol[prev] : 4;
  if (st > prev) save.parolBest[pr.lv.id] = st;
  save.stats.lanterns++;
  persist();
  sfx("win");
  if (pr.mode.kind === "night") {
    const round = pr.mode.round;
    night?.room.send({ t: "gn-solved", r: round, lv: pr.n, stars: st });
    pr.status.replaceChildren(`Lit! ${st} star${st === 1 ? "" : "s"} for your team.`, h("small", { text: "Next lantern coming up." }));
    pr.toolbar.replaceChildren();
    const nextN = (pr.n + 1) % P.LEVEL_COUNT;
    setTimeout(() => { if (current === "parol" && pr.mode.kind === "night" && pr.mode.round === round && nightRaceOn(round)) startParol(nextN, pr.mode); }, 1200);
    return;
  }
  pr.status.replaceChildren(`Lit! ${"*".repeat(st)}${".".repeat(3 - st)} in ${pr.moves} moves.`, h("small", { text: st === 3 ? "Right on target. Beautiful work." : `The target was ${pr.lv.par} moves. Try again for more stars.` }));
  reward(coins, `Lantern ${pr.n + 1}`);
  const next = h("button", { class: "btn", type: "button", text: pr.n + 1 < P.LEVEL_COUNT ? "Next lantern" : "Back to the workshop" });
  next.onclick = () => {
    if (pr.mode.kind === "online") {
      if (!room?.isHost) return toast("The host picks the next lantern.");
      hostStart("parol", Math.min(pr.n + 1, P.LEVEL_COUNT - 1));
    } else if (pr.n + 1 < P.LEVEL_COUNT) startParol(pr.n + 1, pr.mode);
    else openParolSetup();
  };
  const retry = h("button", { class: "ghost", type: "button", text: "Try again" });
  retry.onclick = () => (pr.mode.kind === "online" ? (room?.isHost ? hostStart("parol", pr.n) : toast("The host restarts the lantern.")) : startParol(pr.n, pr.mode));
  pr.toolbar.replaceChildren(next, retry);
  next.focus();
  renderParolStatus();
}

pr.canvas.addEventListener("pointerdown", (e) => {
  const r = pr.canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 96, y = ((e.clientY - r.top) / r.height) * 104;
  const s = SLOTMAP[Math.floor(y) * 96 + Math.floor(x)];
  if (s >= 0 && s < 5) humanParol({ k: "flip", i: s });
  else if (s >= 5) humanParol({ k: "turn" });
});

function unlocked(n: number) { return n === 0 || (save.parolBest["p" + (n - 1)] || 0) > 0; }

function openParolSetup(mode: PrMode = { kind: "solo" }) {
  const grid = h("div", { class: "levels" });
  for (let n = 0; n < P.LEVEL_COUNT; n++) {
    const best = save.parolBest["p" + n] || 0;
    const ok = unlocked(n);
    const b = h("button", { class: "lv", type: "button", disabled: !ok, "aria-label": `Lantern ${n + 1}${ok ? `, ${best} of 3 stars` : ", locked"}` }, h("span", { text: String(n + 1) }), h("small", { text: ok ? "*".repeat(best) + ".".repeat(3 - best) : "locked" }));
    b.onclick = () => startParol(n, mode);
    grid.append(b);
  }
  const modeRow = h("div", { class: "row" });
  const solo = h("button", { class: mode.kind === "solo" ? "btn" : "ghost", type: "button", "aria-pressed": String(mode.kind === "solo"), text: "Solo" });
  const pass = h("button", { class: mode.kind === "pass" ? "btn" : "ghost", type: "button", "aria-pressed": String(mode.kind === "pass"), text: "Pass and play" });
  const online = h("button", { class: "ghost", type: "button", text: "With a friend online" });
  solo.onclick = () => openParolSetup({ kind: "solo" });
  pass.onclick = () => openParolSetup({ kind: "pass" });
  online.onclick = () => openRoom("parol");
  modeRow.append(solo, pass, online);
  showPanel(
    "Parolan, the lantern workshop",
    h("p", { text: "Neighbors drop off order cards for their Christmas lanterns. Match each card with as few moves as you can. Co-op works too: take turns on the same lantern." }),
    modeRow,
    grid,
  );
}

// ======================= TIANGGE (shop) =======================
const SLOT_NAMES: Record<Slot, string> = { shells: "Sungka shells", board: "Sungka boards", lights: "Street lights", paper: "Lantern paper" };
function openShop() {
  const rows: Node[] = [
    h("p", { text: `Looks only. Nothing here helps you win, and nothing costs real money. You've earned ${save.earned} coins so far. A finished game pays 12 to 30.` }),
  ];
  for (const slot of Object.keys(SLOT_NAMES) as Slot[]) {
    rows.push(h("p", { class: "slot-title", text: SLOT_NAMES[slot] }));
    for (const it of ITEMS.filter((i) => i.slot === slot)) {
      const owned = save.owned.includes(it.id);
      const on = save.equip[slot] === it.id;
      const sw = h("span", { class: "swatch", "aria-hidden": "true" });
      it.colors.slice(0, 4).forEach((c) => sw.append(h("i", { style: `background:${c}` })));
      if (it.colors.length === 1) (sw.firstChild as HTMLElement).style.gridColumn = "1 / 3";
      let act: HTMLElement;
      if (on) act = h("span", { class: "tag", text: "In use" });
      else if (owned) { act = h("button", { class: "ghost", type: "button", text: "Use" }); act.onclick = () => { equip(it.id); sfx("tap"); openShop(); }; }
      else {
        const can = save.coins >= it.price;
        act = h("button", { class: "btn", type: "button", disabled: !can, "aria-label": `Buy ${it.name} for ${it.price} coins`, text: `${it.price} coins` });
        act.onclick = () => { if (buy(it.id)) { renderCoins(); sfx("coin"); toast(`${it.name} is yours and in use.`); openShop(); } };
      }
      rows.push(h("div", { class: "shoprow" }, sw, h("span", {}, h("b", { text: it.name }), h("small", { text: it.note })), act));
    }
  }
  showPanel("Tiangge", ...rows);
}

// ======================= ROOMS =======================
let room: Net.Room | null = null;
let peerName = "";
let roomGame: "sungka" | "parol" = "sungka";
let roomView: HTMLElement | null = null;

function leaveRoom() {
  if (room) { room.leave(); room = null; }
  peerName = "";
}

function openRoom(game?: "sungka" | "parol", code?: string) {
  if (!save.name) return askName(() => openRoom(game, code));
  if (game) roomGame = game;
  if (code) return joinRoom(code, false);
  const input = h("input", { id: "code", maxlength: 4, autocomplete: "off", autocapitalize: "characters", inputmode: "text", placeholder: "ABCD", spellcheck: "false" }) as HTMLInputElement;
  const joinB = h("button", { class: "btn", type: "submit", text: "Join" });
  const form = h("form", {}, h("label", { for: "code", text: "Got a code from a friend?" }), input, h("div", { class: "row" }, joinB));
  form.onsubmit = (e) => {
    e.preventDefault();
    const c = input.value.toUpperCase().trim();
    if (Net.validNightCode(c)) return joinNight(c);
    if (!Net.validCode(c)) return toast("Room codes have 4 letters. Game Night codes have 5.");
    joinRoom(c, false);
  };
  showPanel(
    "Play with friends",
    h("p", { text: "Make a room, then send the code or link to one friend. No accounts. Rooms close when you both leave." }),
    choice("Make a room", roomGame === "sungka" ? "You'll start with Sungka." : "You'll start with lantern co-op.", () => joinRoom(Net.newCode(), true)),
    choice("Host a Game Night", "Up to 30 phones in teams. Put this screen on a TV or laptop.", () => hostNight()),
    form,
  );
}

function joinRoom(code: string, isHost: boolean) {
  leaveRoom();
  const codeEl = h("p", { class: "code", text: code });
  const statusEl = h("p", { class: "small", "aria-live": "polite", text: "Connecting..." });
  const who = h("ul", { class: "who" });
  const share = h("button", { class: "ghost", type: "button", text: "Share link" });
  const link = `${location.origin}${location.pathname}?room=${code}`;
  share.onclick = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Kanto Lights", text: `Play with me on Kanto Lights. Room ${code}`, url: link });
      else { await navigator.clipboard.writeText(link); toast("Link copied."); }
    } catch { /* closed the share sheet */ }
  };
  const pick = h("div", { class: "row" });
  const startS = h("button", { class: "btn", type: "button", text: "Start Sungka", disabled: true });
  const startP = h("button", { class: "ghost", type: "button", text: "Start lantern co-op", disabled: true });
  startS.onclick = () => hostStart("sungka");
  startP.onclick = () => hostStart("parol", firstOpenLantern());
  if (isHost) pick.append(...(roomGame === "parol" ? [startP, startS] : [startS, startP]));
  if (roomGame === "parol") { startP.className = "btn"; startS.className = "ghost"; }
  roomView = h("div", {}, h("p", { text: isHost ? "Send this code to a friend:" : "You're in room" }), codeEl, h("div", { class: "row" }, share), statusEl, who, pick);
  showPanel(isHost ? "Your room" : "Joining a room", roomView);
  onBack = () => goStreet();

  room = Net.join(code, displayName(), isHost, {
    status: (s) => { statusEl.textContent = s === "live" ? (isHost ? "Waiting for your friend..." : "Waiting for the host to pick a game...") : s === "error" ? "Couldn't reach the room server. Check your connection and try again." : "Connecting..."; },
    peers: (list) => {
      who.replaceChildren(...list.map((p) => h("li", {}, h("span", { text: p.name }), h("span", { class: "small", text: p.id === room?.me ? "you" : list[0].id === p.id ? "host" : "" }))));
      const other = list.find((p) => p.id !== room?.me);
      const hadPeer = !!peerName;
      peerName = other?.name || "";
      if (isHost) {
        startS.disabled = startP.disabled = !other;
        if (other) statusEl.textContent = `${other.name} is here. Pick a game.`;
        // Only two players per room for now: tell any third person it's full.
        list.slice(2).forEach((p) => { if (p.id !== room?.me) room?.send({ t: "full", to: p.id }); });
      }
      if (hadPeer && !other && current !== "panel") { toast("Your friend left the room."); }
    },
    msg: (m, from) => onRoomMsg(m, from, isHost),
  });
}

function firstOpenLantern() {
  for (let n = 0; n < P.LEVEL_COUNT; n++) if (!(save.parolBest["p" + n] > 0)) return n;
  return 0;
}

function hostStart(game: "sungka" | "parol", level = 0) {
  if (!room) return;
  const other = room.peers().find((p) => p.id !== room!.me);
  if (!other) return toast("Your friend isn't in the room yet.");
  const hostFirst = Math.random() < 0.5;
  room.send({ t: "start", game, host: room.me, guest: other.id, level, hostFirst });
  beginOnline(game, level, hostFirst, true);
}

function beginOnline(game: "sungka" | "parol", level: number, hostFirst: boolean, amHost: boolean) {
  const iGoFirst = amHost === hostFirst;
  if (game === "sungka") startSungka({ kind: "online", mySide: iGoFirst ? 0 : 1 });
  else startParol(Math.max(0, Math.min(P.LEVEL_COUNT - 1, level | 0)), { kind: "online", myTurnFirst: iGoFirst });
  toast(iGoFirst ? "You go first." : `${peerName || "Your friend"} goes first.`);
}

function onRoomMsg(m: Net.Msg, from: string, isHost: boolean) {
  if (!room) return;
  switch (m.t) {
    case "start":
      if (isHost || m.guest !== room.me || (m.game !== "sungka" && m.game !== "parol")) return;
      beginOnline(m.game, Number(m.level) || 0, !!m.hostFirst, false);
      break;
    case "move":
      if (current !== "sungka" || sk.mode.kind !== "online" || sk.busy) return;
      if (m.n !== sk.moveNo || sk.state.turn === sk.mode.mySide || !S.legal(sk.state, m.pit)) return;
      runMove(m.pit);
      break;
    case "pmove": {
      if (current !== "parol" || pr.mode.kind !== "online" || parolTurnIsMine() || m.n !== pr.moves) return;
      const mv = codeMove(String(m.m));
      if (mv) applyParol(mv);
      break;
    }
    case "full":
      if (m.to === room.me) { leaveRoom(); showPanel("That room is full", h("p", { text: "Rooms are for two players for now. Ask your friend to make a new one, or make your own." }), choice("Make my own room", "Get a new code", () => openRoom())); }
      break;
    case "bye":
      if (from !== room.me && current !== "panel") toast(`${peerName || "Your friend"} left the room.`);
      break;
  }
}

// ======================= GAME NIGHT =======================
// One host screen (TV or laptop) and up to 30 phones in 2 to 4 teams. The host holds all state and
// broadcasts a snapshot; phones only send answers and solved lanterns. Nothing is stored after the night.
const TEAMS = [
  { name: "Parol", color: "#e8574a" },
  { name: "Sampaguita", color: "#f4ead4" },
  { name: "Kalamansi", color: "#7fc98a" },
  { name: "Bibingka", color: "#f3c65a" },
];
const MAX_PLAYERS = 30;
const Q_SECONDS = 20;
const QS_PER_ROUND = 8;
const RACE_SECONDS = 180;

type NightPhase = "lobby" | "q" | "reveal" | "race" | "results";
interface NightState {
  phase: NightPhase;
  teams: number; // how many teams are in play
  roster: Record<string, { name: string; team: number }>;
  points: Record<string, number>;
  round: number; // bumps on each new question or race, so late messages can be ignored
  q?: { n: number; of: number; i: number; left: number; answered: number };
  reveal?: { i: number; gained: Record<string, number> };
  race?: { left: number; lit: number[] };
  last?: "trivia" | "race";
}

interface Night {
  code: string;
  host: boolean;
  room: Net.Room;
  s: NightState;
  hostId: string;
  // host only
  answers: Map<string, { c: number; left: number }>;
  qList: number[];
  qPos: number;
  timer: number;
  removed: Set<string>;
  view: HTMLElement;
}
let night: Night | null = null;

function teamScores(s: NightState) {
  const tot = new Array(s.teams).fill(0), cnt = new Array(s.teams).fill(0);
  for (const [id, p] of Object.entries(s.roster)) { if (p.team < s.teams) { tot[p.team] += s.points[id] || 0; cnt[p.team]++; } }
  // Average per player, so a bigger team doesn't win just by being bigger.
  return tot.map((t, i) => (cnt[i] ? Math.round(t / cnt[i]) : 0));
}

function leaveNight() {
  if (!night) return;
  clearInterval(night.timer);
  night.room.leave();
  night = null;
  document.body.classList.remove("night-host");
  panel.classList.remove("wide");
}

function nightRaceOn(round: number) { return !!night && night.s.phase === "race" && night.s.round === round; }
function nightRaceLine() {
  if (!night) return "";
  const me = night.s.roster[night.room.me];
  const left = night.s.race?.left ?? 0;
  return `Team ${me ? TEAMS[me.team].name : ""}: light as many as you can. ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left.`;
}

function swatch(team: number) {
  return h("i", { class: "teamdot", style: `background:${TEAMS[team].color}`, "aria-hidden": "true" });
}

// ---------- host ----------
function hostNight() {
  if (!save.name) return askName(() => hostNight());
  leaveRoom();
  leaveNight();
  const code = Net.newNightCode();
  const view = h("div", { class: "stage" });
  const s: NightState = { phase: "lobby", teams: 2, roster: {}, points: {}, round: 0 };
  panel.replaceChildren(view);
  panel.removeAttribute("aria-labelledby");
  panel.setAttribute("aria-label", "Game Night host screen");
  panel.hidden = false;
  panel.classList.add("wide");
  current = "panel";
  document.body.classList.add("away", "night-host");
  backBtn.hidden = false;
  backBtn.textContent = "End night";
  onBack = () => { panel.classList.remove("wide"); goStreet(); };
  const room = Net.join(code, displayName() + " (host)", true, {
    status: (st) => { if (st === "error") toast("Couldn't reach the room server. Check the connection."); },
    peers: (list) => hostPeers(list),
    msg: (m, from) => hostMsg(m, from),
  }, "kanto-night-");
  night = { code, host: true, room, s, hostId: room.me, answers: new Map(), qList: [], qPos: 0, timer: 0, removed: new Set(), view };
  renderHost();
}

function hostPeers(list: Net.Peer[]) {
  const n = night;
  if (!n || !n.host) return;
  const present = new Set(list.map((p) => p.id));
  // drop players who left, keep their points out of the averages
  for (const id of Object.keys(n.s.roster)) if (!present.has(id)) delete n.s.roster[id];
  for (const p of list) {
    if (p.id === n.room.me || n.removed.has(p.id) || n.s.roster[p.id]) continue;
    if (Object.keys(n.s.roster).length >= MAX_PLAYERS) { n.room.send({ t: "full", to: p.id }); continue; }
    const counts = new Array(n.s.teams).fill(0);
    Object.values(n.s.roster).forEach((r) => counts[r.team]++);
    n.s.roster[p.id] = { name: cleanName(p.name) || "Guest", team: counts.indexOf(Math.min(...counts)) };
  }
  broadcastNight();
  renderHost();
}

function hostMsg(m: Net.Msg, from: string) {
  const n = night;
  if (!n || !n.host || !n.s.roster[from]) return;
  if (m.t === "gn-answer" && n.s.phase === "q" && n.s.q && m.q === n.s.round) {
    const c = Number(m.c);
    if (!n.answers.has(from) && c >= 0 && c < 4) {
      n.answers.set(from, { c, left: n.s.q.left });
      n.s.q.answered = n.answers.size;
      if (n.answers.size >= Object.keys(n.s.roster).length) revealQuestion();
      else { broadcastNight(); renderHost(); }
    }
  } else if (m.t === "gn-solved" && n.s.phase === "race" && n.s.race && m.r === n.s.round) {
    const stars = Math.max(1, Math.min(3, Number(m.stars) || 1));
    n.s.points[from] = (n.s.points[from] || 0) + stars * 100;
    n.s.race.lit[n.s.roster[from].team]++;
    broadcastNight();
    renderHost();
  }
}

function broadcastNight() { if (night?.host) night.room.send({ t: "gn", s: night.s }); }

function startTrivia() {
  const n = night!;
  n.qList = pickQuestions(QS_PER_ROUND, Date.now() & 0xffff);
  n.qPos = 0;
  n.s.last = "trivia";
  nextQuestion();
}

function nextQuestion() {
  const n = night!;
  clearInterval(n.timer);
  if (n.qPos >= n.qList.length) return showResults();
  n.answers.clear();
  n.s.round++;
  n.s.phase = "q";
  n.s.q = { n: n.qPos + 1, of: n.qList.length, i: n.qList[n.qPos], left: Q_SECONDS, answered: 0 };
  n.s.reveal = undefined;
  n.qPos++;
  n.timer = window.setInterval(() => {
    if (!night || night.s.phase !== "q" || !night.s.q) return;
    night.s.q.left--;
    if (night.s.q.left <= 0) revealQuestion();
    else { broadcastNight(); renderHost(); }
  }, 1000);
  broadcastNight();
  renderHost();
}

function revealQuestion() {
  const n = night!;
  clearInterval(n.timer);
  const q = QUESTIONS[n.s.q!.i];
  const gained: Record<string, number> = {};
  n.answers.forEach((a, id) => {
    if (a.c === q.a) { gained[id] = 100 + Math.round((50 * a.left) / Q_SECONDS); n.s.points[id] = (n.s.points[id] || 0) + gained[id]; }
  });
  n.s.phase = "reveal";
  n.s.reveal = { i: n.s.q!.i, gained };
  sfx("capture");
  broadcastNight();
  renderHost();
}

function startRace() {
  const n = night!;
  clearInterval(n.timer);
  n.s.round++;
  n.s.phase = "race";
  n.s.last = "race";
  n.s.race = { left: RACE_SECONDS, lit: new Array(n.s.teams).fill(0) };
  n.timer = window.setInterval(() => {
    if (!night || night.s.phase !== "race" || !night.s.race) return;
    night.s.race.left--;
    if (night.s.race.left <= 0) showResults();
    else { broadcastNight(); renderHost(); }
  }, 1000);
  broadcastNight();
  renderHost();
}

function showResults() {
  const n = night!;
  clearInterval(n.timer);
  n.s.phase = "results";
  sfx("win");
  broadcastNight();
  renderHost();
}

function renderHost() {
  const n = night;
  if (!n || !n.host) return;
  const s = n.s;
  const scores = teamScores(s);
  const v = n.view;
  const link = `${location.origin}${location.pathname}?night=${n.code}`;
  const teamCols = h("div", { class: "teams" });
  for (let t = 0; t < s.teams; t++) {
    const members = Object.entries(s.roster).filter(([, p]) => p.team === t);
    const ul = h("ul", { class: "who" });
    members.forEach(([id, p]) => {
      const li = h("li", {}, h("span", { text: p.name }));
      if (s.phase === "lobby") {
        const rm = h("button", { class: "link", type: "button", "aria-label": `Remove ${p.name}`, text: "Remove" });
        rm.onclick = () => { n.removed.add(id); delete s.roster[id]; n.room.send({ t: "gn-kick", to: id }); broadcastNight(); renderHost(); };
        li.append(rm);
      } else li.append(h("span", { class: "small", text: String(s.points[id] || 0) }));
      ul.append(li);
    });
    teamCols.append(h("section", { class: "team", "aria-label": `Team ${TEAMS[t].name}` }, h("h3", {}, swatch(t), ` ${TEAMS[t].name}`, h("span", { class: "score", text: s.phase === "lobby" ? `${members.length}` : `${scores[t]}` })), ul));
  }
  const count = Object.keys(s.roster).length;

  if (s.phase === "lobby") {
    const teamBtns = h("div", { class: "row" }, h("span", { class: "small", text: "Teams:" }));
    [2, 3, 4].forEach((k) => {
      const b = h("button", { class: s.teams === k ? "btn" : "ghost", type: "button", "aria-pressed": String(s.teams === k), text: String(k) });
      b.onclick = () => { s.teams = k; reshuffle(); };
      teamBtns.append(b);
    });
    const shuffle = h("button", { class: "ghost", type: "button", text: "Shuffle teams" });
    shuffle.onclick = () => reshuffle(true);
    teamBtns.append(shuffle);
    const trivia = h("button", { class: "btn", type: "button", text: "Start Barrio Trivia", disabled: count < 1 });
    const race = h("button", { class: "btn", type: "button", text: "Start lantern race", disabled: count < 1 });
    trivia.onclick = () => startTrivia();
    race.onclick = () => startRace();
    v.replaceChildren(
      h("h2", { text: "Game Night" }),
      h("p", { class: "small", text: "On your phone: open Kanto Lights, tap Play with friends, and type this code. Or open the link." }),
      h("p", { class: "code", text: n.code }),
      h("p", { class: "small linkline", text: link }),
      h("p", { "aria-live": "polite", text: `${count} of ${MAX_PLAYERS} players in. First names only. Nothing is saved after tonight.` }),
      teamBtns, teamCols, h("div", { class: "row" }, trivia, race),
    );
  } else if (s.phase === "q" || s.phase === "reveal") {
    const i = s.phase === "q" ? s.q!.i : s.reveal!.i;
    const q = QUESTIONS[i];
    const opts = h("ol", { class: "opts" });
    q.o.forEach((o, k) => opts.append(h("li", { "data-right": String(s.phase === "reveal" && k === q.a) }, h("b", { text: "ABCD"[k] }), ` ${o}`)));
    const top = s.phase === "q"
      ? h("p", { class: "small", "aria-live": "off", text: `Question ${s.q!.n} of ${s.q!.of}. ${s.q!.left} s left. ${s.q!.answered} of ${count} answered.` })
      : h("p", { class: "small", text: `Answer: ${"ABCD"[q.a]}, ${q.o[q.a]}.` });
    const nextB = h("button", { class: "btn", type: "button", text: s.phase === "q" ? "Show the answer" : night!.qPos >= night!.qList.length ? "See the scores" : "Next question" });
    nextB.onclick = () => (s.phase === "q" ? revealQuestion() : nextQuestion());
    v.replaceChildren(h("h2", { class: "bigq", text: q.q }), top, opts, h("div", { class: "row" }, nextB), teamCols);
  } else if (s.phase === "race") {
    const left = s.race!.left;
    const bars = h("div", { class: "bars" });
    for (let t = 0; t < s.teams; t++) bars.append(h("p", {}, swatch(t), ` ${TEAMS[t].name}: ${s.race!.lit[t]} lantern${s.race!.lit[t] === 1 ? "" : "s"} lit, ${scores[t]} points`));
    const stop = h("button", { class: "ghost", type: "button", text: "End the race now" });
    stop.onclick = () => showResults();
    v.replaceChildren(h("h2", { text: "Lantern race" }), h("p", { class: "code", text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` }), h("p", { class: "small", text: "Every phone builds the same lanterns in order. Three stars is worth 300 points." }), bars, h("div", { class: "row" }, stop), teamCols);
  } else {
    const order = scores.map((sc, t) => ({ sc, t })).sort((a, b) => b.sc - a.sc);
    const best = Object.entries(s.points).filter(([id]) => s.roster[id]).sort((a, b) => b[1] - a[1])[0];
    const list = h("ol", { class: "podium" });
    order.forEach(({ sc, t }) => list.append(h("li", {}, swatch(t), ` Team ${TEAMS[t].name}`, h("span", { class: "score", text: String(sc) }))));
    const again = h("button", { class: "btn", type: "button", text: "Back to the lobby" });
    again.onclick = () => { s.phase = "lobby"; broadcastNight(); renderHost(); };
    const tri = h("button", { class: "ghost", type: "button", text: "Another trivia round" });
    tri.onclick = () => startTrivia();
    const race = h("button", { class: "ghost", type: "button", text: "Another lantern race" });
    race.onclick = () => startRace();
    v.replaceChildren(
      h("h2", { text: order.length ? `Team ${TEAMS[order[0].t].name} takes it` : "Scores" }),
      h("p", { class: "small", text: best ? `Top player: ${s.roster[best[0]].name}, ${best[1]} points. Team scores are averages, so team size doesn't decide it.` : "Team scores are averages, so team size doesn't decide it." }),
      list, h("div", { class: "row" }, again, tri, race),
    );
  }
}

function reshuffle(random = false) {
  const n = night!;
  const ids = Object.keys(n.s.roster);
  if (random) for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  ids.forEach((id, k) => (n.s.roster[id].team = k % n.s.teams));
  broadcastNight();
  renderHost();
}

// ---------- player ----------
function joinNight(code: string) {
  if (!save.name) return askName(() => joinNight(code));
  leaveRoom();
  leaveNight();
  const view = h("div", {});
  showPanel("Game Night", view);
  view.replaceChildren(h("p", { "aria-live": "polite", text: "Joining..." }));
  const room = Net.join(code, displayName(), false, {
    status: (st) => { if (st === "error") view.replaceChildren(h("p", { text: "Couldn't reach the room server. Check your connection and the code." })); },
    peers: (list) => { if (night && !night.hostId) { const host = list.find((p) => p.at === 0); if (host) night.hostId = host.id; } },
    msg: (m, from) => playerMsg(m, from),
  }, "kanto-night-");
  night = { code, host: false, room, s: { phase: "lobby", teams: 2, roster: {}, points: {}, round: 0 }, hostId: "", answers: new Map(), qList: [], qPos: 0, timer: 0, removed: new Set(), view };
  onBack = () => goStreet();
  backBtn.textContent = "Leave night";
}

let lastAnswered = -1;
function playerMsg(m: Net.Msg, from: string) {
  const n = night;
  if (!n || n.host) return;
  if ((m.t === "gn-kick" || m.t === "full") && m.to === n.room.me) {
    leaveNight();
    showPanel(m.t === "full" ? "This night is full" : "You were removed", h("p", { text: m.t === "full" ? "Game Night rooms take up to 30 players." : "The host removed you from this Game Night." }));
    return;
  }
  if (m.t !== "gn" || (n.hostId && from !== n.hostId)) return;
  if (!n.hostId) n.hostId = from;
  const s = m.s as NightState;
  if (!s || typeof s !== "object" || !s.roster || !s.phase) return;
  const prevPhase = n.s.phase, prevRound = n.s.round;
  n.s = s;
  if (s.phase === "race") {
    if (current !== "parol" || pr.mode.kind !== "night" || pr.mode.round !== s.round) startParol(0, { kind: "night", round: s.round });
    else renderParolStatus();
    return;
  }
  if (current === "parol" && pr.mode.kind === "night") { pr.root.hidden = true; panel.hidden = false; current = "panel"; }
  if (prevPhase !== s.phase || prevRound !== s.round || s.phase === "q") renderPlayer();
}

function renderPlayer() {
  const n = night;
  if (!n) return;
  const s = n.s, me = s.roster[n.room.me], v = n.view;
  backBtn.textContent = "Leave night";
  onBack = () => goStreet();
  const myTeam = me ? h("p", { class: "teamline" }, swatch(me.team), ` You're on Team ${TEAMS[me.team].name}`) : h("p", { text: "Waiting for the host to add you..." });
  if (s.phase === "lobby") {
    v.replaceChildren(myTeam, h("p", { text: "Watch the big screen. The host starts the first game." }));
  } else if (s.phase === "q" && s.q) {
    const q = QUESTIONS[s.q.i];
    if (lastAnswered === s.round) {
      v.replaceChildren(myTeam, h("p", { class: "bigq", text: q.q }), h("p", { "aria-live": "polite", text: `Locked in. ${s.q.left} s left.` }));
      return;
    }
    const grid = h("div", { class: "answers" });
    q.o.forEach((o, k) => {
      const b = h("button", { class: "ans", type: "button" }, h("b", { text: "ABCD"[k] }), h("span", { text: o }));
      b.onclick = () => { lastAnswered = s.round; n.room.send({ t: "gn-answer", q: s.round, c: k }); sfx("tap"); renderPlayer(); };
      grid.append(b);
    });
    const prev = v.querySelector(".answers");
    if (prev && v.dataset.round === String(s.round)) { const t = v.querySelector(".qleft"); if (t) t.textContent = `${s.q.left} s left`; return; }
    v.dataset.round = String(s.round);
    v.replaceChildren(myTeam, h("p", { class: "bigq", text: q.q }), h("p", { class: "small qleft", text: `${s.q.left} s left` }), grid);
    (grid.firstChild as HTMLElement)?.focus();
  } else if (s.phase === "reveal" && s.reveal) {
    const q = QUESTIONS[s.reveal.i];
    const got = s.reveal.gained[n.room.me];
    v.dataset.round = "";
    v.replaceChildren(myTeam, h("p", { class: "bigq", text: got ? `Correct! +${got}` : "Not this time." }), h("p", { text: `Answer: ${q.o[q.a]}.` }), h("p", { class: "small", text: `Your total: ${s.points[n.room.me] || 0}` }));
    if (got) sfx("coin");
  } else if (s.phase === "results") {
    const scores = teamScores(s);
    const order = scores.map((sc, t) => ({ sc, t })).sort((a, b) => b.sc - a.sc);
    const list = h("ol", { class: "podium" });
    order.forEach(({ sc, t }) => list.append(h("li", {}, swatch(t), ` Team ${TEAMS[t].name}`, h("span", { class: "score", text: String(sc) }))));
    v.replaceChildren(myTeam, h("p", { class: "bigq", text: "Final scores" }), list, h("p", { class: "small", text: `You scored ${s.points[n.room.me] || 0}.` }));
    reward(REWARD.sungkaDraw, "Game Night");
  }
}

// ======================= main loop =======================
let last = performance.now();
let acc = 0;
function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!document.hidden) { save.clock += dt; acc += dt; }
  if (acc > 5) { acc = 0; persist(); }
  const c = clockParts(save.clock);
  const dayEl = $(".day", clock), timeEl = $(".time", clock);
  if (dayEl.textContent !== c.day) dayEl.textContent = c.day;
  if (timeEl.textContent !== c.time) timeEl.textContent = c.time;
  setNight(darkness(c.hour));
  draw(c.hour, hovered);
  if (current === "street") layoutStreet();
  requestAnimationFrame(frame);
}

addEventListener("resize", () => {
  resize();
  if (current === "sungka") layoutBoard();
  if (current === "parol") layoutParol();
});
addEventListener("beforeunload", () => { persist(); leaveRoom(); leaveNight(); });

// start
resize();
focusHouse(0);
setCam(camTarget(), true);
requestAnimationFrame(frame);
const params = new URLSearchParams(location.search);
const invite = (params.get("room") || "").toUpperCase();
const nightInvite = (params.get("night") || "").toUpperCase();
if (Net.validNightCode(nightInvite)) joinNight(nightInvite);
else if (Net.validCode(invite)) openRoom(undefined, invite);
else if (!save.name) askName(() => goStreet());

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
