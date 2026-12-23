import map from "./sound-map.json";

/**
 * All sound on the site. Off until the visitor turns it on, and nothing is downloaded before that.
 *
 * Buttons and links need no code: SoundLayer listens for their clicks. data-sound="open" | "close" | "none" changes one.
 * Scenes fire: window.dispatchEvent(new CustomEvent("mcs:sound", { detail: "core" }))
 * The files are made by scripts/build-sounds.py.
 */
type Group = keyof typeof map;

const KEY = "mcs-sound";
const LEVEL = 0.7;
/** Loudness of the background hum next to everything else. */
const HUM = 0.32;
/** Extra audio either side of the hum, so its loop points never touch silence. See pack() in the script. */
const PAD = 0.25;
/** Each press moves along the Sun's own scale, the same notes the scenes use. See scripts/build-sounds.py. */
const STEPS = [11.95, 17.95, 13.45, 19.95, 14.95, 19.95, 17.95, 13.45].map((n) => n / 11.95);
/** A scene sound that is not ready this long after its moment is skipped, because late is worse than silent. */
const LATE_MS = 2500;

const spots: Record<string, { group: Group; at: number; len: number }> = {};
for (const group of Object.keys(map) as Group[])
  for (const [name, [at, len]] of Object.entries(map[group].at)) spots[name] = { group, at, len };

let choice: "on" | "off" | null | undefined;
let ctx: AudioContext | null = null, out: GainNode | null = null;
let hum: { src: AudioBufferSourceNode; gain: GainNode; air: BiquadFilterNode } | null = null;
let greetedAt = -1e9;
let inScene = false, step = 0, introDue = false, humStop = 0, calm = 0;
const files: Partial<Record<Group, Promise<AudioBuffer | null>>> = {};
const lastPlayed: Record<string, number> = {};
const listeners = new Set<() => void>();

/** "on", "off", or null when this visitor has not chosen yet. */
export function soundChoice() {
  if (choice === undefined) {
    try {
      const v = localStorage.getItem(KEY);
      choice = v === "on" || v === "off" ? v : null;
    } catch {
      choice = null;
    }
  }
  return choice;
}
export function onSoundChange(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
const isOn = () => soundChoice() === "on";
const atTop = () => !!document.querySelector(".op-dive") && scrollY < innerHeight * 0.5;

/** Browsers only allow audio to start from a tap or key press, so this must run inside one. */
function wake() {
  if (!ctx) {
    if (typeof AudioContext === "undefined") return null;
    ctx = new AudioContext({ latencyHint: "interactive" });
    out = ctx.createGain();
    out.gain.value = 0;
    // Catches the peaks when several sounds land together.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -8;
    limit.ratio.value = 12;
    limit.attack.value = 0.002;
    out.connect(limit).connect(ctx.destination);
  }
  if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
}

function load(group: Group) {
  const c = ctx;
  if (!c) return Promise.resolve(null);
  return (files[group] ??= fetch(map[group].src)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => c.decodeAudioData(b))
    .catch((e) => {
      console.warn("Sound did not load", e);
      delete files[group]; // so the next sound can try again
      return null;
    }));
}

const glide = (p: AudioParam, to: number, secs: number) => {
  p.cancelScheduledValues(ctx!.currentTime);
  p.setTargetAtTime(to, ctx!.currentTime, secs / 3);
};

/** from: seconds into the sound to start at. */
export async function play(name: string, from = 0) {
  const spot = Object.hasOwn(spots, name) && name !== "bed" ? spots[name] : null;
  if (name === "greet" && !from) greetedAt = performance.now();
  if (!spot || !isOn() || !ctx || document.hidden) return;
  const asked = performance.now();
  // Scrolling back and forth over one point, or a double click, must not stack copies.
  if (asked - (lastPlayed[name] ?? -1e9) < (spot.group === "ui" ? 45 : 1500)) return;
  lastPlayed[name] = asked;
  const [buffer] = await Promise.all([load(spot.group), ctx.state === "running" ? null : ctx.resume().catch(() => {})]);
  if (!buffer || !isOn() || ctx.state !== "running" || performance.now() - asked > LATE_MS) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  if (name === "tap") src.playbackRate.value = STEPS[step++ % STEPS.length];
  src.connect(out!);
  if (from) {
    // Joining partway: catch up with what is on screen, and fade in so the cut can't click.
    from += (performance.now() - asked) / 1000;
    if (from > spot.len - 1) return;
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(0, ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.4);
    src.disconnect();
    src.connect(fade).connect(out!);
  }
  src.start(0, spot.at + from, spot.len - from);
}

/* ---------- Background hum ---------- */
async function tune() {
  const want = isOn() && inScene;
  if (!want) {
    if (hum && !humStop) {
      glide(hum.gain.gain, 0, 1.2);
      humStop = window.setTimeout(() => {
        hum?.src.stop();
        hum = null;
        humStop = 0;
      }, 2500);
    }
    return;
  }
  if (!ctx) return;
  if (!hum) {
    const buffer = await load("scene");
    if (!buffer || hum || !isOn() || !inScene) return;
    const { at, len } = spots.bed;
    const src = ctx.createBufferSource(), air = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = at + PAD;
    src.loopEnd = at + len - PAD;
    air.type = "lowpass";
    air.frequency.value = 650;
    gain.gain.value = 0;
    src.connect(air).connect(gain).connect(out!);
    src.start(0, at + PAD);
    hum = { src, gain, air };
  }
  clearTimeout(humStop);
  humStop = 0;
  glide(hum.gain.gain, HUM, 3);
}

/** The hum plays only while the galaxy, Earth or night scene is on screen. */
export function setScene(v: boolean) {
  inScene = v;
  void tune();
}

/** Faster scrolling opens the hum up, like moving through air. v is pixels per millisecond. */
export function moving(v: number) {
  if (!hum) return;
  glide(hum.air.frequency, 650 + 3600 * Math.min(1, v / 4), 0.25);
  clearTimeout(calm);
  calm = window.setTimeout(() => hum && glide(hum.air.frequency, 650, 1.4), 140);
}

/* ---------- On and off ---------- */
/** Starts audio for a visitor whose choice is "on". Call it from a tap or key press. */
export function begin() {
  if (!isOn() || !wake()) return;
  glide(out!.gain, LEVEL, 0.05);
  void load("ui");
  void tune();
  if (introDue && atTop()) {
    // The star greeting starts on its own time, so sound that comes on during it joins in instead of playing the intro.
    const into = (performance.now() - greetedAt) / 1000;
    if (into < spots.greet.len - 2) void play("greet", Math.max(into, 0.01));
    else void play("intro");
  }
  introDue = false;
}

export function setSound(on: boolean) {
  choice = on ? "on" : "off";
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  if (on) {
    introDue = atTop();
    const greet = !introDue;
    begin();
    if (greet) void play("on");
  } else if (ctx) {
    glide(out!.gain, 0, 0.12);
    void tune();
  }
  listeners.forEach((fn) => fn());
}

/** Someone who chose sound on an earlier visit hears the intro at their first tap or key press. */
export function expectIntro() {
  introDue = isOn();
}

export function pageShown() {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else if (isOn()) ctx.resume().catch(() => {});
}
