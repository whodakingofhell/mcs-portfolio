/** The colours of the Milky Way, from the core outward: gold, rose, violet, blue, teal. `nebula(t)` runs 0 to 1 and back, so gold never meets teal. */
export const NEBULA = `
vec3 nebula(float t){ t = abs(fract(t*.5)*2. - 1.); t = (1. - t)*4.;
  vec3 c = mix(vec3(1.,.55,.22), vec3(1.,.30,.50), smoothstep(0., 1., t)); c = mix(c, vec3(.55,.32,1.), smoothstep(1., 2., t));
  c = mix(c, vec3(.30,.55,1.), smoothstep(2., 3., t)); return mix(c, vec3(.15,.75,.72), smoothstep(3., 4., t)); }`;
