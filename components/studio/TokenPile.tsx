"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type Token = { id: string; label: string; kind: "disc" | "pill" | "tag"; href?: string };

/** Tokens fall, bounce and stack on the floor once the section scrolls into view.
 *  Desktop: drag and toss them. Touch: tap to flick one up. Reduced motion: a still pile. */
export function TokenPile({ tokens, label }: { tokens: Token[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const [still, setStill] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); return; }
    let stop = () => {};
    let started = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      io.disconnect();
      const M = (await import("matter-js")).default;
      const W = root.clientWidth, H = root.clientHeight;
      const touch = matchMedia("(pointer: coarse)").matches;
      const engine = M.Engine.create({ gravity: { x: 0, y: 1.1 } });
      const wall = { isStatic: true, render: { visible: false } };
      M.Composite.add(engine.world, [
        M.Bodies.rectangle(W / 2, H + 40, W * 3, 80, wall),
        M.Bodies.rectangle(-40, H / 2, 80, H * 4, wall),
        M.Bodies.rectangle(W + 40, H / 2, 80, H * 4, wall),
      ]);
      const bodies = els.current.map((el, i) => {
        if (!el) return null;
        const w = el.offsetWidth, h = el.offsetHeight;
        const x = W * 0.2 + Math.random() * W * 0.6;
        const y = -h - i * (touch ? 46 : 34) - Math.random() * 60;
        const opts = { restitution: 0.35, friction: 0.5, frictionAir: 0.012, angle: (Math.random() - 0.5) * 1.2 };
        const b = el.dataset.kind === "disc"
          ? M.Bodies.circle(x, y, w / 2, opts)
          : M.Bodies.rectangle(x, y, w, h, { ...opts, chamfer: { radius: Math.min(h / 2, 18) } });
        (b as unknown as { el: HTMLElement }).el = el;
        el.style.visibility = "visible";
        return b;
      }).filter(Boolean) as Matter.Body[];
      M.Composite.add(engine.world, bodies);

      let mc: Matter.MouseConstraint | null = null;
      if (!touch) {
        const mouse = M.Mouse.create(root);
        // Let the page scroll over the pile.
        const m = mouse as unknown as { element: HTMLElement; mousewheel: EventListener };
        m.element.removeEventListener("wheel", m.mousewheel);
        m.element.removeEventListener("mousewheel", m.mousewheel);
        m.element.removeEventListener("DOMMouseScroll", m.mousewheel);
        mc = M.MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } });
        M.Composite.add(engine.world, mc);
      }

      let raf = 0, visible = true, last = performance.now();
      const vis = new IntersectionObserver(([v]) => { visible = v.isIntersecting; if (visible) { last = performance.now(); raf = requestAnimationFrame(loop); } });
      vis.observe(root);
      function loop(t: number) {
        if (!visible) return;
        M.Engine.update(engine, Math.min(t - last, 32));
        last = t;
        for (const b of bodies) {
          const el = (b as unknown as { el: HTMLElement }).el;
          el.style.transform = `translate(${b.position.x - el.offsetWidth / 2}px, ${b.position.y - el.offsetHeight / 2}px) rotate(${b.angle}rad)`;
        }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);

      // Tap (touch) or click without drag: flick the token, or follow its link.
      let down: { x: number; y: number; t: number } | null = null;
      const onDown = (ev: PointerEvent) => { down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; };
      const onUp = (ev: PointerEvent) => {
        if (!down) return;
        const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6 || performance.now() - down.t > 400;
        down = null;
        if (moved) return;
        const el = (ev.target as HTMLElement).closest<HTMLElement>("[data-token]");
        if (!el) return;
        if (el.dataset.href) { router.push(el.dataset.href); return; }
        const b = bodies.find((x) => (x as unknown as { el: HTMLElement }).el === el);
        if (b) M.Body.setVelocity(b, { x: (Math.random() - 0.5) * 8, y: -14 });
      };
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointerup", onUp);
      stop = () => {
        cancelAnimationFrame(raf); vis.disconnect();
        root.removeEventListener("pointerdown", onDown); root.removeEventListener("pointerup", onUp);
        if (mc) M.Composite.remove(engine.world, mc);
        M.Engine.clear(engine);
      };
    }, { threshold: 0.25 });
    io.observe(root);
    return () => { io.disconnect(); stop(); };
  }, [router, tokens]);

  return (
    <div ref={box} className={`pile ${still ? "pile-still" : ""}`} role="group" aria-label={label}>
      {tokens.map((t, i) => (
        <span key={t.id} ref={(el) => { els.current[i] = el; }} data-token="" data-kind={t.kind} data-href={t.href}
          className={`tok tok-${t.kind}`}>
          {t.label}
        </span>
      ))}
      {/* Keyboard and screen-reader path to the same links. */}
      <ul className="pile-links">
        {tokens.filter((t) => t.href).map((t) => <li key={t.id}><a href={t.href}>{t.label}</a></li>)}
      </ul>
    </div>
  );
}
