import type { RefObject } from "react";
import { base, boxVert, planetFrag } from "@/components/orrery/shaders";
import type { Planet } from "@/content/orrery";

/** Drawn over the planet: stars, the orbit, one lamp for each step and the light that flies between them. Same camera as the planet. */
const pathFrag = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform vec3 uCam, uR, uU, uF, uLens, uTint; uniform mat3 uBody; uniform float uTime, uOrb, uAng, uHit; uniform int uCount, uOn;
${base}
void main(){
  vec3 d = normalize(uF + p.x * uLens.x * uR + p.y * uLens.y * uU), rd = d * uBody, ro = uCam * uBody; vec3 c = vec3(0.);
  float b = dot(ro, rd), D = b * b - dot(ro, ro) + 1.; bool hit = D > 0.; float ts = hit ? -b - sqrt(D) : 1e9;
  if (!hit) { vec2 q = gl_FragCoord.xy / 34., i = floor(q); float r = h1(vec3(i, 3.)); if (r > .86) { vec2 f = fract(q) - .5 - (vec2(h1(vec3(i, 5.)), h1(vec3(i, 7.))) - .5) * .7; c += exp(-dot(f, f) * 420.) * pow(h1(vec3(i, 9.)), 4.) * (.7 + .3 * sin(uTime * (.4 + 1.6 * r) + r * 90.)); } }
  float t = -ro.y / rd.y; vec3 x = ro + rd * t; float r = length(x.xz), a = atan(x.z, x.x), w = fwidth(r);
  if (t > 0. && t < ts && w < 1.) {
    float line = 1. - smoothstep(.4, 1.6, abs(r - uOrb) / w), depth = .5 + .5 * clamp((length(uCam) - t) / uOrb, -.7, 1.), back = mod(a - uAng, 6.2831853);
    c += line * depth * (.22 + 1.5 * exp(-back * 1.5)) * mix(vec3(1.), uTint, .55);
    c += exp(-pow((r - uOrb) / .035, 2.)) * exp(-back * 3.2) * uTint * .55 * depth;
  }
  for (int i = 0; i < uCount; i++) {
    float n = ${"NODE"}; vec3 q = vec3(cos(n), 0., sin(n)) * uOrb - ro; if (length(q) > ts && dot(q, rd) > 0.) continue;
    float l = length(cross(rd, q)), on = i == uOn ? 1. : 0.;
    c += (1. - smoothstep(.022, .034, l)) * mix(.55, 1.6, on);
    if (i == uOn) { float g = .06 + .34 * uHit; c += exp(-pow((l - g) / .012, 2.)) * (1. - uHit) * uTint * 1.4; }
  }
  vec3 q = vec3(cos(uAng), 0., sin(uAng)) * uOrb - ro;
  if (length(q) < ts || !hit) { float l = length(cross(rd, q)); c += exp(-l * l * 1700.) * 2.6 + exp(-l * 13.) * uTint * .5; }
  o = vec4(1. - exp(-c * 1.3), 0.);
}`.replace("NODE", "2.5 - float(i) * 6.2831853 / float(uCount)");

const maps = new Map<string, Promise<ImageBitmap>>();
const map = (url: string) => maps.get(url) ?? maps.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.blob(); }).then((b) => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))).get(url)!;

type Args = {
  canvas: HTMLCanvasElement; tag: HTMLElement; count: number; goal: RefObject<number>; signal: AbortSignal; onReady: () => void;
  planet: Pick<Planet, "id" | "tilt" | "turn" | "spin" | "tint" | "haze" | "rock" | "sun">;
};

/** The planet of a project page, turning, with the project's steps on an orbit around it. */
export async function orbit({ canvas, tag, count, goal, signal, onReady, planet }: Args) {
  const box = canvas.parentElement!, coarse = matchMedia("(pointer: coarse)").matches;
  const size = coarse || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData ? "1k" : "2k", { id } = planet;
  const pics = await Promise.all([`${id}-${size}`, ...(id === "earth" ? [`earth-air-${size}`] : []), ...(id === "saturn" ? ["rings"] : [])].map((n) => map(`/orrery/${n}-v1.webp`)));
  if (signal.aborted) return;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const build = (frag: string) => {
    const pr = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, boxVert], [gl.FRAGMENT_SHADER, frag]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, "a");
    gl.linkProgram(pr);
    return pr;
  };
  const progs = [build(planetFrag), build(pathFrag)], ext = gl.getExtension("KHR_parallel_shader_compile");
  for (const pr of progs) {
    while (ext && !gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)) { await new Promise((r) => setTimeout(r, 30)); if (signal.aborted) return; }
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn("Orbit:", gl.getProgramInfoLog(pr)); return; }
  }
  const [ball, path] = progs, cache = new Map<string, WebGLUniformLocation | null>();
  const at = (pr: WebGLProgram, n: string) => { const k = (pr === ball ? "b" : "p") + n; if (!cache.has(k)) cache.set(k, gl.getUniformLocation(pr, n)); return cache.get(k)!; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  pics.forEach((pic, i) => {
    gl.activeTexture(gl.TEXTURE0 + (i && id === "saturn" ? 2 : i));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (id === "saturn" && i) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  });

  const far = 9, orb = id === "saturn" ? 2.85 : 1.85, step = (Math.PI * 2) / count, tl = (planet.tilt * Math.PI) / 180, cs = Math.cos(tl), sn = Math.sin(tl);
  const body = [cs, sn, 0, -sn, cs, 0, 0, 0, 1], look = [0, 0], to = [0, 0];
  let tan = 0.2, asp = 1, scale = 1, raf = 0, on = false, last = 0, slow = 0, n = 0, time = 0, spin = planet.turn, lap = goal.current, from = goal.current, target = goal.current, t0 = 0, ready = false;
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt((coarse ? 0.6e6 : 1.5e6) / (w * h * dpr * dpr))) * dpr * scale;
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    asp = w / h; tan = Math.max(1.5, (orb * 1.16) / asp) / far;
  };
  const draw = (now: number) => {
    raf = 0;
    if (!on || signal.aborted || gl.isContextLost()) return;
    const gap = now - last;
    last = now;
    // Fewer pixels for a device that cannot keep up, never a stutter.
    if (gap < 400) { slow += gap; if (++n === 24) { if (slow / n > 26 && scale > 0.5) { scale *= 0.78; fit(); } slow = n = 0; } }
    const dt = Math.min(gap, 100) / 1000;
    time += dt;
    spin -= (id === "earth" ? 0.05 : Math.max(0.05, planet.spin)) * dt;
    for (const i of [0, 1]) look[i] += (to[i] - look[i]) * 0.05;
    // always forward around the planet, never back
    if (((target % count) + count) % count !== goal.current) { from = lap; t0 = now; target = Math.floor(target) + ((((goal.current - target) % count) + count) % count); }
    const k = Math.min(1, (now - t0) / 1700), e = k * k * (3 - 2 * k);
    lap = from + (target - from) * e;
    const ang = 2.5 - lap * step, hit = Math.min(1, Math.max(0, (now - t0 - 1500) / 1400));

    const az = -0.12 + look[0] * 0.16 + 0.05 * Math.sin(time * 0.13), el = 0.27 - look[1] * 0.08 + 0.03 * Math.sin(time * 0.17);
    const F = [-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el)], R = [Math.cos(az), 0, -Math.sin(az)];
    const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], C = F.map((v) => -v * far);
    const s = planet.sun, sun = R.map((v, i) => v * (s[0] + look[0] * 0.3) + U[i] * s[1] - F[i] * s[2]), m = Math.hypot(...sun);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const pr of progs) {
      gl.useProgram(pr);
      const f3 = (name: string, v: readonly number[]) => gl.uniform3f(at(pr, name), v[0], v[1], v[2]), f1 = (name: string, v: number) => gl.uniform1f(at(pr, name), v);
      gl.uniform4f(at(pr, "uBox"), -1, -1, 1, 1);
      f3("uCam", C); f3("uR", R); f3("uU", U); f3("uF", F); f3("uLens", [tan * asp, tan, (2 * tan) / canvas.height]); f3("uTint", planet.tint);
      gl.uniformMatrix3fv(at(pr, "uBody"), false, body);
      f1("uTime", time + 40);
      if (pr === ball) {
        gl.uniform1i(at(pr, "uMap"), 0); gl.uniform1i(at(pr, "uAir"), 1); gl.uniform1i(at(pr, "uRing"), 2);
        gl.uniform2f(at(pr, "uShift"), 0, 0); f3("uC", [0, 0, 0.0001]); f3("uSun", sun.map((v) => v / m));
        f1("uSize", 1); f1("uSpin", spin); f1("uHaze", planet.haze); f1("uRock", planet.rock); f1("uGain", 1); f1("uFade", 1);
        gl.uniform1i(at(pr, "uKind"), id === "saturn" ? 1 : id === "earth" ? 2 : id === "jupiter" ? 3 : id === "neptune" ? 4 : 0);
      } else {
        f1("uOrb", orb); f1("uAng", ang); f1("uHit", hit); gl.uniform1i(at(pr, "uCount"), count); gl.uniform1i(at(pr, "uOn"), goal.current);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // the step's name rides with the light
    const lx = Math.cos(ang) * orb, P = [cs * lx, sn * lx, Math.sin(ang) * orb], v = P.map((q, i) => q - C[i]), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = dot(v, F), X = (dot(v, R) / z / (tan * asp)) * 0.5 + 0.5, Y = 0.5 - (dot(v, U) / z / tan) * 0.5;
    tag.style.transform = `translate(${(X * box.clientWidth).toFixed(1)}px, ${(Y * box.clientHeight).toFixed(1)}px) translate(${X > 0.6 ? "calc(-100% - 1rem)" : "1rem"}, -130%)`;
    tag.style.opacity = String(Math.max(0, Math.min(1, k * 5 - 4)));
    if (!ready) { ready = true; onReady(); }
    raf = requestAnimationFrame(draw);
  };
  const wake = () => { if (on && !raf && !document.hidden) { last = performance.now(); slow = n = 0; raf = requestAnimationFrame(draw); } };
  fit();
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; wake(); }), ro = new ResizeObserver(fit);
  io.observe(box); ro.observe(box);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); }, { signal });
  addEventListener("pointermove", (e) => { to[0] = (e.clientX / innerWidth) * 2 - 1; to[1] = 1 - (e.clientY / innerHeight) * 2; }, { signal, passive: true });
  signal.addEventListener("abort", () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); });
}
