/** Real 3D letters and logo tiles for the opening. The meshes are made by blender/type/build.py. */
import { scene } from "@/content/opening";

type Head = { q: number; mid: number; n: number; g: Record<string, [vertex: number, index: number, count: number, advance: number]> };
export type TypeData = { head: Head; verts: ArrayBuffer; index: ArrayBuffer; logos: ImageBitmap };
/** One object to draw. m: model matrix. cell: which logo, or -1 for a letter. */
export type Piece = { key: string; m: Float32Array; alpha: number; cell: number };

export async function loadType(signal: AbortSignal): Promise<TypeData> {
  const get = async (url: string) => {
    const r = await fetch(url, { signal });
    if (!r.ok) throw Error(`${url} ${r.status}`);
    return r;
  };
  const [file, pic] = await Promise.all([get(scene.type), get(scene.logos)]);
  const raw = await new Response(file.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const len = new DataView(raw).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
  const from = 4 + len, mid = from + head.n * 12;
  return { head, verts: raw.slice(from, mid), index: raw.slice(mid), logos: await createImageBitmap(await pic.blob()) };
}

export const TYPE_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
uniform mat4 uView, uProj, uM; uniform float uQ;
out vec3 vP, vN, vL, vO;
void main(){
  vL = aP/uQ; vO = aN; vec4 p = uM*vec4(vL, 1.);
  vP = p.xyz; vN = mat3(uM)*aN;
  gl_Position = uProj*uView*p;
}`;
export const TYPE_F = `#version 300 es
precision highp float;
in vec3 vP, vN, vL, vO; out vec4 o;
uniform vec3 uEye, uKey; uniform float uAlpha, uCell; uniform sampler2D uLogos;
void main(){
  vec3 N = normalize(vN), E = normalize(uEye - vP), L = vec3(0., .06, 0.) - vP;
  float face = smoothstep(.80, .99, abs(normalize(vO).z)), d = length(L); L /= d;
  // The core of the galaxy is the main light. A soft one from above the camera keeps the fronts readable.
  float core = max(dot(N, L), 0.)/(.22 + d*d*.55), key = max(dot(N, uKey), 0.);
  vec3 body = mix(vec3(.30,.37,.45), vec3(1.), face);
  if(uCell >= 0.){
    vec2 c = vec2(mod(uCell, 3.), floor(uCell/3.)), uv = clamp(vec2(vL.x, -vL.y) + .5, .004, .996);
    vec3 pic = texture(uLogos, (c + uv)/vec2(3., 2.)).rgb;
    body = mix(pic*.8 + .06, pic, face);
  }
  vec3 col = body*(mix(.10, .50, face) + key*mix(.45, .46, face) + core*vec3(1.,.98,.95)*.9);
  vec3 Hk = normalize(uKey + E), Hc = normalize(L + E);
  col += pow(max(dot(N, Hk), 0.), 40.)*.35*(1. - face*.8) + pow(max(dot(N, Hc), 0.), 28.)*.8/(.4 + d*d);
  col += pow(1. - max(dot(N, E), 0.), 3.)*vec3(.55,.70,.90)*.30*(1. - face);
  col = min(col, vec3(1.15));
  o = vec4(col*uAlpha, uAlpha);
}`;

export function createType(g: WebGL2RenderingContext, program: WebGLProgram, u: Record<string, WebGLUniformLocation | null>, data: TypeData) {
  const { head } = data, vao = g.createVertexArray(), vb = g.createBuffer(), ib = g.createBuffer(), tex = g.createTexture();
  g.bindVertexArray(vao);
  g.bindBuffer(g.ARRAY_BUFFER, vb);
  g.bufferData(g.ARRAY_BUFFER, data.verts, g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 3, g.SHORT, false, 12, 0);
  g.enableVertexAttribArray(1);
  g.vertexAttribPointer(1, 3, g.BYTE, true, 12, 8);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib);
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, data.index, g.STATIC_DRAW);
  g.bindVertexArray(null);
  g.activeTexture(g.TEXTURE2);
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, data.logos);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  return {
    mid: head.mid,
    has: (key: string) => key in head.g,
    draw(pieces: Piece[], view: Float32Array, proj: Float32Array, eye: number[], key: number[]) {
      g.useProgram(program);
      g.bindVertexArray(vao);
      g.enable(g.DEPTH_TEST);
      g.enable(g.CULL_FACE);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.uniformMatrix4fv(u.uView, false, view);
      g.uniformMatrix4fv(u.uProj, false, proj);
      g.uniform1f(u.uQ, head.q);
      g.uniform3fv(u.uEye, eye);
      g.uniform3fv(u.uKey, key);
      g.uniform1i(u.uLogos, 2);
      for (const p of pieces) {
        const [, first, count] = head.g[p.key];
        g.uniformMatrix4fv(u.uM, false, p.m);
        g.uniform1f(u.uAlpha, p.alpha);
        g.uniform1f(u.uCell, p.cell);
        g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, first * 2);
      }
      g.disable(g.DEPTH_TEST);
      g.disable(g.CULL_FACE);
      g.blendFunc(g.ONE, g.ONE);
      g.bindVertexArray(null);
    },
  };
}
