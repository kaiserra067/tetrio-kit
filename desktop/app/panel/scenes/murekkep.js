// Live background "Ink": a landscape that keeps being painted on dark paper.
TSkinLive.add({
  id: 'murekkep', name: 'Living ink', group: 'Japan', color: '#d9c7b8', warp: [.6, .2, .2],
  desc: 'Mountains and mist are painted on dark paper as you watch. Attacks are a broad brush stroke outward, damage splatters red ink.',
  glsl: `
// how much ink a splatter leaves at p
float blot(vec2 p, vec4 e) {
  if (e.y < .01) return 0.;
  vec2 o = p - vec2(e.w * (.64 + .12 * e.z), .22 + .52 * fract(e.z * 5.3)); float gr = 1. - exp(-e.x * 7.), R = (.05 + .15 * e.y) * gr, r = length(o);
  if (r > R * 2.7 + .06) return 0.;
  // drops that run together, thrown further the smaller they are
  float m = sq(R * .62) / (r * r + 1e-4);
  for (int i = 0; i < 9; i++) { float fi = float(i), h = h2(vec2(fi + 3., e.z * 97.)), k = h2(vec2(e.z * 61., fi + 8.)); vec2 d = vec2(cos(fi * 2.4 + h * 2.), sin(fi * 2.4 + h * 2.)), c = o - d * R * (.50 + 1.35 * k * k); float al = dot(c, d); c -= d * al * .35 * k; m += sq(R * (.30 - .23 * k)) / (dot(c, c) + 1e-4); }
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
  float ax = abs(p.x), fib = vn(p * vec2(210., 34.)) * .5 + vn(p * vec2(27., 260.)) * .5, mott = fb2(p * 3.1 + 2.);
  vec3 paper = vec3(.052, .040, .050) * (.72 + .38 * mott + .26 * fib), ink = mix(vec3(.66, .60, .60), uAc, .30), c = paper;
  // a red sun, one wet touch of the brush
  vec2 o = p - vec2(-.60, .235); float r = length(o), sr = .104 + .012 * uX.y;
  if (r < .15) {
    r += (vn(o * 16. + 5.) - .5) * .005 + (vn(o * 60.) - .5) * .003;
    float su = smoothstep(.004, -.004, r - sr) * (.60 + .30 * smoothstep(sr - .035, sr, r) + .30 * vn(o * vec2(14., 60.)));
    c = mix(c, vec3(.84, .065, .050) * (.88 + .5 * uX.y + .25 * uX.x), su * .9);
  }
  c += vec3(.42, .025, .025) * exp(-max(0., r - sr) * 13.) * (.16 + .4 * uX.y);
  // washed clouds
  if (p.y < .62) { float cl = fb(vec2(p.x * 1.6 - uT * .009, p.y * 6. + p.x)); c += ink * .13 * smoothstep(.46, .78, cl) * smoothstep(.62, .20, p.y) * (.6 + .6 * fib); }
  // birds
  if (abs(p.y - .15) < .09) for (int i = 0; i < 4; i++) { float fi = float(i); vec2 b = p - vec2(mod(.13 * fi + .02 * sin(fi * 9.) + uT * .0045 + uW * .02, 2.2) - 1.1, .15 + .035 * sin(fi * 4.) + .012 * sin(uT * .2 + fi)); b.x = abs(b.x);
    float fl = .5 + .5 * sin(uT * (2. + .2 * fi) + fi * 2.); c = mix(c, ink * .8, smoothstep(.0022, .0006, abs(b.y + b.x * (.35 + .5 * fl) - b.x * b.x * 26.) + .0014 * smoothstep(.0, .02, b.x)) * step(b.x, .019)); }
  float wob = outw(length(q)) * .010;
  for (int i = 0; i < 4; i++) {
    float fi = float(i) * 1.3, cy = uT / (52. + fi * 8.5) + uW * .06 + fi * .37 + .3, n = mod(floor(cy), 61.), f = fract(cy), sd = n * 7.31 + fi * 33.7;
    float x = p.x + wob, dir = mod(n + float(i), 2.) < 1. ? x : -x, amp = (.62 - .105 * fi) * mix(.34, 1., smoothstep(.10, .60, ax));
    float pk = vn(vec2(x * (2.9 + .5 * fi) + sd, 1.)), p2 = 1. - abs(2. * vn(vec2(x * 5.3 + sd, 4.)) - 1.), h = .70 + .080 * fi - amp * (pk * pk * .80 + .36 * p2 * pk);
    if (p.y < h - amp * .14 - .012) continue;
    h -= amp * (.10 * vn(vec2(x * 19. + sd, 7.)) + .040 * vn(vec2(x * 53. + sd, 2.)));
    if (p.y < h - .012) continue;
    float show = smoothstep(-.02, .10, f * 3.4 - (dir / 1.8 + .5) - .22 * vn(vec2(p.y * 14. + sd, x * 5.))) * (1. - smoothstep(.80, 1., f)), d = p.y - h;
    if (show <= 0.) continue;
    float on = smoothstep(-.0025, .0025, d), near = .74 + .18 * fi;
    float cun = vn(vec2(x * 52. + sd + .9 * sin(x * 31. + d * 24. + sd), d * 11. + sd)) * .65 + .35 * vn(vec2(x * 130., d * 26. + sd)), wash = exp(-d * (8. - fi * .6));
    float stroke = d > .012 ? 0. : smoothstep(.0015 + .008 * vn(vec2(x * 11., sd)), .0, abs(d - .002)) * smoothstep(.20, .5, vn(vec2(x * 38. + sd, 3.)) + .12);
    c = mix(c, paper * (.55 + .25 * wash), on * show * (.30 + .62 * exp(-d * 4.5)));
    c += ink * show * on * near * (wash * (.13 + .34 * smoothstep(.38, .80, cun) * smoothstep(.0, .02, d) + .10 * fib) + stroke * .55);
    if (d > .05) c += ink * show * .17 * smoothstep(.05, .24, d) * exp(-d * 3.6) * smoothstep(.25, .8, vn(vec2(x * 2.6 - uT * .03 + sd, p.y * 11.))); // mist at the foot
  }
  // reeds in thick ink at the sides
  if (p.y > .60) for (int i = 0; i < 2; i++) { float fi = float(i), y = 1.02 - p.y, x = (p.x + (y * y * (1.1 + fi * .5) * (.25 * sin(uT * .5 + p.x * 3.) + (fi - .5)) + uL.y * y * y * sign(p.x) * .9)) * (23. - fi * 7.), id = floor(x), h = h2(vec2(id, fi + 9.)), H = (.10 + .27 * h) * smoothstep(.34, .78, abs(id + .5) / (23. - fi * 7.));
    c = mix(c, ink * (.16 + .40 * fi * vn(vec2(id, y * 60.))), smoothstep(.03, -.03, abs(fract(x) - .5 - (h - .5) * .3) - .11 * (1. - y / max(H, .01))) * step(y, H)); }
  // a great circle around the board for an all clear
  if (uX.w > .01) { float R = length(q * vec2(1., .94)), an = atan(q.y, q.x) / 6.2832 + .5, b = vn(vec2(R * 190., an * 16.)) * .7 + .3 * vn(vec2(R * 500., an * 30.));
    c = mix(c, ink * 1.05, smoothstep(.040, .028, abs(R - .475 + .012 * sin(an * 12.)) + (b - .5) * .01) * smoothstep(.22 + .45 * an, .5 + .45 * an, b + .30) * uX.w); }
  float bs = brush(p, uO0); bs = max(bs, brush(p, uO1)); c = mix(c, ink * (1.0 + .15 * fib), min(1., bs) * .92);
  float bl = max(blot(p, uI0), blot(p, uI1)); c = mix(c, vec3(.70, .028, .032) * (.75 + .45 * fib), min(1., bl) * .95);
  c += vec3(.30, .012, .016) * uL.x * smoothstep(.45, .95, ax) * .55;
  c *= 1. - .30 * smoothstep(.55, 1.05, length(q));
  return c * mix(.38, 1., C);
}`
});
