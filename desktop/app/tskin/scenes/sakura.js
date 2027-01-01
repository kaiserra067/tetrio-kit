// Live background "Cherry dusk": blossoming boughs, a far pagoda in front of the sun, petals in depth.
TSkinLive.add({
  id: 'sakura', name: 'Cherry dusk', group: 'Japan', color: '#ff7fa8', warp: [.5, 3.2, .7],
  desc: 'Cherry boughs and a far pagoda at dusk. Attacks are a gust that carries the petals away, damage turns them crimson.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
// distance to the boughs of one side; a: distance from the screen edge
float bough(float a, float y, float k) {
  float w = .005 * sin(a * 47. + k * 3.) + .012 * sin(a * 17. + k), d;
  d = abs(y - (.075 + .03 * k + .13 * a + w)) - .017 * max(0., 1. - a / .66) + max(0., a - .60);
  float b = a - .10; if (b > 0.) d = min(d, abs(y - (.105 + .03 * k + .60 * b - .55 * b * b + w)) * .86 - .009 * max(0., 1. - b / .36) + max(0., b - .33));
  b = a - .27; if (b > 0.) d = min(d, abs(y - (.12 + .03 * k - .38 * b + w)) - .007 * max(0., 1. - b / .30) + max(0., b - .28));
  d = min(d, abs(y - (.36 + .07 * k - .22 * a + w * 1.4)) - .011 * max(0., 1. - a / .27) + max(0., a - .25));
  return d;
}
float pagoda(vec2 s, float e) {
  float x = abs(s.x), y = s.y;
  if (y < -.02 || y > 1.2 || x > .34) return 0.;
  float i = floor(y / .175), w = .31 - .037 * i, f = fract(y / .175) - .20 * sq(x / w), bd = w * .50, hw;
  hw = f < .40 ? bd : mix(w, bd * .80, sqrt(clamp((f - .40) / .60, 0., 1.)));
  if (i > 4.) hw = .016 * smoothstep(1.2, .9, y) + .012 * step(.5, fract(y * 24.)) * step(y, 1.08);
  return smoothstep(e, -e, x - hw);
}
// one depth layer of petals: colour in rgb, cover in a
vec4 petals(vec2 p, float s, float v, float sd, float thin) {
  vec2 g = vec2(abs(p.x) * s - uT * .07 * v - uW * .42, p.y * s - uT * .15 * v - uW * .06);
  vec2 id = floor(g), f = fract(g) - .5; id.x += sd * 53.;
  float h = h2(id + s), k = h2(id + s * 3.1 + 7.);
  if (h < thin) return vec4(0.); float on = smoothstep(thin, thin + .09, h); // grows in, never pops
  f -= .20 * vec2(sin(uT * .5 + k * 40.), cos(uT * .37 + h * 40.));
  if (dot(f, f) > .08) return vec4(0.);
  f = rot(k * 6.3 + sin(uT * .6 + h * 30.) * 1.3 + uL.y * .8) * f;
  f.y /= .35 + .65 * abs(cos(uT * .55 + h * 20.));
  float r = length(vec2(f.x + f.y * f.y * 2.2, f.y * 1.75)), z = (.10 + .06 * k) * on, bl = s < 4. ? .07 : .02;
  return vec4(mix(vec3(.80, .34, .46), vec3(1., .74, .78), smoothstep(-.12, .14, f.x)) * (.55 + .6 * k), smoothstep(z + bl, z - bl, r) * on);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.4 / uR.y, sd = p.x < 0. ? 0. : 1., ax = abs(p.x), hz = .765, dmg = min(1., uL.x), W = inw(length(q)), O = outw(length(q));
  float wt = step(hz, p.y); vec2 s = vec2(p.x, wt > 0. ? hz - (p.y - hz) * 1.5 : p.y);
  if (wt > 0.) s.x += (vn(vec2(p.x * 7., p.y * 90. - uT * .5)) - .5) * .05 * (1. + W * 2.) * smoothstep(hz, .85, p.y);
  float v = clamp(s.y / hz, 0., 1.);
  vec3 c = mix(vec3(.030, .016, .062), vec3(.17, .045, .115), smoothstep(0., .62, v)); c = mix(c, vec3(.52, .15, .14), smoothstep(.55, 1.05, v) * .9);
  vec2 sp = s - vec2(.60, .53); float sr = length(sp);
  c += vec3(.75, .20, .14) * exp(-sr * 5.) * .62;
  float cl = vn(vec2(s.x * 1.5 - uT * .007, s.y * 8. + s.x * .7)) * .80 + .10 + .04 * sin(s.x * 13. + s.y * 47.);
  c = mix(c, c * .45 + vec3(.05, .012, .03), smoothstep(.45, .72, cl) * smoothstep(.95, .35, v) * .8);
  vec3 sun = mix(vec3(1., .55, .34), vec3(.95, .16, .10), clamp(smoothstep(-.12, .13, sp.y) * .75 + uX.y * .5 + dmg * .4, 0., 1.));
  c = mix(c, sun * (.92 - .35 * smoothstep(.42, .62, cl)), smoothstep(px, -px, sr - .135));
  c = mix(c, vec3(.42, .03, .035), dmg * .45 * smoothstep(.1, 1., v));
  // far hills, the pagoda, near hills
  float h1 = .70 - .085 * n1(s.x * 3.1 + 4., 1.) - .02 * n1(s.x * 14., 2.);
  c = mix(c, mix(vec3(.17, .05, .10), vec3(.36, .11, .13), smoothstep(h1, hz, s.y)), smoothstep(-px, px, s.y - h1));
  vec2 pg = vec2(s.x - .60, .735 - s.y) / .37; float pm = abs(pg.x) < .36 ? pagoda(pg, px / .37) : 0.;
  vec3 pc = vec3(.055, .014, .034) + vec3(.10, .02, .03) * smoothstep(.6, .0, pg.y);
  float win = step(abs(fract(pg.y / .175) - .17), .08) * step(abs(abs(pg.x) - .045), .018) * step(pg.y, .86) * step(0., pg.y);
  c = mix(c, pc + vec3(1., .50, .18) * win * (.55 + .5 * uX.x + uX.w * .6), pm);
  float h3 = .752 - .06 * n1(s.x * 2.3 + 9., 5.) * smoothstep(.0, .5, ax) - .016 * n1(s.x * 40., 3.);
  c = mix(c, vec3(.050, .013, .036) + vec3(.16, .04, .055) * smoothstep(h3 + .01, hz + .01, s.y), smoothstep(-px, px, s.y - h3));
  if (wt > 0.) { c = c * vec3(.62, .52, .66) + vec3(.8, .32, .22) * exp(-sq((p.x - .60) / (.05 + (p.y - hz) * .5))) * smoothstep(.62, .85, vn(vec2(p.x * 9., p.y * 120. - uT * .4))) * .35;
    c *= mix(1., .35, smoothstep(hz, 1., p.y)); c += vec3(.5, .06, .05) * W * smoothstep(.4, .7, vn(vec2(p.x * 8., p.y * 90.))); }
  c *= mix(.42, 1., C);
  vec3 tint = mix(vec3(1.), vec3(1.05, .10, .13), min(1., dmg * 1.1)) * mix(vec3(1.), uAc / max(max(uAc.r, uAc.g), uAc.b) * vec3(1.05, 1.25, 1.1), .35);
  // boughs with blossom, swaying a little
  if (p.y < .60 && ax > .24) {
    float a = .92 - ax, y = p.y - a * a * (.022 * sin(uT * .45 + sd * 2.) + .03 * uL.y * sin(uT * 3.1 + a * 6.)), d = bough(a, y, sd);
    if (d < .096) c = mix(c, tint * vec3(.46, .15, .24) * (.30 + .75 * vn(vec2(a * 34., y * 34.))), smoothstep(.095, .0, d + .085 * vn(vec2(a * 17., y * 17.))) * .82);
    if (d < px) c = mix(c, vec3(.050, .018, .026) + vec3(.34, .13, .11) * smoothstep(.0, -.012, d) * vn(vec2(a * 40., y * 220.)), smoothstep(px, -px, d));
    if (d < .13) for (int i = 0; i < 4; i++) {
      float fi = float(i), sc = 29. - fi * 3.6; vec2 g = rot(fi * .7 + .3) * vec2(a, y) * sc + fi * 5.3, id = floor(g), f = fract(g) - .5;
      float h = h2(id + fi * 17. + sd * 91.), k = h2(id + fi * 31. + 3.);
      f -= (vec2(k, fract(k * 7.7)) - .5) * .22; float r = length(f); if (r > .40) continue;
      vec2 cc = (rot(-fi * .7 - .3) * (id + .5 - fi * 5.3)) / sc; // the cell's own place
      float near = bough(cc.x, cc.y, sd); if (near > .092) continue; float pr = smoothstep(.066, .006, near + .070 * (vn(cc * 13. + sd * 9.) - .35));
      if (h >= pr) continue;
      float an = atan(f.y, f.x) + k * 6.3, R = .36 * (.70 + .30 * k) * (.72 + .28 * sqrt(abs(cos(an * 2.5))));
      float m = smoothstep(.05, -.03, r - R); vec3 fc = mix(vec3(.62, .13, .25), vec3(.98, .66, .73), smoothstep(.02, .24, r)) * (.42 + .20 * fi) * (.75 + .45 * k);
      fc += vec3(.6, .45, .2) * smoothstep(.07, .03, abs(r - .09)) * step(.4, abs(cos(an * 5.))) * .5;
      c = mix(c, fc * tint * (1. + uX.x * .5 + uX.w * .5 + uL.z * .25), m);
    }
  }
  float more = uL.y * .22 + uL.z * .18 + uX.w * .35 + dmg * .12;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) * 1.5, sc = 14. - fi * 3.75; vec4 l = petals(p, sc, 1. + fi * .25, sd + fi, .58 + fi * .07 - more); if (l.a <= 0.) continue;
    c = mix(c, l.rgb * tint * (.55 + .17 * fi) * (1. + O * .6), l.a * (i == 2 ? .55 : .9) * mix(.12, 1., C));
  }
  c += vec3(.55, .03, .05) * W * .45 + vec3(.5, .20, .28) * O * .22 * C;
  return c;
}`
});
