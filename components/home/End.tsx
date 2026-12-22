"use client";
import { useEffect, useRef, useState } from "react";
import { end } from "@/content/home";
import "./end.css";

/**
 * After the contact form: four tasks fall into a black hole, each with the project that does it now, and then it is the visitor's turn.
 * Without the scene it is a plain list with the same question, and the field leads straight to the form.
 */
export function End() {
  const ref = useRef<HTMLElement>(null), drop = useRef<((words: string) => Promise<void>) | null>(null), hire = useRef<HTMLAnchorElement>(null), field = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"ask" | "falling" | "gone">("ask");
  useEffect(() => {
    const section = ref.current;
    if (!section || matchMedia("(prefers-reduced-motion: reduce)").matches || !window.WebGL2RenderingContext || !window.DecompressionStream) return;
    const ac = new AbortController(), q = (s: string) => section.querySelector<HTMLElement>(s)!;
    let off: (() => void) | null = null;
    const plain = () => { if (!ac.signal.aborted) { section.removeAttribute("data-live"); drop.current = null; } };
    section.dataset.live = "";
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./endScene")
        .then(({ mountEnd }) => mountEnd({ section, canvas: q("canvas") as unknown as HTMLCanvasElement, panel: q(".end-panel"), notes: [...section.querySelectorAll<HTMLElement>(".end-tasks li")], tasks: end.tasks.map((t) => [...t.lines]), ask: [...end.ask], gone: [...end.gone], lost: plain }, ac.signal))
        .then((scene) => { if (ac.signal.aborted) scene?.stop(); else if (scene) { off = scene.stop; drop.current = scene.drop; } else plain(); })
        .catch(plain);
    }, { rootMargin: "200% 0px" });
    io.observe(section);
    return () => { ac.abort(); io.disconnect(); off?.(); drop.current = null; section.removeAttribute("data-live"); };
  }, []);

  // Focus follows the words: to the way on once they are gone, and back to the field for another.
  const was = useRef(step);
  useEffect(() => {
    if (was.current === step) return;
    was.current = step;
    if (step === "gone") hire.current?.focus({ preventScroll: true });
    if (step === "ask") field.current?.focus({ preventScroll: true });
  }, [step]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const words = field.current!.value.trim();
    if (!words) { field.current!.focus(); return; }
    dispatchEvent(new CustomEvent("mcs:task", { detail: words })); // fills the contact form
    if (!drop.current) { document.getElementById("contact")?.scrollIntoView(); return; }
    setStep("falling");
    await drop.current(words);
    setStep("gone");
  }

  return (
    <section ref={ref} id="end" className="end on-dark" aria-labelledby="end-title">
      <div className="end-stage">
        <canvas aria-hidden="true" />
        <ul className="end-tasks">
          {end.tasks.map((t) => (
            <li key={t.slug}>
              <strong>{t.lines.join(" ")}</strong>
              <p><a href={`/work/${t.slug}`} className="text-link">{t.name}</a> {t.now}</p>
            </li>
          ))}
        </ul>
        <div className="end-panel" data-step={step}>
          <h2 id="end-title" className="display">{end.title}</h2>
          <form onSubmit={submit} inert={step !== "ask"}>
            <label htmlFor="end-task">{end.label}</label>
            <div>
              <input ref={field} id="end-task" name="task" maxLength={60} placeholder={end.hint} autoComplete="off" enterKeyHint="go" />
              <button type="submit" className="btn-primary">{end.drop}</button>
            </div>
          </form>
          <div className="end-next" inert={step !== "gone"}>
            <p role="status">{step === "gone" ? end.real : ""}</p>
            <div>
              <a ref={hire} href="#contact" className="btn-primary">{end.hire}</a>
              <button type="button" className="btn-line" onClick={() => { drop.current?.(""); setStep("ask"); field.current!.value = ""; }}>{end.more}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
