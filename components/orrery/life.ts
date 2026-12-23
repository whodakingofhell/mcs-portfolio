/** Ships and species that live around the planets: small meshes, lit by the same light as the planet they belong to. */
import { craftFrag, craftVert } from "./craft";

type V = readonly [number, number, number];
export type Kind = "eel" | "manta" | "moth" | "shell" | "medusa" | "leviathan" | "heron";
type Look = { move: number; glow: V; veil: V; sheen: number };
/** How each kind moves and what it is made of. */
const looks: Record<Kind, Look> = {
  heron: { move: 7, glow: [1, 0.66, 0.34], veil: [0, 0, 0], sheen: 0 },
  leviathan: { move: 6, glow: [1, 0.60, 0.26], veil: [0, 0, 0], sheen: 0 },
  eel: { move: 1, glow: [1, 0.72, 0.36], veil: [1, 0.42, 0.12], sheen: 0.5 },
  manta: { move: 2, glow: [0.3, 0.85, 1], veil: [0.2, 0.5, 0.95], sheen: 0.8 },
  moth: { move: 3, glow: [0.7, 0.9, 1], veil: [1, 0.56, 0.17], sheen: 0.55 },
  shell: { move: 4, glow: [1, 0.55, 0.22], veil: [0.35, 0.2, 0.1], sheen: 0.12 },
  medusa: { move: 5, glow: [1, 0.56, 0.3], veil: [1, 0.3, 0.2], sheen: 0.7 },
};

type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
export type One = { kind: Kind; pos: V; /** nose, up, side */ axes: readonly [V, V, V]; size: number; phase?: number; amp?: number; sun: V; /** the planet it belongs to: centre and radius */ near?: readonly [number, number, number, number]; gain: number; fade?: number };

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
  const fine = Math.min(screen.width, screen.height) > 700 ? 2048 : 1024, sharp = gl.getExtension("EXT_texture_filter_anisotropic");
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
    if (asked.has(kind)) return;
    asked.add(kind);
    try {
      const r = await fetch(`/orrery/${kind}-v2.bin`, { signal });
      if (!r.ok || !r.body) return;
      const raw = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const [look, form] = await Promise.all(["look", "form"].map((k) => picture(`/orrery/${kind}-v2-${k}-${kind === "heron" ? fine / 2 : fine}.webp`)));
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
    gl.uniform1i(u.uLook, 0); gl.uniform1i(u.uForm, 1); gl.uniform1f(u.uHigh, 0.03);
    for (const o of list) {
      const g = have[o.kind];
      if (!g) continue;
      const k = looks[o.kind], [f, up, s] = o.axes, z = o.size;
      gl.bindVertexArray(g.va);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.look);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.form);
      gl.uniform1f(u.uScale, z); gl.uniform1f(u.uCity, o.kind === "leviathan" ? 1 : 0); gl.uniform1f(u.uSkin, k.sheen > 0 ? 1 : 0); gl.uniform3f(u.uUp, ...up);
      gl.uniformMatrix3fv(u.uAxes, false, [f[0] * z, f[1] * z, f[2] * z, up[0] * z, up[1] * z, up[2] * z, s[0] * z, s[1] * z, s[2] * z]);
      gl.uniform3f(u.uPos, ...o.pos);
      gl.uniform4f(u.uMove, k.move, time % 3600, o.phase ?? 0, o.amp ?? 1);
      gl.uniform1f(u.uSize, g.size);
      gl.uniform3f(u.uSun, ...o.sun);
      gl.uniform3f(u.uGlow, ...k.glow); gl.uniform3f(u.uVeil, ...k.veil);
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
  return { want, draw };
}
