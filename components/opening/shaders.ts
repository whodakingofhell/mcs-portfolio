/** Shaders for the opening shot (GLSL ES 3.00). */
const COMMON = `#version 300 es
precision highp float;
uniform mat4 uView, uProj;
uniform float uTime, uGain, uStars, uPx, uWell;
uniform vec2 uLamp;              // orbiting glow, in the disc plane
const float TAU = 6.2831853;

const float FALL = .03;                                         // how fast matter drifts inward
// Every particle spirals in from its own outer edge, then starts again. x: radius, y: brightness (0 at both ends).
vec2 infall(float phase, float edge){
  float R = 1.1 + 6.2*pow(edge, 1.5), u = fract(phase - uTime*FALL/R);
  return vec2(u*R, smoothstep(0., .04, u)*smoothstep(1., .86, u));
}
// Angle for an orbit whose speed is .34/(r + .45) while r shrinks at FALL. Exact, so nothing drifts or jumps.
float orbit(float a0, float r){ return a0 + .34/FALL*log(r + .45); }

// Arms are a density wave: a fixed pattern that brightens whatever passes through it,
// so the spiral never winds itself up however long the page stays open.
float arms(float r, float a){
  float ph = a + log(r)*2.7 - uTime*.035;
  float two = pow(.5 + .5*cos(ph*2.), 5.);
  float four = pow(.5 + .5*cos(ph*4. + 1.1), 7.);
  return two*1.25 + four*.4;
}
// The fall: the middle of the disc sinks into a well, steeper towards the centre.
float well(float r){ return uWell*.52/(r + .20)*exp(-r*.5); }
float wall(float r){ return 1. + uWell*2.4*exp(-r*1.7); }           // matter crowds and brightens on its way down
vec3 place(float r, float a, float y){ float w = r + .015 + .13*uWell*exp(-r*2.); return vec3(cos(a)*w, y*(1. - .8*uWell) - well(r), sin(a)*w); }
float lamp(vec3 p){ vec2 d = p.xz - uLamp; return exp(-dot(d,d)*2.6); }
`;
export const DUST_V = COMMON + `
layout(location=0) in vec4 aSeed;
out float vA;
float hash(float n){ return fract(sin(n*91.345)*47453.5453); }
void main(){
  vec3 p; float b, s, gain = uGain;
  if(aSeed.w > .985){                                           // distant field stars
    float a = aSeed.x*TAU, z = aSeed.y*2. - 1.;
    if(aSeed.z > .4) z = z*z*z*.45 + .5*sin(a + 1.);              // more than half sit in a band across the sky
    float q = sqrt(1. - z*z);
    p = vec3(cos(a)*q, z, sin(a)*q)*(14. + aSeed.z*8.);
    gain = uStars; b = .25 + .5*hash(aSeed.x); s = 5. + 13.*pow(hash(aSeed.z), 5.);
  } else {
    float h = hash(aSeed.w);
    vec2 q = infall(aSeed.x, hash(aSeed.w + 3.7));
    float r = q.x, a = orbit(aSeed.y*TAU, r), g = aSeed.z*2. - 1.;
    float thick = .04 + .34*exp(-r*2.6);                          // thin disc, round bulge
    p = place(r, a, g*abs(g)*thick);
    float arm = arms(r, a + (h - .5)*.5);
    b = .07 + arm*.72 + exp(-r*2.2)*.75 + lamp(p)*.5;
    b *= .35 + .65*h; b *= q.y*smoothstep(7., 3.2, r)*wall(r);
    s = (1.3 + 4.2*h*h*h*h + arm*.8)*(1. - .42*uWell);
  }
  vec4 v = uView*vec4(p, 1.);
  gl_Position = uProj*v;
  float d = max(-v.z, .05);
  float px = s*uPx/d;
  vA = b*gain*min(1., px*px)*smoothstep(.05, .5, d);           // sub-pixel stars dim instead of flickering
  gl_PointSize = clamp(px, 1., 2.6*uPx);
}`;
/** The same stars, able to leave home for a place in a word. aTo: x and y in CSS pixels from the middle, 1 when it has a place, its turn. */
export const WORD_V = DUST_V.replace("out float vA;", "layout(location=1) in vec4 aTo; uniform vec2 uCss, uMouse; uniform float uK, uDot;\nout float vA;").replace(/}\s*$/, `
  float k = clamp(uK*1.55 - aTo.w*.55, 0., 1.); k = k*k*(3. - 2.*k)*aTo.z;
  if(k > 0.){
    float an = (1. - k)*1.1, c = cos(an), n = sin(an), w = max(gl_Position.w, .3);
    vec2 to = mat2(c, n, -n, c)*aTo.xy;                           // the word winds up the way the galaxy turns
    vec2 at = mix(gl_Position.xy/w*uCss*.5, to, k);
    float h = hash(aSeed.w*3.1 + aSeed.x), h2 = hash(aSeed.y + aSeed.z*7.);
    at += k*vec2(sin(uTime*.9 + h*40.), cos(uTime*1.1 + h2*40.))*.45;
    vec2 e = at - uMouse; float l = length(e) + .01;
    at += e/l*k*30.*exp(-l*l/3600.);                              // they part around the pointer
    float front = smoothstep(.2, .6, gl_Position.w), big = step(.965, h);
    gl_Position = vec4(at/(uCss*.5), 0., 1.);
    vA = mix(vA*front, (.66 + .34*h2)*(.86 + .14*sin(uTime*(1.5 + 3.*h) + h2*40.)) + big*.5, k);
    gl_PointSize = mix(gl_PointSize, uDot*(1. + .35*h2 + big*1.3), k);
  }
}`);
export const DUST_F = `#version 300 es
precision highp float;
in float vA; out vec4 o;
void main(){ vec2 c = gl_PointCoord - .5; float k = smoothstep(.5, .12, length(c)); o = vec4(vec3(vA*k), 1.); }`;
export const STREAK_V = COMMON + `
layout(location=0) in vec4 aSeed;
out float vA;
const float SEG = 15.;
void main(){
  float k = float(gl_VertexID)/SEG;
  vec2 q = infall(aSeed.x, fract(aSeed.w*57.31));
  float r = q.x;
  float len = mix(.16, 1.25, aSeed.z*aSeed.z);
  float a = orbit(aSeed.y*TAU, r) + k*len;                // the tail trails behind the head
  vec3 p = place(r, a, (aSeed.w - .5)*.09);
  float b = .09 + arms(r, a)*.42 + lamp(p)*.3 + exp(-r*2.2)*.34;
  vec4 v = uView*vec4(p, 1.);
  gl_Position = uProj*v;
  vA = b*q.y*wall(r)*(1. + uWell*1.5*exp(-r*.8))*uGain*pow(1. - k, 1.4)*smoothstep(0., .06, k + .02)*smoothstep(7., 3.4, r)*smoothstep(.04, .4, -v.z);
}`;
export const STREAK_F = `#version 300 es
precision highp float;
in float vA; out vec4 o; void main(){ o = vec4(vec3(vA), 1.); }`;
export const GLOW_V = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2. - 1., 0., 1.); }`;
export const GLOW_F = `#version 300 es
precision highp float;
uniform vec2 uRes, uCore; uniform float uGlow, uSquash, uGain, uDusk, uSize, uWarp, uRush, uFlash;
out vec4 o;
float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 d = (gl_FragCoord.xy - uCore)/uRes.y; d.y /= uSquash;
  float l = length(d)/uSize;
  float g = uGlow*(.80*exp(-l*l*700.) + .42*exp(-l*15.) + .11*exp(-l*3.4));
  vec3 dusk = vec3(.135,.172,.205)*uDusk*pow(smoothstep(.62, -.05, gl_FragCoord.y/uRes.y), 1.25);
  // Stars smear into thin light trails while the camera rushes from the core to Earth.
  float w = 0.;
  if(uWarp > 0.){
    vec2 e = (gl_FragCoord.xy - .5*uRes)/uRes.y; float rad = length(e), th = atan(e.y, e.x)/6.2831853 + .5;
    for(int i = 0; i < 3; i++){
      float N = 150. + 90.*float(i), id = floor(th*N), h1 = n(vec2(id, 3. + float(i))), h2 = n(vec2(id, 9. + float(i)));
      float across = abs(fract(th*N) - .2 - .6*h2)*rad*6.2831853/N*uRes.y;       // distance to the ray in pixels
      float z = fract(h1*7. - uRush*(.6 + h2)), at = .05/(z + .035), len = at*(.10 + .55*uWarp);
      float along = (rad - at)/len;
      w += step(.45, h1)*smoothstep(1.3, .3, across)*smoothstep(0., .12, along)*smoothstep(1., .2, along)*(1. - z)*(.35 + .65*h2);
    }
  }
  o = vec4(dusk + uFlash + vec3(g*uGain + w*uWarp + (n(gl_FragCoord.xy) - .5)/200.), 0.);  // noise hides 8-bit banding
}`;
// Earth is ray-traced, so its edge stays sharp at any size. The same pass closes the cloud deck at the end.
export const EARTH_F = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uF, uWhite, uTime, uReady, uTexW;
uniform vec3 uC, uSun, uLand; uniform mat3 uRot; uniform sampler2D uMap, uRegion; uniform vec4 uBox; uniform float uNear, uPing;
out vec4 o;
float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < OCTAVES; i++){ s += a*vn(p); p = p*2.03 + 7.1; a *= .5; } return s; }
vec3 map(vec3 q, float lod){ return textureLod(uMap, vec2(atan(q.x, q.z)/6.2831853 + .5, .5 - asin(clamp(q.y,-1.,1.))/3.14159265), lod).rgb; }
void main(){
  vec3 rd = normalize(vec3((gl_FragCoord.xy*2. - uRes)/uRes.y/uF, -1.));
  float b = dot(rd, uC), c2 = dot(uC,uC), l = sqrt(max(c2 - b*b, 0.)), px = 2.*b/(uRes.y*uF);
  vec3 col = vec3(0.); float al = 0.;
  if(b > 0.){
    vec3 nearN = normalize(rd*b - uC);
    float lit = smoothstep(-.35, .8, dot(nearN, uSun));
    float edge = smoothstep(1. + px, 1. - px, l);
    if(l < 1.){
      float t = b - sqrt(max(1. - l*l, 0.));
      vec3 n = rd*t - uC, q = uRot*n, sl = uRot*uSun;
      float ndv = max(-dot(n, rd), .02), ndl = dot(n, uSun);
      float foot = 2.*t/(uRes.y*uF)/sqrt(ndv), lod = clamp(log2(uTexW/6.2831853*foot), 0., 7.);
      float cs = cos(uTime*.004), sn = sin(uTime*.004);
      mat3 drift = mat3(cs,0.,-sn, 0.,1.,0., sn,0.,cs);              // clouds slide over the ground
      // The clouds are a shell above the ground, so they shift against it as the camera moves.
      float hc = max(1.018*1.018 - l*l, 0.);
      vec3 qc = drift*(uRot*normalize(rd*(b - sqrt(hc)) - uC));
      vec3 m = map(q, lod);
      float ground = mix(.18, m.r, uReady), city = m.b*uReady;
      // Around the Philippines a sharper map takes over, with real mountains and sea floor.
      vec2 ll = vec2(atan(q.x, q.z), asin(clamp(q.y, -1., 1.))), uv = (ll - uBox.xy)/uBox.zw;
      vec2 e2 = smoothstep(vec2(0.), vec2(.14), uv)*smoothstep(vec2(1.), vec2(.86), uv);
      float reg = e2.x*e2.y*uNear;
      vec3 N = n; float ours = 0.;
      if(reg > 0.){
        vec3 pm = textureLod(uRegion, vec2(uv.x, 1. - uv.y), clamp(log2(float(textureSize(uRegion, 0).x)/uBox.z*foot) - .3, 0., 8.)).rgb;
        ground = mix(ground, pm.r, reg);
        // The islands of the Philippines catch the light. Cut off: Taiwan, Borneo, Sulawesi.
        vec2 d = ll*57.29578;
        ours = smoothstep(.24, .34, pm.r)*reg*smoothstep(116.6, 117., d.x)*smoothstep(127.2, 126.9, d.x)*smoothstep(4.5, 4.7, d.y)*smoothstep(21.3, 21., d.y)
          *(1. - step(d.x, 119.4)*step(d.y, 7.7));
        vec2 sl2 = (pm.gb - .5)*3.4*reg;
        vec3 east = normalize(vec3(q.z, 0., -q.x)), north = cross(q, east);
        N = transpose(uRot)*normalize(q - east*sl2.x - north*sl2.y);
      }
      float raised = dot(N, uSun), shown = ours*smoothstep(.0, 1., uNear);
      float open = exp(-pow(distance(q, uLand - vec3(0., .035, 0.))/.36, 2.))*uNear;       // the weather clears over the Philippines
      float fine = fbm(qc*34.);
      float raw = mix(fbm(qc*4.)*.8, map(qc, lod).g, uReady);
      float cloud = smoothstep(.12, .66, raw + (fine - .5)*.75*smoothstep(.03, .35, raw))*(1. - .97*open);
      float shade = mix(1., .42, smoothstep(.2, .8, mix(raw, map(normalize(drift*(q + sl*.022)), lod).g, uReady))*(1. - .8*open));
      float day = smoothstep(-.10, .32, ndl), sea = smoothstep(.27, .19, ground);
      ground *= mix(.75 + .5*fbm(q*90.), 1., max(sea, reg));          // grain, so land holds up close
      vec3 land = ground*mix(vec3(.92,.97,1.), vec3(.42,.66,1.), sea)*shade;
      vec3 hv = normalize(uSun - rd);
      land += sea*pow(max(dot(n, hv), 0.), 26.)*vec3(.16,.20,.25)*(1. - cloud);
      float relief = .74 + .75*(fine - .35);
      vec3 sky = vec3(.95,.98,1.)*relief;
      vec3 lit3 = land*1.05*day*(.16 + 1.15*max(raised, 0.));
      col = mix(lit3, sky*.98*day*(.20 + .98*max(ndl, 0.)), cloud*.96);
      col = mix(col, vec3(1.,.90,.72)*(.30 + 1.05*max(raised, 0.))*(.55 + ground), shown*.8);
      col += vec3(1.,.93,.82)*pow(city, 1.3)*1.5*(1. - day)*(1. - cloud*.8);
      // The light the whole shot follows, waiting at the landing point.
      float ld = distance(q, uLand), ring = abs(ld - uPing*.075)/.0022;
      col += vec3(1.,.90,.74)*uNear*(1.5*exp(-ld*ld*90000.) + .5*exp(-ld*60.) + .55*exp(-ring*ring)*(1. - uPing));
      float rim = pow(1. - ndv, 3.2);
      col = mix(col, vec3(.50,.68,.92)*day, rim*.75);
      col = col/(1. + col*.12);
      al = edge; col *= edge;
    }
    float halo = exp(-max(l - 1., 0.)*(26./max(1., 4.2 - length(uC))))*lit*(1. - edge);
    col += vec3(.36,.54,.82)*halo*.75; al = max(al, halo*.6);
  }
  if(uWhite > 0.){                                                   // the cloud deck closes over the lens
    vec2 u = (gl_FragCoord.xy - .5*uRes)/uRes.y;
    float f = fbm(vec3(u*(4.6 - 3.4*uWhite), uTime*.05 + uWhite*.7));
    float w = smoothstep(0., .42, uWhite*1.55 - f*1.15 - length(u)*.25*(1. - uWhite));
    vec3 cl = mix(vec3(.70,.77,.84), vec3(1.), clamp(uWhite*1.5 - .35 + f*.5, 0., 1.));
    cl = mix(cl, vec3(1.), smoothstep(.72, .98, uWhite));
    col = mix(col, cl, w); al = mix(al, 1., w);
  }
  o = vec4(col, al);
}`;
