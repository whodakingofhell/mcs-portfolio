/** A far star that dies. It swells and reddens, outshines its part of the sky for a few seconds, and leaves a cloud of glowing threads like the Crab. Then the next one. */
type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation> };
/** One life in seconds, and the moment of the flash. */
const LIFE = 82, FLASH = 12;

const frag = (base: string) => `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec4 uBox; uniform vec3 uSet; // seconds since the flash, brightness, which one
${base}
float cloud(vec3 x){ return vn(x) * .55 + vn(x.yzx * 2.1 + 5.) * .3 + vn(x.zxy * 4.3 + 9.) * .15; }
/** Threads on one side of the shell. */
vec3 threads(vec3 n, float t){
  vec3 k = n * 2.6 + uSet.z * 9.; k += 1.5 * (vec3(vn(k * 1.3), vn(k * 1.3 + 17.), vn(k * 1.3 + 41.)) - .5); float a = 1. - abs(2. * cloud(k * 1.5) - 1.), b = 1. - abs(2. * cloud(k * 3.4 + 3.) - 1.), hue = vn(n * 2.3 + uSet.z * 3.);
  float f = pow(a, 16.) * .85 * smoothstep(.25, .7, hue + .3 * a) + pow(b, 20.) * .45; return f * (.25 + 1.5 * vn(n * 4. + 11.)) * mix(mix(vec3(1., .16, .10), vec3(1., .50, .16), smoothstep(.2, .5, hue)), vec3(.34, .78, .50), smoothstep(.55, .85, hue));
}
void main(){
  vec2 q = (p * 2. - uBox.xy - uBox.zw) / (uBox.zw - uBox.xy); float r = length(q), t = uSet.x, w = fwidth(q.x); if (r > 1.) discard; vec3 c = vec3(0.);
  float old = t < 0. ? 1. : 0., slow = max(t, 0.), peak = t < 0. ? 0. : smoothstep(0., .35, t) * (1.5 * exp(-t / .9) + exp(-t / 5.)), rest = smoothstep(3., 10., slow);
  // the star: ember before, blue-white in the flash, a faint pulsar after
  float core = old * smoothstep(-${FLASH}., -${FLASH - 3}., t) * (.30 + .50 * smoothstep(-7., 0., t) + .07 * sin(t * 9.) * smoothstep(-5., 0., t)) + peak * 5. + rest * .10, size = w * 1.1 + .035 * min(1., peak);
  vec3 tone = t < 0. ? vec3(1., .42, .18) : mix(vec3(1., .70, .45), vec3(.80, .90, 1.), exp(-slow / 6.)); c += tone * core * exp(-r * r / (size * size));
  vec2 s = abs(vec2(q.x * .966 + q.y * .259, q.y * .966 - q.x * .259)); float n = w * .8, far = (1. - r) * (1. - r);
  c += tone * (min(peak, 1.2) + .10 * core * old) * far * (.85 * (n / (n + s.x * s.x / n) + n / (n + s.y * s.y / n)) + .55 * exp(-r * 6.) + .10 * exp(-r * 2.)); // cross and glare of the telescope
  if (t > .2) {
    // the flash runs ahead and lights the dust around it
    float e = (r - .10 - .14 * t) / .035; c += vec3(.55, .66, 1.) * exp(-e * e) * .26 * exp(-t / 2.4) * pow(vn(vec3(q * 6., 2.)), 2.);
    float R = .60 * pow(1. - exp(-t / 15.), .55), hot = exp(-t / 9.), gone = smoothstep(.4, 3.5, t) * smoothstep(${LIFE - FLASH - 1}., ${LIFE - FLASH - 28}., t); vec2 d = mat2(.88, -.47, .47, .88) * q * vec2(.86, 1.10);
    vec2 e2 = normalize(d + 1e-5); R *= .90 + .20 * vn(vec3(e2 * 1.6, uSet.z * 5.)); float x = length(d) / R, burr = .22 * vn(vec3(e2 * 6., uSet.z * 5. + 3.)) + .09 * vn(vec3(e2 * 13., 7.));
    if (x < 1.2 && gone > 0.) {
      float z = sqrt(max(0., 1. - x * x)), rim = min(1.5, .42 / max(z, .2)) * pow(smoothstep(1.10, .62, x + .17 - burr * 1.1), 1.4); vec3 f = threads(vec3(d / R, z), t) + .8 * threads(vec3(d / R, -z), t);
      vec3 wind = mix(vec3(.30, .48, 1.), vec3(.85, .90, 1.), exp(-x * 2.2)) * exp(-x * x * 3.4) * smoothstep(1., .45, x) * pow(cloud(vec3(d / R * 4.6, t * .03 + uSet.z)), 2.) * 1.5; // light of electrons caught by the pulsar
      c += gone * gone * (f * rim * (.42 + .8 * hot) + wind * (.36 + .9 * hot) + vec3(.9, .20, .16) * .035 * rim);
    }
  }
  c = 1. - exp(-c * 1.5 * uSet.y); o = vec4(pow(c, vec3(1. / 2.2)) * smoothstep(1., .8, r), 0.); }`;

export function makeNova(gl: WebGL2RenderingContext, link: (v: string, f: string) => Program, vert: string, base: string, quad: WebGLVertexArrayObject) {
  const { p, u } = link(vert, frag(base));
  let born = -1;
  return {
    /** `x`, `y`: place on screen, `rx`, `ry`: half its size there, all from -1 to 1. The clock starts at the first call. */
    draw(s: number, x: number, y: number, rx: number, ry: number, gain: number) {
      if (born < 0) born = s;
      const t = (s - born) % LIFE;
      if (Math.abs(x) > 1 + rx || Math.abs(y) > 1 + ry || gain < 0.01) return;
      gl.useProgram(p);
      gl.bindVertexArray(quad);
      gl.uniform4f(u.uBox, x - rx, y - ry, x + rx, y + ry);
      gl.uniform3f(u.uSet, t - FLASH, gain, Math.floor((s - born) / LIFE) % 7);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
