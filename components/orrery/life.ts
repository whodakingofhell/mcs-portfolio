/** Ships and species that live around the planets: small meshes, lit by the same light as the planet they belong to. */
import { craftFrag, craftVert, shadeFrag, shadeVert } from "./craft";

type V = readonly [number, number, number];
export type Kind = "eel" | "manta" | "moth" | "shell" | "medusa" | "carrier" | "tug";
type Look = { move: number; glow: V; veil: V; sheen: number };
/** How each kind moves and what it is made of. */
const looks: Record<Kind, Look> = {
  tug: { move: 6, glow: [1, 0.78, 0.52], veil: [1, 1, 1], sheen: 0 },
  carrier: { move: 6, glow: [1, 0.80, 0.55], veil: [1, 1, 1], sheen: 0 },
  eel: { move: 1, glow: [1, 0.46, 0.16], veil: [0.24, 0.20, 0.20], sheen: 0.12 },
  manta: { move: 2, glow: [0.22, 0.42, 1], veil: [0.05, 0.10, 0.27], sheen: 0.4 },
  moth: { move: 3, glow: [0.5, 0.75, 1], veil: [0.24, 0.34, 0.55], sheen: 0.12 },
  shell: { move: 4, glow: [1, 0.25, 0.045], veil: [0.12, 0.04, 0.02], sheen: 0.07 },
  medusa: { move: 5, glow: [1, 0.5, 0.2], veil: [0.3, 0.13, 0.15], sheen: 0.12 },
};

/** Which edition of its files each kind uses. */
const edition: Partial<Record<Kind, string>> = { carrier: "v3", tug: "v3", eel: "v4", manta: "v3", moth: "v3", shell: "v3", medusa: "v4" };

type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
export type One = { kind: Kind; pos: V; /** nose, up, side */ axes: readonly [V, V, V]; size: number; phase?: number; amp?: number; sun: V; /** the planet it belongs to: centre and radius */ near?: readonly [number, number, number, number]; gain: number; fade?: number; /** how hard the engine pushes, 0 to 1 */ burn?: number; /** it may be inside the glass sphere, which then does not hide it */ inside?: boolean; /** the colour its planet throws back */ tint?: V };

/** Files hold every column on its own, as steps from one point to the next. Here they become 20 bytes a point again. */
const unpack = (from: Uint8Array, points: number, count: number): [ArrayBuffer, Uint16Array<ArrayBuffer>] => {
  const out = new ArrayBuffer(points * 20), small = new Uint8Array(out), wide = new Uint16Array(out), faces = new Uint16Array(count);
  let at = 0;
  const big = (to: Uint16Array, n: number, first: number, step: number) => { for (let i = 0, v = 0; i < n; i++) to[first + i * step] = v = (v + from[at + i] + from[at + n + i] * 256) & 65535; at += n * 2; };
  for (const c of [0, 1, 2, 3, 8, 9]) big(wide, points, c, 10);
  for (const c of [8, 9, 10, 12, 13, 14]) { for (let i = 0, v = 0; i < points; i++) small[c + i * 20] = v = (v + from[at + i]) & 255; at += points; }
  for (const c of [0, 1, 2]) big(faces, count / 3, c, 3);
  return [out, faces];
};

/** Loads meshes when asked and draws them on top of the finished picture. */
export function crew(gl: WebGL2RenderingContext, link: (v: string, f: string, names?: readonly string[]) => Program, signal: AbortSignal, onLoad: () => void) {
  const { p, u } = link(craftVert, craftFrag, ["a", "n", "x", "t"]);
  // up to four ships cast shadows on themselves. The depth is kept in the ship's own space, so last frame's is still right.
  const cast = link(shadeVert, shadeFrag, ["a"]), LAYERS = 4, side = Math.min(screen.width, screen.height) > 700 ? 1024 : 512, dark = gl.createTexture()!, room = gl.createFramebuffer()!;
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, dark);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, side, side, LAYERS);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  let ships: { o: One; m: Float32Array; key: string }[] = [];
  const dots = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** The view from the sun, in the ship's own space, just wide enough for its longest side. */
  const sunView = (o: One, size: number) => {
    const l: V = [dots(o.axes[0], o.sun), dots(o.axes[1], o.sun), dots(o.axes[2], o.sun)], k = Math.hypot(...l), z: V = [l[0] / k, l[1] / k, l[2] / k], h = Math.hypot(z[1], z[2]) || 1, x: V = h > 0.05 ? [0, z[2] / h, -z[1] / h] : [0, 1, 0];
    const y: V = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], r = size * 1.02;
    return new Float32Array([x[0] / r, y[0] / r, -z[0] / r, 0, x[1] / r, y[1] / r, -z[1] / r, 0, x[2] / r, y[2] / r, -z[2] / r, 0, 0, 0, 0, 1]);
  };
  /** Before anything is drawn: the shadows of the ships that were out there a moment ago. */
  const shade = (time: number) => {
    if (!ships.length) return;
    gl.useProgram(cast.p); gl.bindFramebuffer(gl.FRAMEBUFFER, room); gl.viewport(0, 0, side, side);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    ships.forEach(({ o, m }, n) => {
      const g = have[o.kind]!;
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, dark, 0, n);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(g.va);
      gl.uniformMatrix4fv(cast.u.uSunView, false, m); gl.uniform1f(cast.u.uSize, g.size); gl.uniform4f(cast.u.uMove, looks[o.kind].move, time % 3600, o.phase ?? 0, 1);
      gl.drawElements(gl.TRIANGLES, g.solid, gl.UNSIGNED_SHORT, 0);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const fine = Math.min(screen.width, screen.height) > 700 ? 2048 : 1024, first = (k: Kind) => (k === "carrier" ? 1024 : k === "tug" ? fine / 2 : fine), sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const picture = async (url: string) => {
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(url);
    const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), tx = gl.createTexture()!;
    if (signal.aborted) throw new Error("gone");
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return tx;
  };
  const have: Partial<Record<Kind, { va: WebGLVertexArrayObject; count: number; solid: number; size: number; born: number; look: WebGLTexture; form: WebGLTexture }>> = {}, asked = new Set<Kind>();
  const want = async (kind: Kind) => {
    const v = edition[kind] ?? "v2";
    if (asked.has(kind)) return;
    asked.add(kind);
    try {
      const r = await fetch(`/orrery/${kind}-${v}.bin`, { signal });
      if (!r.ok || !r.body) return;
      const raw = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const [look, form] = await Promise.all(["look", "form"].map((k) => picture(`/orrery/${kind}-${v}-${k}-${first(kind)}.webp`)));
      if (signal.aborted) return;
      const [points, count, solid] = new Uint32Array(raw, 0, 3), size = new Float32Array(raw, 12, 1)[0], [verts, faces] = unpack(new Uint8Array(raw, 16), points, count), va = gl.createVertexArray()!;
      gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      for (const [i, n, t, at] of [[0, 4, gl.SHORT, 0], [1, 3, gl.BYTE, 8], [2, 4, gl.UNSIGNED_BYTE, 12]] as const) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, true, 20, at); }
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 20, 16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      have[kind] = { va, count, solid, size, born: performance.now(), look, form };
      onLoad();
    } catch { /* offline, or an old browser: the planets are there without company */ }
  };
  /** The great ship is part of the first screen, so it starts with the smaller skin and gets the full one before the camera is close to it. */
  let finer = fine === 1024;
  const polish = async () => {
    const g = have.carrier;
    if (finer || !g) return;
    finer = true;
    try {
      const [look, form] = await Promise.all(["look", "form"].map((k) => picture(`/orrery/carrier-${edition.carrier ?? "v2"}-${k}-${fine}.webp`)));
      gl.deleteTexture(g.look); gl.deleteTexture(g.form);
      g.look = look; g.form = form;
      onLoad();
    } catch { /* it keeps the smaller one */ }
  };
  /** `balls`: everything round that can stand in front, as centre and radius. */
  const draw = (list: readonly One[], view: Float32Array, cam: V, balls: Float32Array, time: number) => {
    for (const o of list) if (!have[o.kind]) void want(o.kind);
    if (!list.some((o) => have[o.kind])) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform3f(u.uCam, ...cam);
    gl.uniform3f(u.uHome, 0, 0, 0);
    gl.uniform4fv(u["uBall[0]"], balls);
    gl.uniform1f(u.uTime, time % 3600);
    gl.uniform1i(u.uLook, 0); gl.uniform1i(u.uForm, 1); gl.uniform1i(u.uShadow, 2); gl.uniform1f(u.uHigh, 0.03);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, dark);
    const old = ships; ships = [];
    const open = balls.slice(); open.fill(0, 28, 32); let through = false; // the same, without the glass
    for (const o of list) {
      const g = have[o.kind];
      if (!g) continue;
      const k = looks[o.kind], [f, up, s] = o.axes, z = o.size;
      if (through !== !!o.inside) { through = !!o.inside; gl.uniform4fv(u["uBall[0]"], through ? open : balls); }
      gl.bindVertexArray(g.va);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.look);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.form);
      gl.uniform1f(u.uScale, z); gl.uniform1f(u.uBurn, o.burn ?? 0); gl.uniform1f(u.uSkin, k.sheen > 0 ? 1 : 0); 
      if (k.sheen === 0 && ships.length < LAYERS) {
        // a layer counts only when it was drawn for this same ship, one frame ago
        const n = ships.length, m = sunView(o, g.size), key = o.kind + (o.phase ?? 0), was = old[n]?.key === key ? old[n].m : null;
        ships.push({ o, m, key }); gl.uniformMatrix4fv(u.uSunView, false, was ?? m); gl.uniform1f(u.uLayer, was ? n : -1);
      } else gl.uniform1f(u.uLayer, -1);
      gl.uniformMatrix3fv(u.uAxes, false, [f[0] * z, f[1] * z, f[2] * z, up[0] * z, up[1] * z, up[2] * z, s[0] * z, s[1] * z, s[2] * z]);
      gl.uniform3f(u.uPos, ...o.pos);
      gl.uniform4f(u.uMove, k.move, time % 3600, o.phase ?? 0, o.amp ?? 1);
      gl.uniform1f(u.uSize, g.size);
      gl.uniform3f(u.uSun, ...o.sun);
      gl.uniform3f(u.uGlow, ...k.glow); gl.uniform3f(u.uVeil, ...(k.sheen === 0 ? o.tint ?? k.veil : k.veil));
      gl.uniform1f(u.uSheen, k.sheen);
      gl.uniform4f(u.uNear, ...(o.near ?? [0, 0, 0, 0] as const));
      gl.uniform1f(u.uGain, o.gain);
      gl.uniform1f(u.uFade, Math.min(1, (performance.now() - g.born) / 700) * (o.fade ?? 1));
      gl.drawElements(gl.TRIANGLES, g.solid, gl.UNSIGNED_SHORT, 0);
      if (g.count === g.solid) continue;
      // wings and bells let light through, so they don't hide what is behind them
      gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES, g.count - g.solid, gl.UNSIGNED_SHORT, g.solid * 2);
      gl.depthMask(true);
    }
    gl.disable(gl.DEPTH_TEST);
  };
  return { want, draw, shade, polish };
}
