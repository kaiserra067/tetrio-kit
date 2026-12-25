// A plasma lamp around the board: tendrils between the outer wall and a dark glass ball
TSkinLive.add({
  id: 'plazma', name: 'Plasma globe', group: 'Arcade', color: '#a45cff', warp: [1.2, 1.5, 0.8],
  desc: 'Tendrils of plasma lick a dark glass ball around the board. Attacks shoot arcs outward, damage strikes the glass with thick red bolts.',
  glsl: `
const float R0 = .455;
float ad(float a) { return mod(a + 3.14159265, 6.2831853) - 3.14159265; }
// sideways wandering of filament k at radius r
float wig(float r, float k, float w) { return (vn(vec2(r * 4.2 - w * .45, k * 7.3 + w * .16)) - .5) * .95 + (vn(vec2(r * 13. - w * .8, k * 3.1 + 40.)) - .5) * .30 + (vn(vec2(r * 34. - w * 1.1, k * 5.7 + 9.)) - .5) * .15; }
float line(float d, float wd) { return exp(-sq(d / wd)) + .30 * wd / (d + wd) * exp(-d * 9.); }
// a strong arc of wave e; out 1: from the glass outward, -1: from the wall to the glass
vec2 arc(float r, float th, vec4 e, float k, float dir) {
  if (e.y < .01 || e.x > 2.4 || k > e.y * 3. + .4) return vec2(0.);
  float sg = mod(k, 2.) < .5 ? e.w : -e.w, a0 = (sg > 0. ? 0. : 3.14159) + (fract(e.z * 3.7 + k * .41) - .5) * 1.0, tm = e.x * 3.4;
  float da = ad(th - a0); if (abs(da) > .62) return vec2(0.);
  float hd = dir > 0. ? smoothstep(R0 + e.x * 2.6, R0 + e.x * 2.6 - .10, r) : smoothstep(1.10 - e.x * 3.4, 1.20 - e.x * 3.4, r);
  float d = abs(da - wig(r, k + 20. + floor(e.z * 50.), tm) * .55 * smoothstep(R0 - .02, R0 + .20, r)) * r, wd = .0035 + .0075 * e.y;
  float v = env(e, .62) * hd; return vec2(line(d, wd), exp(-d * 16.)) * v;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW * .8, li = min(uL.x, 1.2), heat = uL.z; vec2 s = q * vec2(.93, 1.); float r = length(s), th = atan(s.y, s.x);
  vec3 pink = vec3(1., .42, .72), blue = vec3(.35, .55, 1.), base = mix(uAc, RED, min(li, 1.) * .55);
  float o = r - R0, k = clamp(o / .5, 0., 1.);
  if (o < -.16) return vec3(.0012, .0012, .003);
  // gas between the glass and the wall
  float gas = fb2(s * 3.2 + vec2(t * .03, -t * .02));
  vec3 c = vec3(.008, .006, .018) + base * (.07 + .42 * gas * gas) * smoothstep(-.02, .5, o);
  if (o > -.03) {
    float sd = s.x > 0. ? 0. : 3.14159265;
    for (int i = 0; i < 6; i++) {
      float fi = float(i), kk = fi + (sd > 1. ? 11. : 0.), a0 = sd + (fi - 2.5) * .33 + (vn(vec2(w * .11, kk * 4.)) - .5) * .85, da = ad(th - a0); if (abs(da) > .30 + k * .40) continue;
      float on = smoothstep(.22, .55, vn(vec2(w * .23 + 9., kk * 6. + 3.))) * .75 + .32, ev = smoothstep(.0, .24, o), wv = wig(r, kk, w), d = abs(da - wv * .62 * ev) * r;
      float d2 = abs(da - (wv * .62 + (k * k * .75 + .10 * k) * (mod(fi, 2.) * 2. - 1.) + (vn(vec2(r * 11. + w * .5, kk)) - .5) * .20 * k) * ev) * r;
      float hot = exp(-max(o, 0.) * 5.5), wd = .0020 + .0016 * hot + .0008 * heat;
      vec3 tc = mix(mix(base, blue, .35 * k), mix(pink, RED, min(li, 1.) * .5), hot * .75);
      c += tc * on * smoothstep(-.012, .004, o) * ((line(d, wd) * 1.15 + exp(-d * 20.) * .17) * (.75 + heat * .5 + uL.y * .25) + line(d2, wd * .8) * .70 * smoothstep(.12, .35, k));
      c += mix(vec3(1.), pink, .3) * exp(-sq(d / (wd * .8))) * on * hot * .5 * smoothstep(-.012, .004, o);
      // where it touches the glass
      vec2 tp = R0 * vec2(cos(a0), sin(a0)); float ds = length(s - tp); c += pink * on * (exp(-ds * 30.) * .55 + exp(-ds * 110.) * .7);
    }
  }
  // the glass ball
  float gl = smoothstep(.003, -.003, o); c = mix(c, c * .25 + vec3(.004, .004, .010), gl);
  float hl = pow(max(cos(th + 2.25), 0.), 14.) + .5 * pow(max(cos(th - .85), 0.), 22.);
  c += base * (exp(-abs(o) * 330.) * .40 + exp(-max(-o, 0.) * 34.) * gl * .13) * (.8 + uX.x * 1.6 + uX.w * 1.6 + uX.z * .7) + vec3(.8, .85, 1.) * hl * exp(-sq((o + .022) * 90.)) * .30;
  // strong arcs
  if (o > -.01) {
    float m = smoothstep(-.005, .004, o); vec2 a = vec2(0.), b = vec2(0.);
    if (uO0.y > .01) for (int i = 0; i < 4; i++) a += arc(r, th, uO0, float(i), 1.);
    if (uO1.y > .01) for (int i = 0; i < 4; i++) a += arc(r, th, uO1, float(i), 1.);
    if (uI0.y > .01) for (int i = 0; i < 4; i++) b += arc(r, th, uI0, float(i), -1.);
    if (uI1.y > .01) for (int i = 0; i < 4; i++) b += arc(r, th, uI1, float(i), -1.);
    c += m * (mix(blue, vec3(1.), .55) * a.x * 1.5 + mix(uAc, blue, .5) * a.y * .55 + (RED + vec3(0., .25, .14) * min(b.x, 1.)) * b.x * 1.6 + RED * b.y * .75);
  }
  c += base * uX.w * .16 * smoothstep(0., .3, o) + RED * (inw(r) * .10 + uX.y * .04 * smoothstep(.0, .4, o));
  return c * mix(.30, 1., C);
}`
});
