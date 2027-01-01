// A castle under siege at night
TSkinLive.add({
  id: 'kusatma', name: 'Castle siege', group: 'War', color: '#ff9a4a', warp: [.6, .9, .7],
  desc: 'A burning castle under siege at night. Attacks hurl fireballs across the sky, damage feeds the fires and rolls red smoke in, combos raise sparks.',
  glsl: `
float ed(float d) { return smoothstep(.0016, -.0016, d); }
float seg(vec2 p, vec2 a, vec2 b, float r) { vec2 v = p - a, d = b - a; return length(v - d * clamp(dot(v, d) / dot(d, d), 0., 1.)) - r; }
float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return max(d.x, d.y); }
// z.x -1..1 across, z.y 0 foot .. 1 tip
float flame(vec2 z, float s, float t) {
  if (abs(z.x) > 1.1 || z.y < -.05 || z.y > 1.15) return 0.;
  float n = vn(vec2(z.x * 1.8 + s, z.y * 1.9 - t * .9)) * .62 + vn(vec2(z.x * 4.6 + s, z.y * 4.2 - t * 1.7)) * .38, x = z.x + (n - .5) * .7 * z.y;
  return clamp((1. - x * x * 1.25) * (1.05 - z.y) * 1.3 + (n - .56) * 1.9 * (.35 + z.y) - .22, 0., 1.) * smoothstep(-.03, .09, z.y) * smoothstep(1.1, .75, abs(z.x)) * smoothstep(1.15, .8, z.y);
}
vec3 fcol(float v) { return mix(mix(vec3(.55, .07, .01), vec3(1., .36, .06), smoothstep(0., .5, v)), vec3(1., .80, .42), smoothstep(.45, 1., v)) * v; }
// a tower: wall, wider head with battlements; S: place across it, for the round shading
void tow(vec2 p, float x, float w, float y, inout float D, inout float S) { float a = p.x - x, c = y - .016 * step(.5, fract(a / w * 2.75 + .25)); float d = min(max(abs(a) - w, y + .03 - p.y), max(abs(a) - w * 1.2, max(c - p.y, p.y - y - .042))); if (d < .0016) S = a / w + step(p.y, y + .042) * step(abs(p.y - y - .036), .006) * 9.; D = min(D, d); }
// a fireball on its way: x0 start, l length, h height of the arc, k 0..1
vec3 ball(vec2 p, float x0, float l, float y0, float h, float k, float r) {
  float u = (p.x - x0) / l, y = y0 - h * 4. * u * (1. - u) - .10 * u; vec2 b = vec2(x0 + l * k, y0 - h * 4. * k * (1. - k) - .10 * k);
  float bk = (k - u) * abs(l), f = smoothstep(0., .12, k) * smoothstep(1., .86, k), d = length(p - b); vec3 c = vec3(1., .42, .10) * exp(-d * 26. / r) * .34 + vec3(1., .85, .55) * smoothstep(.011 * r, .005 * r, d);
  float w = (.007 + bk * .055) * r; if (bk > 0. && bk < .42 && u > 0. && abs(p.y - y) < w * 2.4) { float n = vn(vec2(bk * 34. - uT * 1.4, (p.y - y) / w * 1.3)); c += smoothstep(0., .09, u) * vec3(1., .34, .07) * exp(-sq((p.y - y) / w)) * exp(-bk * 9.) * (.30 + n * .9); }
  return c * f;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), up = min(1., uL.z * .6 + uX.w + uX.x * .4), ax = abs(p.x);
  vec3 F = mix(uAc, vec3(1., .40, .12), .55); float br = .92 + .08 * sin(t * .9) + .05 * sin(t * 2.1);
  // sky, lit by the burning castle
  vec2 cp = vec2(p.x * 2.1 - t * .010, p.y * 5.2 + p.x * .4); float cl = fb2(cp) * .82 + .12 * vn(cp * 5.3), hz = smoothstep(.0, .78, p.y), g = exp(-length((p - vec2(.62, .42)) * vec2(1., 1.3)) * 2.3);
  vec3 c = mix(vec3(.018, .036, .092), vec3(.100, .125, .190), hz) + vec3(.095, .130, .195) * smoothstep(.40, .78, cl) * (1. - hz * .45);
  c += F * g * (.18 + .42 * smoothstep(.35, .8, cl)) * br * (.72 + er * .5 + up * .2);
  vec2 sg = p * 42., si = floor(sg); float sh = h2(si); if (sh > .93) c += vec3(.8, .85, 1.) * smoothstep(.10, 0., length(fract(sg) - .5)) * .4 * smoothstep(.55, .35, cl) * smoothstep(.5, .1, p.y);
  // moon in the haze behind the camp
  float md = length(p - vec2(-.44, .24)); c += vec3(.55, .68, .95) * (exp(-md * 5.) * .16 + exp(-md * 1.9) * .10) * (.6 + cl * .8); c = mix(c, vec3(.80, .86, 1.) * (.62 - .16 * smoothstep(.4, .7, vn(p * 22.))), smoothstep(.0535, .050, md) * (1. - .55 * smoothstep(.45, .75, cl)));
  // smoke off the keep, drifting to the left
  float ri = .40 - p.y, sx = p.x - .66 + max(ri, 0.) * .85;
  if (ri > -.06 && abs(sx) < .42) { float n = fb2(vec2(sx * 6. - t * .02, p.y * 6. + T * .10)), s = smoothstep(.95, .25, abs(sx) / (.07 + max(ri, 0.) * .55) + (n - .5) * 1.5) * smoothstep(-.06, .04, ri);
    c = mix(c, vec3(.020, .018, .030) + mix(F, RED, er * .7) * (.30 * exp(-max(ri, 0.) * 5.) + .05 + er * .10) * (.3 + n), s * .85); }
  // hills
  float h1 = .70 - .05 * sin(p.x * 3.1 + 1.) + .03 * (vn(vec2(p.x * 9., 2.)) - .5); c = mix(c, vec3(.034, .052, .088) + F * .08 * g, ed(h1 - p.y));
  // fireballs
  for (int i = 0; i < 3; i++) { float f = float(i), k = fract(T * .034 + f * .37), r = h2(vec2(f, floor(T * .034 + f * .37))); c += ball(p, -.78 + r * .14, 1.36, .56, .30 + .16 * r, k, .8 + .3 * r); }
  if (uO0.x < 3. && uO0.y > .01) c += (p.x < 0. ? ball(p, -.60, -.7, .52, .24, uO0.x * .55, 1.2) : ball(p, .30, .78, .44, .24, uO0.x * .50, 1.2)) * uO0.y;
  // the castle
  if (p.x > .27) {
    float d = 1., S = 0., cr = .012 * step(.5, fract(p.x * 32.)); tow(p, .725, .034, .36, d, S); vec2 rf = p - vec2(.725, .235); float rd = max(abs(rf.x) * 2.6 - rf.y, rf.y - .122); if (rd < .0) S = rf.x * 2.6 / max(rf.y, .01) * .9; d = min(d, rd);
    tow(p, .635, .058, .27, d, S); tow(p, .815, .048, .40, d, S); tow(p, .47, .040, .47, d, S);
    float wl = min(max(abs(p.x - .70) - .27, .585 - cr - p.y), max(abs(p.x - .39) - .10, .655 - cr - p.y)); if (wl < 0.) S = .2 + step(.585 + .03, p.y) * .2 + 9. * step(abs(p.y - (p.x > .43 ? .60 : .67)), .003); d = min(d, wl);
    float hl = .775 - .06 * smoothstep(.25, .62, p.x) + .022 * vn(vec2(p.x * 24., 5.));
    if (d < .004) {
      vec2 bk = vec2(p.x * 44., p.y * 62.); bk.x += .5 * mod(floor(bk.y), 2.); float hb = h2(floor(bk)), mo = smoothstep(.02, .14, min(fract(bk.x), fract(bk.y)));
      vec3 w = vec3(.105, .122, .172) * (.80 + .28 * hb) * (.76 + .24 * mo) * (1.15 - .6 * smoothstep(.3, .8, p.y)); if (S > 4.) { S -= 9.; w *= .35; } float rn = .28 + .85 * sqrt(max(0., 1. - sq(clamp(S + .35, -1., 1.)))); w *= rn;
      float lt = exp(-length(p - vec2(.635, .25)) * 9.) + .9 * exp(-length(p - vec2(.47, .45)) * 12.) + .9 * exp(-length(p - vec2(.83, .38)) * 11.) + .9 * exp(-length(p - vec2(.555, .70)) * 11.);
      w += F * lt * (.30 + .26 * hb) * (.35 + .65 * rn) * mix(.6, 1., mo) * (.8 + er * .4) * br;
      // narrow windows, the gate
      vec2 wn = vec2(p.x - .635, mod(p.y - .335, .085) - .03); float wa = max(abs(abs(wn.x) - .026) - .0052, abs(wn.y) - .013); wa = max(wa, max(.33 - p.y, p.y - .57));
      vec2 w2 = vec2(p.x - .47, p.y - .545); wa = min(wa, max(abs(w2.x) - .0055, abs(w2.y) - .014)); w2 = vec2(p.x - .815, p.y - .49); wa = min(wa, max(abs(w2.x) - .0055, abs(w2.y) - .014));
      w = mix(w, vec3(1., .66, .28) * .8 * br, ed(wa));
      vec2 ga = p - vec2(.555, .70); float gd = max(length(vec2(ga.x, min(ga.y, 0.))) - .036, ga.y - .09); w = mix(w, vec3(.03, .014, .012) + F * .5 * smoothstep(-.03, .07, ga.y) * br, ed(gd));
      c = mix(c, w, ed(d));
    }
    float b = 1. + er * .35 + up * .15;
    vec4 fp = p.y > .60 ? vec4(.555, .775, .032, .12) : p.x < .535 ? vec4(.47, .462, .036, .11) : p.x < .745 ? vec4(.62, .262, .060, .17) : vec4(.83, .392, .046, .13);
    c += fcol(flame(vec2((p.x - fp.x) / fp.z, (fp.y - p.y) / (fp.w * b)), fp.x * 20., T)) * .97;
    if (p.y > hl) { float n = vn(p * vec2(30., 44.)); c = vec3(.020, .021, .030) * (.6 + n) + F * exp(-(p.y - hl) * 26.) * (.05 + .16 * n) * exp(-sq((p.x - .58) * 3.6)); }
  }
  // siege engine and camp on the left
  float gl = .815 + .02 * sin(p.x * 7.) + .012 * vn(vec2(p.x * 30., 1.)); vec3 ink = vec3(.020, .015, .020);
  vec2 cf = p - vec2(-.36, .845); float cg = exp(-length(cf) * 7.); c += F * cg * .30 * br;
  if (p.x < -.18 && p.y < .90) {
    if (p.y > .16) { float sw = at * smoothstep(0., .4, uO0.x) * exp(-uO0.x * .7) * 1.5 + .035 * sin(t * .5), d; vec2 P = vec2(-.60, .53), a = P + vec2(-.30, -.27) * rot(-sw), b = P - (a - P) * .34;
    d = min(seg(p, a, b, .0075 + .006 * smoothstep(.40, .0, length(p - P))), seg(p, vec2(-.72, .85), P, .009)); d = min(d, seg(p, vec2(-.48, .85), P, .009)); d = min(d, seg(p, vec2(-.76, .845), vec2(-.44, .845), .011)); d = min(d, seg(p, vec2(-.665, .70), vec2(-.535, .70), .006)); d = min(d, length(p - P) - .017);
    d = min(d, box(p, b + vec2(0., .045), vec2(.040, .036))); d = min(d, seg(p, a, a + vec2(-.03 - sw * .04, .10), .0025));
    if (p.y > .80) for (int i = 0; i < 2; i++) { vec2 w = p - vec2(i == 0 ? -.735 : -.465, .845); float r = length(w), k = abs(mod(atan(w.y, w.x) + .39, .785) - .39) * r; d = min(d, min(abs(r - .036) - .0055, max(k - .003, r - .036))); }
    if (d < .002) c = mix(c, vec3(.150, .092, .066) * (.6 + .7 * vn(p * vec2(60., 20.))) * (1. + smoothstep(.0, -.008, d)) * .62 + F * (.05 + .55 * smoothstep(.45, .85, p.y) * cg + .06 * smoothstep(-.60, -.45, p.x)), ed(d)); }
    // banners
    for (int i = 0; i < 2; i++) { float f = float(i), X = i == 0 ? -.835 : -.335, Y = i == 0 ? .44 : .56, s = i == 0 ? 1. : .8; vec2 z = (p - vec2(X, Y)) / s;
      if (z.x > -.02 && z.x < .17 && z.y > -.05) { float wv = .012 * sin(z.x * 34. - T * 1.5 + f) * smoothstep(0., .06, z.x), y = z.y - wv - .01, l = .125 - .035 * step(.5, fract(y * 16.)) * smoothstep(.0, .125, z.x);
        float bd = max(max(-y, y - .125), z.x - l); vec3 bc = mix(vec3(.30, .035, .035), uAc * .4, .15) * (.55 + .6 * smoothstep(-.012, .012, wv + .006)) + F * up * .10; bc += vec3(.45, .28, .10) * ed(abs(length(vec2(z.x - .055, y - .062)) - .026) - .004); c = mix(c, bc, ed(bd * s)); }
      c = mix(c, ink + F * .10, ed(seg(z, vec2(0., -.035), vec2(0., .5), .0035) * s)); }
    // camp fire
    c += fcol(flame(vec2(cf.x / .028, -cf.y / .085), 21., T)) * .9;
  }
  if (p.y > gl) { float n = vn(p * vec2(26., 50.)); c = vec3(.038, .042, .062) * (.6 + n) * smoothstep(1.12, .84, p.y) + F * exp(-(p.y - gl) * 9.) * (.10 + .16 * n) * (exp(-sq((p.x + .38) * 3.)) + .9 * exp(-sq((p.x - .56) * 2.6))); }
  // the army: two rows of heads and spears
  if (p.y > .79 && ax > .20) for (int i = 0; i < 2; i++) {
    float f = float(i), s = 1. + f * .45, x = p.x / (.034 * s) + f * 7.3, k = floor(x), h = h2(vec2(k, f)), Y = .905 + f * .075 - .022 * h + .003 * sin(t * .8 + h * 20.); vec2 z = vec2((fract(x) - .5 + (h - .5) * .3) * .034 * s, p.y - Y);
    float d = length(z) - .0088 * s; d = min(d, max(abs(z.x) - (.0165 - .006 * smoothstep(.03, .008, z.y)) * s, .010 * s - z.y)); if (h > .38) d = min(d, max(abs(z.x - .0115 * s) - .0016 * s * (1. + 1.6 * smoothstep(.0, .012, z.y + .080 * s) * step(z.y, -.064 * s)), max(-z.y - .080 * s, -.2)));
    c = mix(c, vec3(.010, .010, .018) + F * smoothstep(-.006, .0, d) * smoothstep(-.002, .005, (p.x > (p.x < 0. ? -.36 : .55) ? -z.x : z.x) - (z.y + .004) * .3) * .55 * (1. - f * .3) * smoothstep(1., .3, abs(p.x - (p.x < 0. ? -.36 : .55)) * 2.), ed(d) * smoothstep(.20, .34, ax)); }
  // sparks and smoke of the waves
  vec2 e = vec2(p.x * 13. + sin(p.y * 7. + t * .4) * .5, p.y * 13. + T * .55), id = floor(e); float he = h2(id); if (he > .80 - up * .25 - er * .15) { float l = length(fract(e) - .25 - .5 * vec2(h2(id + 3.), h2(id + 7.))); c += F * (exp(-l * 24.) * 1.4 + smoothstep(.05, .02, l)) * (.35 + .35 * sin(t * 1.3 + he * 60.)) * smoothstep(.05, .5, p.y) * smoothstep(.16, .5, ax); }
  float r = length(q), I = inw(r); c += RED * I * .26 * C * (.4 + cl) + F * outw(r) * .10;
  c = mix(c, vec3(.13, .022, .018) * (.4 + cl), er * .42 * smoothstep(.35, .95, ax + (cl - .5) * .8));
  return c * mix(.40, 1., C);
}`
});
