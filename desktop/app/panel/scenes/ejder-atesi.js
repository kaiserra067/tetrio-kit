// Dragons over a burning medieval city
TSkinLive.add({
  id: 'ejder-atesi', name: 'Dragon fire', group: 'War', color: '#ff7a30', warp: [.5, .8, .6],
  desc: 'Dragons beat their wings over a burning medieval city. Attacks make them breathe fire outward, damage brings red smoke and embers.',
  glsl: `
float ed(float d) { return smoothstep(.0016, -.0016, d); }
float cap(vec2 p, vec2 a, vec2 b, float r, float s) { vec2 v = p - a, d = b - a; float h = clamp(dot(v, d) / dot(d, d), 0., 1.); return length(v - d * h) - mix(r, s, h); }
float flame(vec2 z, float s, float t) {
  if (abs(z.x) > 1.1 || z.y < -.05 || z.y > 1.15) return 0.;
  float n = vn(vec2(z.x * 1.8 + s, z.y * 1.9 - t * .9)) * .62 + vn(vec2(z.x * 4.6 + s, z.y * 4.2 - t * 1.7)) * .38, x = z.x + (n - .5) * .7 * z.y;
  return clamp((1. - x * x * 1.25) * (1.05 - z.y) * 1.3 + (n - .56) * 1.9 * (.35 + z.y) - .22, 0., 1.) * smoothstep(-.03, .09, z.y) * smoothstep(1.1, .75, abs(z.x)) * smoothstep(1.15, .8, z.y);
}
vec3 fcol(float v) { return mix(mix(vec3(.55, .07, .01), vec3(1., .36, .06), smoothstep(0., .5, v)), vec3(1., .80, .42), smoothstep(.45, 1., v)) * v; }
// a wing around its shoulder: x distance, y nearest finger bone, z place from wrist to edge
vec3 wing(vec2 v, float t) {
  float f = .60 + .40 * sin(t + v.x * 6.5); v.y = v.y / f; vec2 z = v - vec2(.03, -.17); float r = length(z), k = (atan(z.y, -z.x) + 1.02) / .515, K = clamp(k, 0., 4.7), L = .153 + .104 * K - .02325 * K * K;
  float e = L * (1. - .20 * sin(3.1416 * fract(K))), d = max(r - e, (abs(k - 2.35) - 2.35) * .515 * r) * (.45 + .55 * f);
  float b = abs(fract(min(k, 4.4) + .5) - .5) * .515 * r; b = max(max(b, r - L), (abs(k - 2.2) - 2.35) * .515 * r); b = min(b, cap(v, vec2(0.), vec2(.03, -.17), .010, .004)) * (.45 + .55 * f);
  return vec3(min(d, b - .0045), b, r / L);
}
// roofs of a row of houses: height of the skyline at x
float roofs(float x, float w, float s, float hi) { float k = floor(x / w), h = h2(vec2(k, s)), u = fract(x / w) - .5, n = h2(vec2(k, s + 4.)); return hi - h * w * 1.5 - (n > .82 ? w * 1.1 : 0.) + abs(u) * w * (n > .82 ? 3.2 : n > .3 ? 1.5 : .25); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), up = min(1., uL.z * .6 + uX.w + uX.x * .4), ax = abs(p.x), sd = p.x < 0. ? 0. : 1.;
  vec3 F = mix(uAc, vec3(1., .36, .09), .55); float br = .92 + .08 * sin(t * .8 + p.x * 3.);
  // smoky sky, lit from below
  vec2 cp = vec2(p.x * 1.9 + t * .012, p.y * 3.4 + T * .018); float cl = fb2(cp), lo = smoothstep(.0, .85, p.y), sl = smoothstep(.36, .78, cl);
  vec3 c = mix(vec3(.062, .024, .044), vec3(.27, .085, .046), lo * lo) + F * sl * (.05 + .30 * lo) * br + vec3(.10, .035, .045) * sl * (1. - lo);
  c *= 1. + er * .2 + up * .15;
  // a red moon behind the big dragon
  float md = length(p - vec2(-.52, .245)); c += vec3(.95, .34, .14) * exp(-max(md - .15, 0.) * 6.5) * .15; if (md < .154) c = mix(c, vec3(.62, .24, .11) * (.72 + .5 * smoothstep(.65, .3, vn(p * 17. + 3.))) * (1. - .35 * sl), smoothstep(.1525, .1495, md));
  // far roofs and the haze between
  if (p.y > .55 && p.y < .90) { float h1 = roofs(p.x + 3., .055, 1., .745); c = mix(c, vec3(.120, .040, .032) + F * .06 * smoothstep(.6, .8, p.y), ed(h1 - p.y)); }
  // fire over the city
  float pt = smoothstep(.38, .62, vn(vec2(p.x * 3.6 + 1.7, t * .05))), y0 = .80 - p.y;
  if (y0 > -.16 && y0 < .30 && pt > .01) { float n = vn(vec2(p.x * 11., p.y * 7. + T * .8)) * .6 + vn(vec2(p.x * 25., p.y * 15. + T * 1.5)) * .4, v = clamp((n - .30 - max(y0, -.02) * (3.6 - er * .9 - up * .6)) * 2.1, 0., 1.) * pt; c += fcol(v) * .85 * smoothstep(-.16, 0., y0) * mix(.35, 1., C) + F * pt * exp(-abs(y0) * 9.) * .16; }
  // the dragons, facing outward
  float s = sd < .5 ? 1.06 : .74, cx = sd < .5 ? .44 : .56, wt = T * 1.05 + sd * 2.1, bob = .010 * sin(wt + .9) * s + .008 * sin(t * .37 + sd); vec2 z = (vec2(ax, p.y) - vec2(cx + .012 * sin(t * .23 + sd * 2.), (sd < .5 ? .395 : .275) + bob)) / s;
  float op = smoothstep(0., .5, at), gp = op * .030 + .006; vec2 M = vec2(.240, -.020);
  if (ax > .10 && z.y < .13 && z.y > -.37 && z.x < .28 && z.x > -.33) {
    vec3 L = F * (.9 + er * .25) * br;
    // far wing, body, near wing
    vec3 w = z.y < .06 && z.x > -.31 && z.x < .14 ? wing((z - vec2(.045, -.045)) * vec2(1.08, 1.05), wt - .25) : vec3(1.); if (w.x < .004) c = mix(c, vec3(.045, .016, .020) + L * (.05 + .13 * w.z) * smoothstep(.0, .012, w.y), ed(w.x * s));
    if (z.y > -.14) { float d = cap(z, vec2(-.07, 0.), vec2(.055, -.02), .032, .042); float nk = .010 * sin(t * .6 + sd);
    d = min(d, cap(z, vec2(.06, -.025), vec2(.115, -.070 + nk), .035, .024)); d = min(d, cap(z, vec2(.115, -.070 + nk), vec2(.175, -.062), .024, .018)); d = min(d, cap(z, vec2(.178, -.060), vec2(.205, -.048), .021, .016));
    d = min(d, cap(z, vec2(.205, -.050), vec2(.252, -.034), .0135, .0065)); d = min(d, cap(z, vec2(.192, -.040), vec2(.238, -.018 + gp), .010, .004));
    d = min(d, cap(z, vec2(.178, -.075), vec2(.122, -.112), .008, .001)); d = min(d, cap(z, vec2(.190, -.070), vec2(.150, -.118), .006, .001)); d = min(d, cap(z, vec2(.17, -.045), vec2(.150, -.022), .006, .001));
    float tw = .018 * sin(t * .7 + sd * 2.); d = min(d, cap(z, vec2(-.07, 0.), vec2(-.155, .045), .031, .017)); d = min(d, cap(z, vec2(-.155, .045), vec2(-.235, .040 + tw), .017, .008)); d = min(d, cap(z, vec2(-.235, .040 + tw), vec2(-.30, .005 + tw * 2.), .008, .002));
    vec2 tp = z - vec2(-.305, .001 + tw * 2.); d = min(d, max(abs(tp.x * .75 + tp.y * .66) * 1.3 + abs(tp.y * .75 - tp.x * .66) * .7 - .020, -.02));
    d = min(d, cap(z, vec2(.045, .015), vec2(.040, .062), .020, .010)); d = min(d, cap(z, vec2(.040, .062), vec2(.068, .088), .009, .004)); d = min(d, cap(z, vec2(-.050, .012), vec2(-.080, .055), .026, .011)); d = min(d, cap(z, vec2(-.080, .055), vec2(-.050, .088), .010, .004));
    // back spikes
    float bx = clamp(z.x, -.20, .10), by = -.034 - .25 * max(bx, 0.) + .55 * sq(min(bx + .05, 0.)) * 6.; d = min(d, max(abs(z.x + .05) - .15, by - .013 + abs(fract(z.x * 34.) - .5) * .030 - z.y) + step(by + .012, z.y));
    if (d < .004) { float sc = vn(z * vec2(120., 150.)), be = smoothstep(-.020, .045, z.y + .22 * max(z.x, 0.)); vec3 b = vec3(.062, .022, .028) * (.75 + .45 * sc) + L * (.05 + .34 * be) * (.7 + .4 * sc) + L * smoothstep(-.010, 0., d) * smoothstep(-.03, .05, z.y + .4 * z.x) * .30;
      b = mix(b, vec3(1., .80, .30), ed((length((z - vec2(.205, -.056)) * vec2(1., 1.6)) - .0050) * s)); c = mix(c, b, ed(d * s)); } }
    c += vec3(1., .5, .12) * exp(-length(z - vec2(.205, -.056)) * 90.) * .5;
    w = z.y < .06 && z.x > -.29 && z.x < .12 ? wing(z - vec2(.015, -.030), wt) : vec3(1.); if (w.x < .004) { float vv = vn(vec2(z.x * 60. + z.y * 20., z.y * 34.)); vec3 m = vec3(.075, .022, .024) + L * (.05 + .26 * w.z * w.z) * (.6 + .6 * vv); m *= .45 + .55 * smoothstep(.002, .022, w.y); m += L * .30 * smoothstep(.0048, .0020, w.y); c = mix(c, m, ed(w.x * s)); }
  }
  // breath
  vec2 m = z - M; c += F * exp(-length(m) * 26.) * (.10 + .9 * op);
  if (op > .01) { vec2 dr = normalize(vec2(.42, .90)); float u = dot(m, dr), v = dot(m, vec2(-dr.y, dr.x)), len = .52 * smoothstep(0., .8, uO0.x + .15);
    if (u > 0. && u < .62) { float hw = .010 + u * .27, n = vn(vec2(u * 9. - T * 2.6, v / hw * 1.4)) * .6 + vn(vec2(u * 21. - T * 4.2, v / hw * 2.6 + 3.)) * .4, f = clamp((1. - sq(v / hw)) * .95 + (n - .52) * 2.3 * (.35 + u * 1.6) - smoothstep(len * .45, len * 1.1, u) * 1.25, 0., 1.) * smoothstep(0., .02, u); c = mix(c, vec3(0.), f * .4 * op) + fcol(f) * op; }
    c += F * op * exp(-length(m - dr * .28) * 4.) * .22; }
  // burning roofs and spires, behind the houses
  float bb = 1. + er * .35 + up * .2;
  if (p.x > .40 || p.x < -.28) {
    vec4 fp = p.x > .61 ? vec4(.695, .66, .050, .20) : p.x > 0. ? vec4(.505, .60, .062, .26) : p.x < -.655 ? vec4(-.78, .96, .10, .32) : p.x < -.46 ? vec4(-.57, .94, .060, .22) : vec4(-.37, .96, .050, .20);
    c += fcol(flame(vec2((p.x - fp.x) / fp.z, (fp.y - p.y) / (fp.w * (bb + op * .4 * step(p.x, 0.)))), fp.x * 20. + 30., T)); }
  // near houses; a cathedral on the right
  float h2r = p.y > .60 ? roofs(p.x + 7., .092, 3., .905 - .035 * smoothstep(.2, .8, ax)) : 2., d2 = h2r - p.y;
  if (p.x > .44 && p.x < .76 && p.y > .36) {
    vec2 o = p - vec2(.60, .0); float a = abs(o.x) - .092, spy = o.x < 0. ? .50 : .56, g = max(abs(a) - .034, spy + .035 - p.y); g = min(g, max(abs(a) * 2.9 - (p.y - spy + .105), p.y - spy - .045)); g = min(g, max(abs(abs(a) - .034) - .0055, spy - p.y)); g = min(g, max(abs(o.x) - .066, .655 + abs(o.x) * 1.1 - p.y));
    if (g < .004) { float st = vn(p * vec2(50., 70.)); vec3 b = vec3(.062, .026, .030) * (.7 + .6 * st) + F * (.04 + .10 * smoothstep(.55, .95, p.y)) * (.6 + .7 * st) + F * smoothstep(-.006, 0., g) * .10;
      vec2 r = p - vec2(.60, .765); float l = length(r), wn = max(l - .030, .0024 - abs(sin(atan(r.y, r.x) * 4.)) * l * .5); wn = max(wn, .0022 - abs(l - .016));
      vec2 l1 = vec2(abs(a) - .012, mod(p.y - spy - .075, .095) - .036); wn = min(wn, max(max(length(vec2(l1.x, min(l1.y, 0.))) - .0065, l1.y - .026), spy + .06 - p.y)); vec2 dq = p - vec2(.60, .86); wn = min(wn, length(vec2(dq.x, min(dq.y, 0.))) - .022);
      b = mix(b, mix(vec3(1., .46, .12), vec3(1., .76, .36), st) * .85 * br, ed(wn)); c = mix(c, b, ed(g)); }
  }
  if (d2 < .004) { float x = (p.x + 7.) / .092, k = floor(x); float ev = .905 - .035 * smoothstep(.2, .8, abs((k + .5) * .092 - 7.)) - h2(vec2(k, 3.)) * .138; vec2 g = vec2(fract(x) * 3., (p.y - ev - .03) * 22.), gi = floor(g), gf = abs(fract(g) - .5); float rf = smoothstep(.026, .024, p.y - h2r), n = vn(p * vec2(70., 40.));
    vec3 b = vec3(.040, .017, .022) * (.7 + .6 * n) + F * (.02 + .05 * n) * smoothstep(1., .85, p.y); b = mix(b, vec3(.026, .012, .018) + F * .16 * smoothstep(.010, .0, -d2) , rf);
    float on = step(.52, h2(gi + vec2(k * 7., 2.))) * step(.034, p.y - h2r) * smoothstep(.30, .22, gf.x) * smoothstep(.36, .28, gf.y); b += vec3(1., .50, .16) * on * (.38 + .22 * sin(t * .9 + k * 5. + gi.y)) * step(-.5, gi.y); c = mix(c, b, ed(d2)); }
  // embers
  vec2 e = vec2(p.x * 12. + sin(p.y * 6. + t * .35) * .6, p.y * 12. + T * .6), id = floor(e); float he = h2(id); if (he > .74 - up * .25 - er * .22) { float l = length(fract(e) - .25 - .5 * vec2(h2(id + 3.), h2(id + 7.))); c += F * (exp(-l * 22.) * 1.3 + smoothstep(.055, .02, l)) * (.38 + .34 * sin(t * 1.2 + he * 60.)) * smoothstep(.02, .5, p.y) * smoothstep(.14, .5, ax); }
  float r = length(q); c += RED * inw(r) * .26 * C * (.4 + cl) + F * outw(r) * .09;
  c = mix(c, vec3(.17, .020, .016) * (.35 + cl), er * .45 * smoothstep(.35, .95, ax + (cl - .5) * .9));
  return c * mix(.36, 1., C);
}`
});
