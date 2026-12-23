"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { proofNote, sampleDay, sampleLog, samplePrice, type Dare } from "@/content/proof";
import type { Cue } from "./machines";
import { clash, closes, codeAt, firstBroken, opens, readsAs, seal, sellTwice, span, type Slot } from "./rules";
import "./proof.css";

type Kind = Dare["kind"];
type Desk<K extends Kind> = { cue: RefObject<Cue[K]>; /** draw again: needed when motion is off */ show: () => void; say: (s: ReactNode) => void };

const Till = ({ cue, show, say }: Desk<"till">) => {
  const [locked, setLocked] = useState(true), [busy, setBusy] = useState(false);
  const once = async () => {
    const r = await sellTwice(locked);
    cue.current = { n: cue.current.n + 1, locked, sold: r.sold, rounds: [] };
    show();
    say(r.sold.length > 1 ? "Both sales went through. One customer paid for something that isn't there." : `The ${r.sold[0] ? "right" : "left"} till got it. The other was told there's none left. ${locked ? `Stock: ${r.count}.` : "Without the lock, that was luck. Try again."}`);
  };
  const many = async () => {
    setBusy(true);
    const rounds: (0 | 1 | 2)[] = [];
    cue.current = { ...cue.current, locked, rounds };
    for (let i = 0; i < 20; i++) { // ten at a time, so the ring fills while you watch
      for (const r of await Promise.all(Array.from({ length: 10 }, () => sellTwice(locked)))) rounds.push(r.sold.length > 1 ? 2 : r.sold[0]);
      show();
      await new Promise((r) => setTimeout(r, 60));
    }
    const wrong = rounds.filter((r) => r === 2).length, left = rounds.filter((r) => r === 0).length;
    say(wrong ? `200 races, and the last item was sold twice in ${wrong} of them.` : `200 races, 200 right counts. Left till ${left}, right till ${200 - left}.`);
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="btn-primary" onClick={once} disabled={busy}>Sell at both tills</button>
      <button type="button" className="btn-line" onClick={many} disabled={busy}>Race 200 times</button>
      <label className="pf-check"><input type="checkbox" role="switch" checked={locked} disabled={busy} onChange={(e) => setLocked(e.target.checked)} /> Lock the item during a sale</label>
    </>
  );
};

const Log = ({ cue, show, say }: Desk<"log">) => {
  const [lines, setLines] = useState<string[]>([...sampleLog]), [seals, setSeals] = useState<string[]>([]);
  useEffect(() => { seal(sampleLog).then(setSeals); }, []);
  const edit = (next: string[]) => {
    setLines(next);
    cue.current = { n: 0, broken: -1, edited: next.flatMap((l, i) => (l === sampleLog[i] ? [] : [i])) };
    show();
  };
  const check = async () => {
    const broken = await firstBroken(lines, seals);
    cue.current = { ...cue.current, n: cue.current.n + 1, broken };
    show();
    say(broken < 0 ? "All six lines still fit their seals. Nobody touched this log." : `Line ${broken + 1} was changed. ${broken < 5 ? `The chain breaks there, so lines ${broken + 1} to 6 can't be trusted.` : "The chain breaks there."}`);
  };
  return (
    <>
      <button type="button" className="btn-primary" onClick={check} disabled={!seals.length}>Check the log</button>
      <button type="button" className="btn-line" onClick={() => { edit([...sampleLog]); say(""); }}>Put it back</button>
      <ol className="pf-log">
        {lines.map((l, i) => (
          <li key={i}><input aria-label={`Line ${i + 1}`} value={l} maxLength={60} spellCheck={false} autoComplete="off" onChange={(e) => edit(lines.map((v, k) => (k === i ? e.target.value : v)))} /><code>{seals[i]?.slice(0, 8)}</code></li>
        ))}
      </ol>
    </>
  );
};

const time = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;
const Day = ({ cue, show, say }: Desk<"day">) => {
  const [slot, setSlot] = useState<Slot>([810, 40]), [taken, setTaken] = useState<Slot[]>([...sampleDay]);
  const pick = (s: Slot) => { setSlot(s); cue.current = { n: 0, slot: s, taken, hit: null }; show(); };
  const book = () => {
    const hit = clash(slot, taken), end = slot[0] + slot[1], full = hit === null ? [...taken, slot] : taken;
    cue.current = { n: cue.current.n + 1, slot, taken: full, hit };
    setTaken(full);
    show();
    if (hit === null) say(`Booked, ${time(slot[0])} to ${time(end)}. Press again and it clashes with itself.`);
    else if (hit === "hours") say(`Refused. It would end at ${time(end)}, after closing at ${time(closes)}.`);
    else say(`Refused. ${time(slot[0])} to ${time(end)} runs into the booking from ${time(taken[hit][0])} to ${time(taken[hit][0] + taken[hit][1])}.`);
  };
  return (
    <>
      <label className="pf-range"><span>Start at <b>{time(slot[0])}</b></span><input type="range" min={opens} max={closes - 10} step={10} value={slot[0]} aria-valuetext={time(slot[0])} onChange={(e) => pick([+e.target.value, slot[1]])} /></label>
      <fieldset className="pf-pick"><legend>Minutes</legend>{[20, 40, 60].map((m) => <label key={m}><input type="radio" name="minutes" checked={slot[1] === m} onChange={() => pick([slot[0], m])} /><span>{m}</span></label>)}</fieldset>
      <button type="button" className="btn-primary" onClick={book}>Book it</button>
    </>
  );
};

const photo = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01], program = [0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00];
const File = ({ cue, show, say }: Desk<"file">) => {
  const read = (name: string, bytes: Uint8Array) => {
    const r = readsAs(bytes);
    cue.current = { n: cue.current.n + 1, bytes: [...bytes], photo: r.photo };
    show();
    say(!bytes.length ? `${name} is empty, so it stays out.` : r.photo ? `Let in. ${name} starts like ${r.what}.` : `Kept out. ${name} starts like ${r.what}, whatever its name says.`);
  };
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => read("photo.jpg", new Uint8Array(program))}>Send a renamed program</button>
      <button type="button" className="btn-line" onClick={() => read("photo.jpg", new Uint8Array(photo))}>Send a real photo</button>
      <label className="btn-line pf-file">Try your own file<input type="file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) read(f.name.length > 28 ? `${f.name.slice(0, 25)}...` : f.name, new Uint8Array(await f.slice(0, 12).arrayBuffer())); e.target.value = ""; }} /></label>
    </>
  );
};

const Price = ({ cue, show, say }: Desk<"price">) => {
  const [asked, setAsked] = useState("1"), n = Math.round(Number(asked)) || 0;
  const send = () => {
    // What the page sends is only a wish. The total comes from the shop's own list.
    const order = { disc: "sample", price: n }, shop: Record<string, number> = { sample: samplePrice }, total = shop[order.disc];
    cue.current = { n: cue.current.n + 1, asked: n, real: total };
    show();
    say(n === total ? `₱${total} asked, ₱${total} charged. That was the right price.` : `You sent ₱${n}. The order says ₱${total}. The shop never reads your number.`);
  };
  return (
    <form className="pf-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label className="pf-num">Your price in pesos<input type="number" inputMode="numeric" min={0} max={9999} value={asked} required onChange={(e) => { setAsked(e.target.value.slice(0, 4)); cue.current = { ...cue.current, n: 0, asked: Math.round(Number(e.target.value.slice(0, 4))) || 0 }; show(); }} /></label>
      <button type="submit" className="btn-primary">Send the order</button>
    </form>
  );
};

const Code = ({ cue, show, say }: Desk<"code">) => {
  const [now, setNow] = useState({ code: "", left: span }), [typed, setTyped] = useState(""), used = useRef(new Set<string>()), shown = useRef(""), hold = useRef(false), key = useRef<Uint8Array<ArrayBuffer>>(null);
  useEffect(() => {
    key.current ??= crypto.getRandomValues(new Uint8Array(20)); // made for this visit only
    let off = false;
    const tick = async () => {
      const s = Date.now() / 1000, code = await codeAt(key.current!, s);
      if (off) return;
      setNow({ code, left: Math.ceil(span - (s % span)) });
      if (code !== shown.current && !hold.current) { shown.current = code; setTyped(code); cue.current = { n: 0, code, ok: false }; show(); }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => { off = true; clearInterval(id); };
  }, [cue, show]);
  const enter = async () => {
    const s = Date.now() / 1000, code = await codeAt(key.current!, s), left = Math.ceil(span - (s % span)), right = typed === code, seen = used.current.has(typed), ok = right && !seen;
    if (ok) used.current.add(code);
    hold.current = ok; shown.current = code; // the box keeps a used code until it was tried again, also when its time runs out
    cue.current = { n: cue.current.n + 1, code: typed, ok };
    show();
    say(ok ? "You're in. Now try the same code again." : seen ? `Refused. That code was already used${right ? `, even though it has ${left} second${left === 1 ? "" : "s"} left` : ", and its time is up"}.` : "Refused. That isn't the code.");
  };
  return (
    <form className="pf-form" onSubmit={(e) => { e.preventDefault(); enter(); }}>
      <label className="pf-num">Code<input inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} /></label>
      <button type="submit" className="btn-primary" disabled={!now.code}>Sign in</button>
      <p className="pf-left" style={{ "--k": now.left / span } as React.CSSProperties}>New code in {now.left} second{now.left === 1 ? "" : "s"}</p>
    </form>
  );
};

const desks: { [K in Kind]: (d: Desk<K>) => ReactNode } = { till: Till, log: Log, day: Day, file: File, price: Price, code: Code };
const first: Cue = {
  till: { n: 0, locked: true, sold: [], rounds: [] }, log: { n: 0, broken: -1, edited: [] }, day: { n: 0, slot: [810, 40], taken: [...sampleDay], hit: null },
  file: { n: 0, bytes: program, photo: false }, price: { n: 0, asked: 1, real: samplePrice }, code: { n: 0, code: "", ok: false },
};

/** A dare: the visitor tries to break the rule the project is built on. The rule runs for real, the machine shows what it did. */
export function Proof({ dare: { kind, title, line }, tint }: { dare: Dare; tint: readonly [number, number, number] }) {
  const canvas = useRef<HTMLCanvasElement>(null), cue = useRef(first[kind]), poke = useRef(() => {}), show = useRef(() => poke.current()).current;
  const [on, setOn] = useState(false), [live, setLive] = useState(false), [flat, setFlat] = useState(false), [said, say] = useState<ReactNode>("");
  useEffect(() => {
    setOn(true);
    const ac = new AbortController(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      Promise.all([import("./stage"), import("./machines")]).then(([{ stage }, { machines }]) => {
        if (!ac.signal.aborted) return stage({ canvas: canvas.current!, make: () => (machines[kind] as (c: unknown, t: typeof tint, s: boolean) => ReturnType<(typeof machines)["till"]>)(cue, tint, still), tint, still, signal: ac.signal, poke, onReady: () => setLive(true) });
      }).then((drawn) => { if (drawn === false) setFlat(true); }, () => setFlat(true));
    }, { rootMargin: "50% 0px" });
    near.observe(canvas.current!.parentElement!);
    return () => { ac.abort(); near.disconnect(); };
  }, [kind, tint]);
  const Controls = desks[kind] as (d: Desk<Kind>) => ReactNode;
  return (
    <section aria-labelledby="try" className="pf" data-live={live || undefined}>
      <div className="pf-head"><h2 id="try" className="display-2">{title}</h2><p>{line}</p></div>
      <noscript><i hidden /></noscript>
      <div className="pf-stage" aria-hidden="true" hidden={flat}><canvas ref={canvas} /></div>
      <p className="pf-say" role="status">{said}</p>
      <div className="pf-desk">{on ? <Controls cue={cue as RefObject<never>} show={show} say={say} /> : null}</div>
      <p className="pf-note">{proofNote}</p>
    </section>
  );
}
