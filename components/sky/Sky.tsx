"use client";

import { useEffect, useRef } from "react";
import type { SkyKind } from "./shaders";
import "./sky.css";

/** Where the clock starts. The still picture was taken at this moment, so the scene takes over without a jump. */
const start = 40;

/** The living sky behind the top of an inner page. A still picture until the scene is ready, and always with reduced motion or without WebGL. */
export function Sky({ kind, whole = false }: { kind: SkyKind; /** Stays behind the whole page and turns as it scrolls. */ whole?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const box = canvas.parentElement!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ac = new AbortController(), { signal } = ac;
    const most = matchMedia("(pointer: coarse)").matches ? 0.7e6 : 1.7e6; // pixels drawn each frame
    let raf = 0, gl: WebGL2RenderingContext | null = null, clean = () => {};

    (async () => {
      const { skies, vertex, place } = await import("./shaders");
      if (signal.aborted) return;
      gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
      if (!gl) return;
      const g = gl, prog = g.createProgram()!;
      for (const [type, src] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, skies[kind]]] as const) {
        const s = g.createShader(type)!;
        g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s);
      }
      g.linkProgram(prog);
      // Wait for the driver without holding up the page.
      const ext = g.getExtension("KHR_parallel_shader_compile");
      while (ext && !g.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR)) { await new Promise((r) => setTimeout(r, 30)); if (signal.aborted) return; }
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn("Sky:", g.getProgramInfoLog(prog)); return; }
      g.useProgram(prog);
      const u = (n: string) => g.getUniformLocation(prog, n), uSize = u("uSize"), uAt = u("uAt"), uLook = u("uLook"), uT = u("uT"), uGo = u("uGo");

      let scale = 1, on = true, t = start, last = 0, slow = 0, count = 0, go = 0;
      let rest = whole && matchMedia("(pointer: coarse)").matches ? 30 : 0; // behind a page that scrolls, a phone draws every second frame
      const look = [0, 0], to = [0, 0];
      const fit = () => {
        const w = box.clientWidth, h = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.75), k = Math.min(1, Math.sqrt(most / (w * h * dpr * dpr))) * dpr * scale;
        canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k));
        g.viewport(0, 0, canvas.width, canvas.height);
        g.uniform2f(uSize, canvas.width, canvas.height);
        g.uniform3f(uAt, ...place[kind][w / h < 0.9 ? 1 : 0](w / h));
      };
      const draw = (now: number) => {
        raf = 0;
        if (!on || signal.aborted) return;
        const gap = now - last;
        // A device that cannot keep up gets fewer pixels, then fewer frames. It never gets a stutter.
        if (gap >= rest) {
          if (last && gap < 400) {
            slow += gap; count++;
            if (count === 24) { const avg = slow / count; if (avg > rest + 24) { if (scale > 0.5) { scale *= 0.78; fit(); } else rest = 60; } slow = count = 0; }
          }
          last = now;
          t += Math.min(gap, 100) / 1000;
          for (const i of [0, 1]) look[i] += (to[i] - look[i]) * 0.045;
          g.uniform2f(uLook, look[0], look[1]);
          g.uniform1f(uT, t);
          if (whole) { const want = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); go = count < 2 && !canvas.classList.contains("on") ? want : go + (want - go) * 0.12; g.uniform1f(uGo, go); }
          g.drawArrays(g.TRIANGLES, 0, 3);
          canvas.classList.add("on");
        }
        raf = requestAnimationFrame(draw);
      };
      const wake = () => { if (on && !raf && !document.hidden) { last = performance.now(); slow = count = 0; raf = requestAnimationFrame(draw); } };
      fit();
      const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; wake(); });
      io.observe(box);
      const ro = new ResizeObserver(fit);
      ro.observe(box);
      document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); }, { signal });
      addEventListener("pointermove", (e) => { to[0] = (e.clientX / innerWidth) * 2 - 1; to[1] = 1 - (e.clientY / innerHeight) * 2; }, { signal, passive: true });
      canvas.addEventListener("webglcontextlost", () => { on = false; canvas.classList.remove("on"); }, { signal });
      clean = () => { io.disconnect(); ro.disconnect(); };
      wake();
    })();

    return () => { ac.abort(); cancelAnimationFrame(raf); clean(); };
  }, [kind, whole]);

  return (
    <div className={whole ? "sky sky-whole" : "sky"} aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 9/10)" srcSet={`/sky/${kind}-tall-v1.webp`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/sky/${kind}-wide-v1.webp`} alt="" decoding="async" fetchPriority="high" />
      </picture>
      <canvas ref={ref} />
    </div>
  );
}
