// Live background "Lantern river": paper lanterns rising over a river at night.
TSkinLive.add({
  id: 'fener', name: 'Lantern river', group: 'Japan', color: '#ffa64d', warp: [.9, 2.4, .9],
  desc: 'Hundreds of paper lanterns rise over a river at night. Combos release more, attacks push them outward, damage brings gusts and embers.',
  glsl: `
// one depth layer of lanterns
vec3 lamps(vec2 p, float s, float fi, float sd, float thin, float soft) {
  float v = .055 + .012 * fi; vec2 g = vec2(abs(p.x) * s - uT * .012 - uW * .34, p.y * s + uT * v + uW * .10), id = floor(g); id.x += sd * 41.;
  float off = h2(vec2(id.x, fi + 3.)); g.y += off; id.y = floor(g.y); vec2 f = fract(g) - .5;
  float h = h2(id + fi * 13.), on = smoothstep(thin, thin + .06, h); if (on <= 0.) return vec3(0.); float k = h2(id + fi * 29. + 5.);
  f -= vec2((k - .5) * .34 + .05 * sin(uT * .35 + h * 60.), (fract(k * 7.) - .5) * .22);
  f = rot(.10 * sin(uT * .5 + k * 40.) + (uL.y * .35 - uL.x * .30) * (.6 + .6 * k)) * f;
  float z = .86 + .4 * k, bx = max(abs(f.x), abs(f.y)); if (bx > .45) return vec3(0.); f /= z;
  float w = .105 - .16 * (f.y + .02) * step(0., f.y) * .5 - .045 * smoothstep(-.08, -.14, f.y), d = max(abs(f.x) - w, abs(f.y) - .135), e = soft + 1.5 * s / uR.y;
  float m = smoothstep(e, -e, d - .004), gl = length(f * vec2(1., .85));
  vec3 a = mix(vec3(1., .40, .12), vec3(1., .62, .26), fract(k * 3.3)); a = mix(a, uAc, .22); a = mix(a, vec3(1., .13, .06), min(.66, uL.x * .58 + uX.y * .4));
  float hot = exp(-sq((f.y - .10) / .11) - sq(f.x / .10)), rib = .90 + .10 * smoothstep(.10, .25, abs(fract(f.y * 22.) - .5));
  float edge = smoothstep(.45, 0., bx); // the glow ends before the cell does
  vec3 c = a * m * (.38 + .55 * smoothstep(-.14, .14, f.y)) * rib + vec3(1., .80, .48) * m * hot * .55 - a * m * .25 * smoothstep(.012, .0, abs(f.y - .128));
  return (c + a * (.34 * exp(-gl * 9.) + .07) * edge * (1. - m)) * on * (.85 + .15 * sin(uT * (1.3 + k) + h * 50.));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.4 / uR.y, hz = .745, D = max(0., p.y - hz), sd = p.x < 0. ? 0. : 1., ax = abs(p.x); vec2 s = p; float W = inw(length(q)), O = outw(length(q));
  if (D > 0.) { float z = .05 / (D + .03), n = vn(vec2(p.x * z * 14. + uT * .1, z * 34. + uT * .5)) - .5; s = vec2(p.x + n * (.012 + D * .13) * (1. + W * 4. + uL.x), hz - D * 1.9 + n * .03); }
  float v = clamp(s.y / hz, 0., 1.);
  vec3 c = mix(vec3(.010, .010, .034), vec3(.075, .032, .085), v * v); c = mix(c, vec3(.17, .018, .035), min(.8, uL.x * .7) * v);
  c += vec3(.26, .09, .045) * exp(-(hz - s.y) * 8.) * (.55 + .5 * uL.z);
  if (D <= 0.) {
  float cl = fb2(vec2(s.x * 1.4 + uT * .008, s.y * 5.)); c += vec3(.075, .032, .070) * smoothstep(.45, .8, cl) * (1. - v * .5);
  { vec2 g = s * 38., id = floor(g); float h = h2(id); c += vec3(.8, .8, 1.) * step(.955, h) * smoothstep(.09, .0, length(fract(g) - .5)) * .45 * (1. - v) * (.7 + .3 * sin(uT + h * 900.)); }
  }
  // steep river banks with a sleeping village
  if (s.y > hz - .43 && ax > .03) for (int i = 0; i < 2; i++) {
    float fi = float(i), sh = smoothstep(.05 + .12 * fi, .95, abs(s.x + .03 - .06 * fi)), h = hz - .006 - sh * (.36 - .14 * fi) * (.62 + .6 * vn(vec2(s.x * (3. + fi * 2.) + fi * 7. + 2., 1.))) - .014 * sh * vn(vec2(s.x * 44., fi)), d = s.y - h;
    c = mix(c, mix(vec3(.040, .022, .058), vec3(.013, .008, .022), fi) + vec3(.15, .055, .03) * smoothstep(.0, .22, d) * (1. - fi * .55), smoothstep(-px, px, d));
    if (i == 1 && d > .012) { vec2 g = vec2(s.x * 40., s.y * 52.); g.y += h2(vec2(floor(g.x), 4.)); g.x += (h2(vec2(floor(g.y), 8.)) - .5); vec2 id = floor(g), f = abs(fract(g) - .5); float k = h2(id + 3.);
      c += vec3(1., .52, .20) * step(.84, k) * smoothstep(.24, .12, f.x) * smoothstep(.30, .16, f.y) * (.20 + .45 * fract(k * 31.) + .3 * uX.x) * smoothstep(.0, .04, d); }
  }
  float more = uL.z * .34 + uX.w * .30 + uX.x * .05; vec3 l = vec3(0.);
  l += lamps(s, 16., 0., sd, .60 - more, .02) * .42;
  l += lamps(s + vec2(.013, .02), 10., 1., sd, .60 - more, .015) * .62;
  l += lamps(s, 6.2, 2., sd, .56 - more, .0) * .88;
  l += lamps(s + .03, 3.3, 3., sd, .60 - more * .8, .0);
  l *= mix(.16, 1., C) * (1. + O * .8) * smoothstep(.0, .10, ax);
  if (D > 0.) { c = c * vec3(.55, .55, .72) * mix(1., .4, smoothstep(0., .25, D)); l *= mix(.85, .35, smoothstep(0., .25, D)) * vec3(1., .85, .8); c += vec3(.55, .22, .09) * smoothstep(.62, .85, vn(vec2(p.x * 11., p.y * 130. - uT * .6))) * .22 * (1. - D * 2.) * (1. + uL.z); }
  c = c * mix(.5, 1., C) + l;
  c += vec3(.35, .16, .07) * exp(-sq((p.y - hz) / .018)) * .35 * (.4 + vn(vec2(p.x * 6. + uT * .1, 1.)));
  // embers torn along by the gusts of damage
  if (uL.x > .01) for (int i = 0; i < 3; i++) { float fi = float(i), sc = 21. - fi * 5.; vec2 g = vec2(abs(p.x) * sc + uT * (1.3 + fi * .5), p.y * sc + uT * .8 + sin(p.x * 7. + uT * .8 + fi) * .7), id = floor(g), f = fract(g) - .5; float h = h2(id + fi * 9. + sd * 77.);
    f -= (vec2(fract(h * 71.), fract(h * 37.)) - .5) * .5; f = rot(-.55) * f; c += vec3(1., .24, .06) * smoothstep(.74 - .20 * uL.x, 1., h) * (smoothstep(.09, .0, length(f * vec2(.35, 1.))) * 1.5 + exp(-length(f) * 9.) * .3) * min(1., uL.x * 1.4) * C * smoothstep(.0, .12, ax); }
  return c + RED * W * .20 + uAc * O * .13 * C;
}`
});
