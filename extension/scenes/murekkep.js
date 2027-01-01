// Live background "Ink": a landscape that keeps being painted on dark paper.
TSkinLive.add({
  id: 'murekkep', name: 'Living ink', group: 'Japan', color: '#d9c7b8', warp: [.6, .2, .2],
  desc: 'Mountains and mist are painted on dark paper as you watch. Attacks are a broad brush stroke outward, damage splatters red ink.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
// how much ink a splatter leaves at p
float blot(vec2 p, vec4 e) {
  if (e.y < .01) return 0.;
  vec2 o = p - vec2(e.w * (.64 + .12 * e.z), .22 + .52 * fract(e.z * 5.3)); float gr = 1. - exp(-e.x * 7.), R = (.05 + .15 * e.y) * gr, r = length(o);
  if (r > R * 2.7 + .06) return 0.;
  // drops that run together, thrown further the smaller they are
  float m = sq(R * .62) / (r * r + 1e-4);
  for (int i = 0; i < 7; i++) { float fi = float(i), h = h2(vec2(fi + 3., e.z * 97.)), k = h2(vec2(e.z * 61., fi + 8.)); vec2 d = vec2(cos(fi * 2.4 + h * 2.), sin(fi * 2.4 + h * 2.)), c = o - d * R * (.50 + 1.35 * k * k); float al = dot(c, d); c -= d * al * .35 * k; m += sq(R * (.30 - .23 * k)) / (dot(c, c) + 1e-4); }
  m *= .80 + .40 * vn(o * 26. + e.z * 50.);
  float a = smoothstep(.93, 1.07, m) * (.62 + .38 * smoothstep(1.9, 1.05, m)) * (.72 + .45 * vn(o * 30.));
  vec2 g = o * 17., id = floor(g); float h = h2(id + floor(e.z * 99.)), rr = length(fract(g) - .5 - (vec2(h, fract(h * 9.)) - .5) * .5);
  a = max(a, step(.50, h) * smoothstep(.02, -.04, rr - .34 * sq(fract(h * 17.)) * e.y) * smoothstep(R * 2.6, R * 1.1, length((id + .5) / 17.)) * .9);
  // ink running down
  float dx = floor(o.x * 60.), hd = h2(vec2(dx, e.z * 50.)); a = max(a, step(.72, hd) * step(0., o.y) * smoothstep(.34, .2, abs(fract(o.x * 60.) - .5)) * smoothstep(R * (.8 + hd * .9) + .03 * e.x, R * .5, o.y) * step(abs(o.x), R * .7));
  return a * smoothstep(0., .06, e.x) * exp(-sq(e.x / 2.7)) * min(1., e.y * 2.);
}
// a dry brush pulled outward on both sides
float brush(vec2 p, vec4 e) {
  if (e.y < .01) return 0.;
  float sd = p.x < 0. ? -1. : 1., x = abs(p.x) - .27, y = p.y - (.32 + .30 * fract(e.z * 3.7 + (sd > 0. ? .4 : 0.))) + x * x * .55 - x * .16 * (e.z - .3), len = .72 * (1. - exp(-e.x * 3.6)), w = (.028 + .062 * e.y) * (.72 + .28 * smoothstep(0., .07, x)) * smoothstep(-.004, .012, x + (vn(vec2(y * 70., 3.)) - .5) * .022) * (1. - .35 * x);
  if (abs(y) > .11 || x < -.02) return 0.;
  float br = vn(vec2(y * 150. + e.z * 50., x * 3.5)) * .6 + vn(vec2(y * 420., x * 7. + sd)) * .4;
  float a = smoothstep(.006, -.006, abs(y + (br - .5) * .012) - w) * smoothstep(len, len - .05 - .14 * br, x) * step(0., x);
  a *= smoothstep(.16 + .75 * x, .40 + .75 * x, br + .28);
  return a * exp(-sq(e.x / 1.75)) * smoothstep(0., .08, e.x);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float ax = abs(p.x), px = 1.2 / uR.y, sd = p.x < 0. ? -1. : 1., fib = vn(vec2(p.x * 38. + p.y * 9., p.y * 170.)), mott = vn(p * 3.4 + 2.), mist = vn(vec2(p.x * 2.4 - uT * .022, p.y * 8.)), dan = uX.y;
  vec3 paper = vec3(.112, .092, .098) * (.62 + .50 * mott + .12 * fib) * (1. - .25 * smoothstep(.55, 1.05, length(q))), ink = mix(vec3(.80, .74, .70), uAc, .35), c = vec3(0.); float Tr = 1., wob = outw(length(q)) * .008;
  // reeds in thick ink at the sides
  if (p.y > .60 && ax > .34) for (int i = 0; i < 2; i++) { float fi = 1. - float(i), y = 1.02 - p.y, x = (p.x + y * y * ((1.1 + fi * .5) * (.25 * sin(uT * .5 + p.x * 3.) + fi - .5) + uL.y * sd * .9)) * (23. - fi * 7.), id = floor(x), h = h2(vec2(id, fi + 9.)), H = (.10 + .27 * h) * smoothstep(.34, .78, abs(id + .5) / (23. - fi * 7.));
    float m = smoothstep(.03, -.03, abs(x - id - .5 - (h - .5) * .3) - .11 * (1. - y / max(H, .01))) * step(y, H); c += Tr * m * mix(vec3(.030, .024, .028), ink * .62, fi * (.35 + .5 * fib)); Tr *= 1. - m; }
  // four ranges, near to far; each is washed away and painted again in its own time
  for (int i = 0; i < 4; i++) {
    float fi = 3. - float(i), ff = fi * 1.3, cy = uT / (52. + ff * 8.5) + uW * .06 + ff * .37 + .3, n = mod(floor(cy), 61.), f = fract(cy), sh = n * 7.31 + ff * 33.7;
    float x = p.x + wob, dir = mod(n + fi, 2.) < 1. ? x : -x, amp = (.62 - .105 * ff) * mix(.34, 1., smoothstep(.10, .60, ax));
    float pk = n1(x * (2.9 + .5 * ff) + sh, 1.), p2 = 1. - abs(2. * n1(x * 5.3 + sh, 4.) - 1.), h = .70 + .080 * ff - amp * (pk * pk * .80 + .36 * p2 * pk);
    if (p.y < h - amp * .14 - .012) continue;
    h -= amp * (.10 * n1(x * 19. + sh, 7.) + .022 * abs(sin(x * 61. + 4. * pk))); float d = p.y - h; if (d < -.004) continue;
    float show = smoothstep(-.02, .10, f * 3.4 - (dir / 1.8 + .5) - .22 * n1(p.y * 14. + sh, 5.)) * (1. - smoothstep(.80, 1., f)); if (show <= 0.) continue;
    // a full brush along the crest, thinned downward; strokes follow the slope of the rock
    float near = .62 + .19 * fi, lean = (pk - .5) * 1.6, cun = vn(vec2(x * 34. + d * lean * 30. + sh, d * 7. + sh)), wash = exp(-d * (6.5 + fi)), dry = smoothstep(.36, .80, cun * .82 + fib * .20);
    float crest = exp(-max(d, 0.) * 85.) * (.35 + .75 * smoothstep(.25, .7, n1(x * 23. + sh, 3.))), foot = smoothstep(.03, .26, d) * exp(-d * 2.6) * smoothstep(.22, .85, mist * .8 + mott * .25);
    vec3 k = paper * (.42 + .35 * exp(-d * 4.)) + ink * near * (crest * .85 + wash * (.17 + .40 * dry * smoothstep(0., .03, d))) + ink * foot * (.40 - .03 * fi);
    float a = smoothstep(-px, px, d) * show; c += Tr * a * k; Tr *= 1. - a; if (Tr < .02) break;
  }
  if (Tr > .02) {
    vec3 k = paper; vec2 o = p - vec2(-.60, .235); float r = length(o), sr = .108 + .012 * dan;
    // a red sun, one wet touch of the brush
    k += vec3(.46, .040, .030) * exp(-max(0., r - sr) * 9.) * (.26 + .4 * dan);
    if (r < .15) { float w = vn(o * 16. + 5.); r += (w - .5) * .006; k = mix(k, vec3(.90, .095, .060) * (.80 + .30 * smoothstep(sr - .035, sr, r) + .26 * (vn(o * vec2(14., 60.)) - .5) + .4 * dan + .2 * uX.x), smoothstep(.004, -.004, r - sr) * .95); }
    // washed clouds and a second, pale wash near the horizon
    float cl = vn(vec2(p.x * 1.7 - uT * .009, p.y * 7. + p.x)) * .66 + .34 * mist; k += ink * (.20 * smoothstep(.45, .80, cl) * smoothstep(.62, .20, p.y) * (.75 + .3 * fib) + .13 * smoothstep(.15, .60, p.y) * (.4 + .8 * mist));
    // birds
    if (abs(p.y - .15) < .09) for (int i = 0; i < 4; i++) { float fi = float(i); vec2 b = p - vec2(mod(.13 * fi + .02 * sin(fi * 9.) + uT * .0045 + uW * .02, 2.2) - 1.1, .15 + .035 * sin(fi * 4.) + .012 * sin(uT * .2 + fi)); b.x = abs(b.x);
      float fl = .5 + .5 * sin(uT * (1.6 + .2 * fi) + fi * 2.); k = mix(k, ink * .9, smoothstep(.0026, .0008, abs(b.y + b.x * (.35 + .5 * fl) - b.x * b.x * 26.) + .0014 * smoothstep(.0, .02, b.x)) * step(b.x, .019)); }
    c += Tr * k;
  }
  // a great circle around the board for an all clear
  if (uX.w > .01) { float R = length(q * vec2(1., .94)), an = atan(q.y, q.x) / 6.2832 + .5, b = vn(vec2(R * 190., an * 16.)) * .7 + .3 * vn(vec2(R * 500., an * 30.));
    c = mix(c, ink * 1.05, smoothstep(.040, .028, abs(R - .475 + .012 * sin(an * 12.)) + (b - .5) * .01) * smoothstep(.22 + .45 * an, .5 + .45 * an, b + .30) * uX.w); }
  float bs = brush(p, uO0); bs = max(bs, brush(p, uO1)); c = mix(c, ink * (1.0 + .15 * fib), min(1., bs) * .92);
  float bl = max(blot(p, uI0), blot(p, uI1)); c = mix(c, vec3(.70, .028, .032) * (.75 + .45 * fib), min(1., bl) * .95);
  c += vec3(.30, .012, .016) * uL.x * smoothstep(.45, .95, ax) * .55;
  return c * mix(.26, 1., C);
}`
});
