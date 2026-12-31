"use client";
import { useEffect } from "react";
import { hole, pace, planets, played, scrollTo as spot } from "@/content/orrery";
import { cue } from "@/lib/cue";
import { playTour } from "./tour";
import type { Frame } from "./scene";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

const CODE = "0123456789<>[]{}/=+*:;#%&ᜀᜁᜂᜃᜄᜅᜆᜇᜈᜉᜊᜋᜌᜎᜏᜐᜑ";
/** Headlines arrive as code: every place in the line runs through signs, old Philippine script among them, until its letter is found. Then they stay put. */
function decoder(root: HTMLElement) {
  const el = Array.from(root.querySelectorAll<HTMLElement>("i")), seed = el.map((_, i) => (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1).map((x) => Math.abs(x)), was = el.map(() => "");
  const put = (i: number, sign: string, dim: string) => {
    const key = sign + dim;
    if (was[i] === key) return;
    was[i] = key;
    if (sign) el[i].dataset.sign = sign; else delete el[i].dataset.sign;
    el[i].style.opacity = dim;
  };
  return {
    /** Puts every letter in its place at once, for when the drawing stops. */
    settle() { el.forEach((_, i) => put(i, "", "1")); },
    step(held: number, now: number) {
      const n = el.length;
      el.forEach((_, i) => {
        const from = 0.05 + 0.3 * (i / n) + 0.12 * seed[i], found = from + 0.14 + 0.28 * seed[(i * 7) % n];
        const code = held < found, tick = Math.floor(now / (70 + 90 * seed[i]) + seed[i] * 99);
        put(i, code ? CODE[Math.floor(Math.abs(Math.sin(tick * 78.233 + i * 3.7) * 43758.5453)) % CODE.length] : "", held < from ? "0" : held < from + 0.08 ? "0.45" : "1");
      });
    },
  };
}

type Plate = [number, number, number, number] | null;
/** Puts each planet's name where nothing bright or written is under it. A name only moves when its place has become clearly worse. */
function labels(tags: HTMLElement[], text: HTMLElement[]) {
  type Box = [number, number, number, number];
  const span = tags.map((a) => a.querySelector<HTMLElement>("span")!), side = tags.map(() => -1);
  const leaders = tags.map((a) => a.querySelector("i")!), changed = tags.map(() => 0);
  let size: [number, number][] = [], blocks: Box[] = [], next = 0;
  const over = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const round = (b: Box, x: number, y: number, r: number) => Math.max(0, r - Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])));
  const measure = () => {
    next = 0;
    size = span.map((e) => [e.offsetWidth, e.offsetHeight]);
    blocks = text.flatMap((e) => Array.from(e.querySelectorAll<HTMLElement>("h1, p, a, button"))).map((e) => { const r = e.getBoundingClientRect(); return [r.left - 6, r.top - 4, r.right + 6, r.bottom + 4] as Box; });
  };
  return {
    measure,
    place(discs: Frame["discs"], core: Frame["core"], W: number, H: number, now: number, well: Frame["hole"], plate: Plate) {
      if (now < next) return;
      if (!size.length) measure();
      const resized = !next;
      next = now + 200;
      const taken: Box[] = [];
      discs.forEach((d, i) => {
        if (!d.seen) return;
        const [w, h] = size[i], rx = d.r * (planets[i].id === "saturn" ? 2.3 : 1) + 16, ry = d.r * (i === 0 ? 1.35 : 1) + 15;
        const spots = [[rx, -h / 2], [-rx - w, -h / 2], ...[0.5, 0.2, 0.8, 0].flatMap((f) => { const x = -w * f; return [[x, ry], [x, -ry - h]]; }), ...[0.2, 0.8].flatMap((f) => { const x = -w * f; return [[x, ry + h + 3], [x, -ry - 2 * h - 3]]; })];
        if (W < 370) {
          // Extra diagonal positions when the small planets crowd the lower edge.
          for (const x of [rx, -rx - w, rx + 25, -rx - w - 25]) {
            for (const y of [ry * 0.58, -ry * 0.58 - h, ry, -ry - h]) spots.push([x, y]);
          }
          for (const gap of [25, 41, 57]) {
            for (const x of [-w, -w / 2, 0]) spots.push([x, ry + gap], [x, -ry - h - gap]);
          }
        }
        // Score the actual visible positions, including the two side placements.
        for (const spot of spots) spot[0] = Math.min(W - 10 - w, Math.max(10, d.x + spot[0])) - d.x;
        const cost = spots.map(([x, y], k) => {
          const b: Box = [d.x + x, d.y + y, d.x + x + w, d.y + y + h];
          // Keep the same side through small changes in the orbit. A collision
          // always outweighs this preference, even immediately after a move.
          let c = k * 2 - (k === side[i] && !resized ? (now - changed[i] < 1200 ? 120 : 40) : 0);
          const radius = planets[i].id === "saturn" ? 2.3 : 1;
          const dx = Math.max(0, x, -x - w) / radius;
          const dy = Math.max(0, y, -y - h) / (radius > 1 ? 1.35 : 1);
          if (Math.hypot(dx, dy) < d.r + 3) c += 5000;
          c += (Math.max(0, 8 - b[0]) + Math.max(0, b[2] - W + 8) + Math.max(0, 62 - b[1]) + Math.max(0, b[3] - H + 8)) * 20 + (b[1] < 62 ? 1500 : 0); // the menu covers the top
          if (well) c += round(b, well.x, well.y, well.s * 4) * 1.5 + (plate && over(b, plate) ? 12000 : 0); // clear of the hole, and of its name
          c += round(b, core.x, core.y, core.r * 0.72) * 6 + round(b, core.x, core.y, core.r) * 0.9;
          discs.forEach((o, n) => { if (n !== i && o.seen && round(b, o.x, o.y, Math.max(o.r + 3, 23))) c += 1800; }); // a planet can be pressed 22px around its middle, however small it looks
          for (const q of taken) c += over(b, q) ? 5000 + over(b, q) : 0; // two names on top of each other can't be read: anything is better
          for (const q of blocks) c += over(b, q) ? 1200 + over(b, q) : 0;
          return c;
        });
        const k = cost.indexOf(Math.min(...cost)), [x, y] = spots[k];
        taken.push([d.x + x - 4, d.y + y - 2, d.x + x + w + 4, d.y + y + h + 2]);
        // Draw from the label edge toward the limb, never through the text.
        const ax = Math.max(x, Math.min(0, x + w)), ay = Math.max(y, Math.min(0, y + h));
        const length = Math.max(0, Math.hypot(ax, ay) - d.r - 6);
        const angle = Math.atan2(-ay, -ax);
        leaders[i].style.transform = `translate(${ax}px,${ay}px) rotate(${angle}rad) translateX(3px) scaleX(${length})`;
        if (side[i] !== k) {
          if (!resized && side[i] !== -1) {
            for (const el of [span[i], leaders[i]]) el.animate([{ opacity: 0 }, { opacity: 1 }], 180);
          }
          changed[i] = now;
          side[i] = k;
        }
        span[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      });
    },
  };
}

export function OrreryScene() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".orr")!, stage = root.querySelector<HTMLElement>(".orr-stage")!, canvas = document.querySelector<HTMLCanvasElement>(".orr-canvas")!;
    const $ = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
    const mq = matchMedia("(prefers-reduced-motion: reduce)"), tall = matchMedia("(max-aspect-ratio: 4/5)");
    const ac = new AbortController(), { signal } = ac;
    let scene: { hole: { near(on: boolean): void; set(r: number): void } | null; pulse(k: number): void; roam(on: boolean): void; nudge(x: number, y: number, z: number): void; stop(): void } | undefined, endTour: (() => void) | undefined, roaming = false;

    // A private link greets the company by name.
    if (location.hash.startsWith("#hello=")) void import("../opening/greeting").then(async ({ invited }) => {
      const name = await invited(location.hash), p = root.querySelector<HTMLElement>(".orr-greet")!;
      if (name && !signal.aborted) { p.textContent = `Hello, ${name}.`; p.hidden = false; root.classList.add("greets"); dispatchEvent(new CustomEvent("mcs:sound", { detail: "greet" })); }
    });
    // The case studies stay reachable without WebGL or motion.
    let flight = 0;
    // The picker survives loss of the WebGL context.
    const picker = new AbortController();
    const index = root.querySelector<HTMLDialogElement>(".orr-index")!;
    const cases = $(".orr-index a");
    $("[data-index]").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", () => {
        endTour?.();
        cancelAnimationFrame(flight);
        cases.forEach((link, i) => {
          if (button.dataset.index === String(i)) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
        index.showModal();
        index.scrollTop = 0;
      }, { signal: picker.signal });
    });
    index.addEventListener("click", (event) => {
      if ((event.target as Element).closest("a")) index.close();
    }, { signal: picker.signal });

    const plain = () => { root.classList.add("still"); canvas.classList.add("still"); };
    if (mq.matches) { plain(); return () => { picker.abort(); ac.abort(); }; }

    const hero = root.querySelector<HTMLElement>(".orr-hero")!, hint = root.querySelector<HTMLElement>(".orr-hint")!, tags = $<HTMLAnchorElement>(".orr-tags a"), stops = $(".orr-stop"), portals = $(".orr-portal"), words = $(".orr-words"), dots = $(".orr-dots button"), mark = root.querySelector<HTMLElement>(".orr-pin")!, dotBox = root.querySelector<HTMLElement>(".orr-dots")!;
    const films = portals.map((p) => p.querySelector("video")), letters = words.map((w) => decoder(w.querySelector("h2")!));
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const later = Array.from(document.querySelectorAll<HTMLElement>("[data-galaxy]"));
    const last0 = document.querySelector<HTMLElement>("#contact"), clamp01 = (x: number) => Math.min(1, Math.max(0, x));
    const names = labels(tags, [hero, hint, root.querySelector<HTMLElement>(".orr-free")!]), door = root.querySelector<HTMLElement>("[data-hole]")!, desk = root.querySelector<HTMLElement>(".orr-probe")!;
    let plate: Plate = null, close = false, far = 0, own = 0, dist = 8;
    let done = false, shown = -2, playing = -1, last = 0;
    const cues = [cue("core", 0.42), cue("earth", spot(2, 0.3)), cue("land", spot(2, 0.8)), cue("clouds", spot(3, 0.24)), cue("bell1", spot(4, 0.72)), cue("bell2", spot(4, 0.78)), cue("bell3", spot(4, 0.84))];

    const load = (i: number) => {
      const v = films[i], f = planets[i]?.film;
      if (!v || !f || saver || v.hasAttribute("src")) return;
      const size = tall.matches ? "tall" : innerWidth * devicePixelRatio <= 1700 ? "mid" : "wide";
      v.src = `${f.clip}-${size}-${f.version}.mp4#t=${f.from}`;
      v.preload = "auto";
      v.load();
    };
    const drop = (i: number) => { const v = films[i]; if (v?.hasAttribute("src")) { v.removeAttribute("src"); v.load(); } };
    const roll = (i: number, on: boolean) => {
      const v = films[i], f = planets[i]?.film;
      if (!v || !f) return;
      // the story plays once, then the room simply goes on living
      if (f.loop) v.onended = () => { if (playing !== i) return; v.currentTime = f.loop!; v.play().catch(() => {}); };
      if (on && playing !== i) { playing = i; v.currentTime = f.from; v.playbackRate = f.rate; v.play().catch(() => {}); }
      if (!on && playing === i) { playing = -1; v.pause(); }
    };

    const where = () => {
      const r = root.getBoundingClientRect(), unit = innerHeight || 1, at = Math.max(0, -r.top / unit);
      const gone = r.bottom <= 0;
      if (!gone) return { at, rest: false, hidden: done && covered(at) };
      // it dims as a section leaves, so its edge never cuts through the sphere
      let part = 0;
      for (const e of later) { const b = e.getBoundingClientRect(); part = Math.max(part, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0)); }
      const seen = part / unit, foot = last0 ? last0.getBoundingClientRect().bottom / unit : 9;
      return { at, rest: true, hidden: seen <= 0.02, dim: 0.78 * soft(0.45, 0.95, seen), leave: clamp01((1.38 - foot) / 0.6) };
    };
    // While a film fills the screen nothing behind it is drawn, except for this check that it still does.
    const covered = (at: number) => { const g = (at - pace.hero) / pace.stop, p = played(g - Math.floor(g)); return Math.floor(g) === shown && p > 0.74 && p < 0.86; };

    const paint = ({ free, stop, p, discs, core, pin, hole: well }: Frame) => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000 || 0.016), at = Math.max(0, -root.getBoundingClientRect().top / innerHeight), W = stage.clientWidth, H = stage.clientHeight;
      last = now;
      done = false;
      cues.forEach((c) => c(at));
      const h = stop < 0 ? (1 - soft(0.18, 0.6, at)) * (1 - soft(0, 0.5, free)) : 0;
      hero.style.opacity = h.toFixed(3);
      hero.style.visibility = h < 0.02 ? "hidden" : "";
      hint.style.opacity = h.toFixed(3);
      const away = h < 0.02 && !hint.contains(document.activeElement); // never take the focus away from someone
      if (hint.inert !== away) hint.inert = away;
      hero.style.transform = `translateY(${((1 - h) * -40).toFixed(1)}px)`;
      const t = (stop < 0 ? 1 - soft(0.1, 0.45, at) : 0) * (1 - (well?.near ?? 0));
      // the name of the black hole, above its disc on the right
      const g = well && well.on > 0 ? t * soft(-0.05, 0.05, (well.x - 60) / W) : 0;
      door.style.visibility = g > 0.02 ? "visible" : "hidden";
      if (well && g > 0.02) {
        const w = door.offsetWidth, h = door.offsetHeight, slim = tall.matches, x = Math.max(8, Math.min(W - w - 24, well.x + (slim ? -well.s * 4.6 - w : well.s * 5.6))), y = Math.max(slim && x + w + 8 > hint.offsetLeft && hint.offsetTop < H / 2 ? hint.offsetTop + hint.offsetHeight + 6 : 72, Math.min(H - h - 8, well.y - well.s * (slim ? 7 : 0.9) - (slim ? 0 : h + 8)));
        plate = [x - 4, y, x + w + 4, y + h];
        door.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; door.style.opacity = g.toFixed(3);
      }
      if (close) tick(dt);
      tags.forEach((a, i) => {
        const d = discs[i], on = t > 0.02 && d.seen;
        a.style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        const r = Math.max(22, d.r * 1.15);
        a.style.transform = `translate(${(d.x - r).toFixed(1)}px,${(d.y - r).toFixed(1)}px)`;
        a.style.width = a.style.height = `${(r * 2).toFixed(1)}px`;
        a.style.opacity = t.toFixed(3);
      });
      if (t > 0.02) names.place(discs, core, W, H, now, well, plate);
      if (stop !== shown) {
        shown = stop;
        stops.forEach((e, i) => { e.classList.toggle("on", i === stop); if (i !== stop) { e.classList.remove("full", "open"); words[i].style.visibility = portals[i].style.visibility = "hidden"; } if (Math.abs(i - stop) > 1) drop(i); });
        dots.forEach((e, i) => e.classList.toggle("on", i === stop));
        if (stop >= 0 && stop < planets.length) load(stop);
        if (playing !== -1 && playing !== stop) roll(playing, false);
      }
      mark.style.visibility = pin.on > 0.01 ? "visible" : "hidden";
      if (pin.on > 0.01) {
        const l = Math.hypot(pin.tx - pin.x, pin.ty - pin.y), a = Math.atan2(pin.ty - pin.y, pin.tx - pin.x);
        mark.style.opacity = pin.on.toFixed(3);
        mark.style.transform = `translate(${pin.x.toFixed(1)}px,${pin.y.toFixed(1)}px)`;
        mark.style.setProperty("--l", `${(l * pin.on).toFixed(1)}px`);
        mark.style.setProperty("--a", `${a.toFixed(4)}rad`);
        mark.style.setProperty("--x", `${(pin.tx - pin.x).toFixed(1)}px`);
        mark.style.setProperty("--y", `${(pin.ty - pin.y).toFixed(1)}px`);
      }
      dotBox.classList.toggle("on", stop >= 0 && stop < planets.length && (p < 0.6 || p > 0.94)); // out of the way of a film
      if (stop < 0 || stop >= planets.length) return;
      if (p > 0.6) load(stop + 1);
      const d = discs[stop], open = soft(0.5, 0.72, p) * (1 - soft(0.88, 0.99, p)), gate = portals[stop].style;
      const full = Math.hypot(Math.max(d.x, W - d.x), Math.max(d.y, H - d.y)), near = d.r * 0.985;
      const lit = soft(0.47, 0.55, p) * (1 - soft(0.955, 0.995, p));
      gate.visibility = lit > 0 ? "visible" : "hidden";
      gate.opacity = (open > 0.995 ? lit : Math.min(lit, 0.998)).toFixed(3); // Chrome takes a solid film for a full cover and leaves white outside the round edge
      const r = near + (full - near) * open * open * (1.6 - 0.6 * open);
      gate.clipPath = open > 0.995 ? "none" : `circle(${r.toFixed(1)}px at ${d.x.toFixed(1)}px ${d.y.toFixed(1)}px)`;
      gate.transform = "";
      stops[stop].classList.toggle("full", open > 0.995);
      stops[stop].classList.toggle("open", open > 0.6);
      roll(stop, p > 0.47 && p < 0.995);
      const s = soft(0.6, 0.73, p);
      portals[stop].style.setProperty("--s", s.toFixed(3));
      const w = soft(0.12, 0.27, p) * (1 - soft(0.86, 0.95, p));
      words[stop].style.setProperty("--w", w.toFixed(3));
      words[stop].style.visibility = w < 0.01 ? "hidden" : "visible";
      // The headline arrives as code, then stays readable under the pointer.
      if (open > 0.995 && w > 0.99) { letters[stop].settle(); done = s === 1; } else letters[stop].step(w, now);
    };

    // The close view of the black hole: two clocks, a probe on a line, and one sentence about where it hangs.
    const slide = desk.querySelector("input")!, say = (s: string) => desk.querySelector<HTMLElement>(s)!, fact = say("[data-fact]"), one = say("[data-far]"), two = say("[data-own]"), where0 = say("[data-at]");
    const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`, speed = () => Math.sqrt(1 - 1 / dist);
    let idea = -1, note = "";
    const tell = (s: string) => { if (s !== note) fact.textContent = note = s; };
    /** The slider is finer near the horizon. */
    const probe = (r: number, moved = false) => {
      dist = r; scene?.hole?.set(r); idea = -1;
      if (moved) slide.value = String(Math.round(1000 * ((r - 1.001) / 8) ** (1 / 2.4)));
      where0.textContent = `${r.toFixed(r < 1.1 ? 3 : 2)} ${hole.unit}`;
      slide.setAttribute("aria-valuetext", `${r.toFixed(2)} ${hole.unit}. The probe's clock runs at ${(speed() * 100).toFixed(0)} percent.`);
      say("[data-idea]").textContent = hole.more;
      two.style.color = `rgb(255 ${Math.round(70 + 185 * speed() ** 1.6)} ${Math.round(40 + 215 * speed() ** 3)})`;
      tell(hole.facts.find((f) => r >= f.from)!.line);
    };
    const tick = (dt: number) => { far += dt; own += dt * speed(); one.textContent = clock(far); two.textContent = clock(own); };
    const visit = (on: boolean) => {
      if (on === close || (on && !scene?.hole)) return;
      if (on && roaming) roam(false);
      close = on;
      root.classList.toggle("near", on);
      document.documentElement.classList.toggle("held", on);
      if (on) { far = own = 0; probe(8, true); scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: "instant" }); slide.focus({ preventScroll: true }); }
      else { door.style.visibility = "visible"; door.focus({ preventScroll: true }); }
      scene?.hole?.near(on);
    };
    slide.addEventListener("input", () => probe(1.001 + 8 * (Number(slide.value) / 1000) ** 2.4), { signal });
    say("[data-idea]").addEventListener("click", (e) => { idea = (idea + 1) % hole.ideas.length; const q = hole.ideas[idea]; tell(`${q.sure ? hole.sure : hole.unsure} ${q.line}`); (e.currentTarget as HTMLElement).textContent = hole.next; }, { signal });
    door.addEventListener("click", () => visit(true), { signal });
    desk.querySelector("[data-away]")!.addEventListener("click", () => visit(false), { signal });
    stage.addEventListener("wheel", (e) => { if (close && Math.abs(e.deltaY) > 4) visit(false); }, { signal, passive: true });

    // Free view. The page holds still, the galaxy doesn't.
    const roam = (on: boolean) => {
      if (on === roaming) return;
      roaming = on;
      root.classList.toggle("free", on);
      document.documentElement.classList.toggle("held", on);
      scene?.roam(on);
      if (on) { scrollTo({ top: root.getBoundingClientRect().top + scrollY, behavior: "instant" }); root.querySelector<HTMLElement>("[data-done]")!.focus({ preventScroll: true }); }
      else { hint.inert = false; root.querySelector<HTMLElement>("[data-look]")!.focus({ preventScroll: true }); }
    };
    root.querySelector("[data-look]")!.addEventListener("click", () => roam(true), { signal });
    root.querySelector("[data-done]")!.addEventListener("click", () => roam(false), { signal });
    addEventListener("keydown", (e) => {
      if (close && e.key === "Escape") return visit(false);
      if (!roaming) return;
      const k = ({ ArrowLeft: [-0.8, 0, 1], ArrowRight: [0.8, 0, 1], ArrowUp: [0, 0.6, 1], ArrowDown: [0, -0.6, 1], "+": [0, 0, 0.88], "=": [0, 0, 0.88], "-": [0, 0, 1.14] } as Record<string, [number, number, number]>)[e.key];
      if (e.key === "Escape") roam(false);
      else if (k) { e.preventDefault(); scene?.nudge(...k); }
    }, { signal });

    // The galaxy behind the letter listens: a ripple for every few letters, a big one when it is sent.
    const letter = document.querySelector<HTMLElement>("#contact");
    let fade = 0;
    const shine = (k: number, ms: number) => {
      scene?.pulse(k);
      if (!letter) return;
      letter.dataset.lit = "";
      clearTimeout(fade);
      fade = window.setTimeout(() => { delete letter.dataset.lit; }, ms);
    };
    letter?.addEventListener("input", () => shine(0.9, 420), { signal });
    addEventListener("mcs:sound", (e) => { if ((e as CustomEvent).detail === "success") shine(1, 1400); }, { signal });

    const bar = document.querySelector<HTMLButtonElement>(".orr-tour")!;
    root.querySelector("[data-tour]")!.addEventListener("click", () => {
      endTour?.();
      bar.hidden = false;
      endTour = playTour(() => { bar.hidden = true; endTour = undefined; }, (k) => bar.style.setProperty("--k", k.toFixed(4)));
    }, { signal });
    bar.addEventListener("click", () => endTour?.(), { signal });

    const land = () => { cancelAnimationFrame(flight); flight = 0; };
    const go = (i: number) => {
      const top = root.getBoundingClientRect().top + scrollY, to = top + spot(i, 0.78) * innerHeight, from = scrollY, t0 = performance.now(), ms = 1500 + 260 * Math.min(6, Math.abs(to - from) / innerHeight / pace.stop);
      land();
      load(i);
      let expected = from;
      const step = (now: number) => {
        // Respect a scrollbar jump or browser navigation during the flight.
        if (Math.abs(scrollY - expected) > 2) { land(); return; }
        const k = clamp((now - t0) / ms), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        scrollTo({ top: from + (to - from) * e, behavior: "instant" });
        expected = scrollY;
        flight = k < 1 ? requestAnimationFrame(step) : 0;
      };
      flight = requestAnimationFrame(step);
    };
    root.addEventListener("click", (e) => {
      const a = (e.target as Element).closest<HTMLElement>("[data-go]");
      if (!a) return;
      e.preventDefault();
      roam(false); visit(false);
      go(Number(a.dataset.go));
    }, { signal });
    for (const n of ["wheel", "touchstart", "keydown"] as const) addEventListener(n, land, { signal, passive: true });
    addEventListener("resize", () => { names.measure(); }, { signal });
    void document.fonts?.ready.then(() => names.measure());
    films.forEach((v) => v?.addEventListener("playing", () => v.classList.add("on"), { signal }));

    void import("./scene").then(({ mountOrrery }) => {
      if (signal.aborted) return;
      const un = mountOrrery(canvas, stage, where, paint, () => canvas.classList.add("on"), (r) => probe(r, true));
      if (un) { scene = un; root.classList.add("live"); } else plain();
      // A phone short of memory can take the drawing away at any moment. The page then becomes the plain list, at the same project.
      canvas.addEventListener("webglcontextlost", () => {
        const at = shown;
        endTour?.(); land(); roam(false); visit(false);
        ac.abort(); scene?.stop(); scene = undefined;
        root.classList.remove("live"); plain();
        hint.inert = false;
        letters.forEach((line) => line.settle());
        [hero, hint, ...portals, ...words].forEach((e) => e.removeAttribute("style"));
        (stops[at] ?? root).scrollIntoView({ behavior: "instant" });
      }, { signal, once: true });
    }).catch(plain);
    return () => { picker.abort(); ac.abort(); land(); endTour?.(); roam(false); visit(false); scene?.stop(); films.forEach((_, i) => drop(i)); };
  }, []);
  return null;
}
