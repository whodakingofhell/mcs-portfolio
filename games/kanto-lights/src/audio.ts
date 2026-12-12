// Small generative sound: plucked strings (Karplus-Strong style via short noise bursts into a filter),
// shell clicks, and crickets at night. Starts only after the first tap, as browsers require.
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let musicTimer = 0;
let night = 0;

export function initAudio(startMuted: boolean) {
  muted = startMuted;
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.6;
  master.connect(ac.destination);
  loop();
}

export function setMuted(m: boolean) {
  muted = m;
  if (master && ac) master.gain.setTargetAtTime(m ? 0 : 0.6, ac.currentTime, 0.05);
}

export function setNight(n: number) { night = n; }

function pluck(freq: number, when: number, vol = 0.18, len = 1.4) {
  if (!ac || !master) return;
  const o = ac.createOscillator();
  const o2 = ac.createOscillator();
  const g = ac.createGain();
  const f = ac.createBiquadFilter();
  o.type = "triangle";
  o2.type = "sine";
  o.frequency.value = freq;
  o2.frequency.value = freq * 2.005;
  f.type = "lowpass";
  f.frequency.setValueAtTime(freq * 6, when);
  f.frequency.exponentialRampToValueAtTime(freq * 1.5, when + len);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + len);
  o.connect(f); o2.connect(f); f.connect(g); g.connect(master);
  o.start(when); o2.start(when);
  o.stop(when + len + 0.05); o2.stop(when + len + 0.05);
}

// A slow I - vi - IV - V7 in D, strummed like a guitar on a porch.
const CHORDS = [
  [146.83, 220, 293.66, 369.99],
  [123.47, 246.94, 293.66, 369.99],
  [196, 246.94, 293.66, 392],
  [110, 220, 277.18, 392],
];
const MELODY = [587.33, 659.25, 739.99, 880, 739.99, 659.25, 587.33, 493.88];
let bar = 0;

function loop() {
  if (!ac) return;
  const t = ac.currentTime + 0.05;
  const ch = CHORDS[bar % 4];
  ch.forEach((fq, i) => pluck(fq, t + i * 0.045, 0.06, 2.2));
  ch.forEach((fq, i) => pluck(fq, t + 1.2 + i * 0.03, 0.035, 1.6));
  if (bar % 2 === 1) pluck(MELODY[(bar * 3) % MELODY.length], t + 0.6, 0.03, 1.2);
  if (night > 0.5) crickets(t, 2.4);
  bar++;
  musicTimer = window.setTimeout(loop, 2400);
}

function crickets(t: number, span: number) {
  if (!ac || !master) return;
  for (let k = 0; k < 3; k++) {
    const at = t + Math.random() * span;
    for (let j = 0; j < 3; j++) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = 4200 + Math.random() * 300;
      const w = at + j * 0.07;
      g.gain.setValueAtTime(0.0001, w);
      g.gain.exponentialRampToValueAtTime(0.012, w + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, w + 0.045);
      o.connect(g); g.connect(master);
      o.start(w); o.stop(w + 0.06);
    }
  }
}

export function sfx(kind: "drop" | "lift" | "capture" | "turn" | "flip" | "win" | "coin" | "tap", n = 0) {
  if (!ac || !master || muted) return;
  const t = ac.currentTime;
  if (kind === "drop" || kind === "tap") {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1300 + (n % 5) * 90, t);
    o.frequency.exponentialRampToValueAtTime(700, t + 0.03);
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.06);
  } else if (kind === "lift") {
    pluck(293.66, t, 0.08, 0.4);
  } else if (kind === "capture" || kind === "coin") {
    pluck(880, t, 0.1, 0.6);
    pluck(1174.66, t + 0.08, 0.08, 0.8);
  } else if (kind === "turn" || kind === "flip") {
    pluck(kind === "turn" ? 392 : 493.88, t, 0.1, 0.5);
  } else if (kind === "win") {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => pluck(f, t + i * 0.12, 0.12, 1.6));
  }
}

export function stopAudio() {
  window.clearTimeout(musicTimer);
}
