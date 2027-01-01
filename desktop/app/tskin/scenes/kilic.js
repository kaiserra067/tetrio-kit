// Live background "Moon blade": reeds, still water and drifting leaves; every hit is a cut of light.
TSkinLive.add({
  id: 'kilic', name: 'Moon blade', group: 'Japan', color: '#a9c8ff', warp: [.8, .8, .8],
  desc: 'Reeds and still water in cold moonlight. Attacks are a crescent slash of light, damage is a red cut that closes in and shakes the water.',
  glsl: `
// crescent of light flying outward on both sides: x light, y glow
vec2 slash(vec2 q, vec4 e) {
  float k = env(e, .42); if (k < .004) return vec2(0.);
  q.x = abs(q.x); q = rot((e.z - .5) * .9) * q;
  float R = .32 + .11 * e.y, X = .24 + e.x * 1.15, r = length(q - vec2(X - R, 0.)) - R, an = q.y / (R * (.47 + .13 * e.y)), tp = max(0., 1. - an * an) * step(X - R, q.x);
  if (tp <= 0.) return vec2(0.);
  float w = .0012 + .036 * e.y * tp * tp, body = smoothstep(.0025, -.0015, r) * smoothstep(-w, -w * .15, r) * smoothstep(0., .25, tp);
  float tr = step(r, 0.) * exp(r * 13.) * tp * (.5 + .5 * vn(vec2(q.y * 90., e.z * 30.)));
  return vec2(body, tr * .30 + exp(-abs(r) * 26.) * tp * .42) * k * 1.25;
}
// red cut closing in from one side, a little on the other
vec2 cut(vec2 q, vec4 e) {
  float k = env(e, .85); if (k < .004) return vec2(0.);
  float s = q.x * e.w > 0. ? 1. : .55, X = .92 - .50 * (1. - exp(-e.x * 3.2)); q.x = abs(q.x);
  vec2 g = rot((e.z - .5) * .8 + .32) * (q - vec2(X, -.02)); float L = .30 + .30 * e.y, tp = max(0., 1. - sq(g.y / L)), d = g.x + g.y * g.y * .25;
  return vec2(smoothstep(.0008 + .0085 * tp * e.y, .0, abs(d)) * smoothstep(0., .2, tp), exp(-abs(d) * 20.) * tp * .55 + step(0., d) * exp(-d * 6.) * tp * .28) * k * s * 1.35;
}
float ring(vec2 p, vec4 e) { float k = env(e, 1.6); if (k < .004) return 0.; float r = length(vec2(p.x - e.w * .58, (p.y - .82) * 3.4)) - e.x * .55; return sin(r * 46.) * exp(-sq(r / .16)) * k; }
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.4 / uR.y, hz = .64, dg = clamp(uX.y * .85 + uL.x * .25, 0., 1.), ax = abs(p.x), D = max(0., p.y - hz), side = smoothstep(.15, .8, ax); vec2 s = p; vec3 mc = mix(vec3(.62, .74, 1.), vec3(1., .18, .14), dg);
  vec2 S = slash(q, uO0) + slash(q, uO1), K = cut(q, uI0) + cut(q, uI1);
  float gl = 0., wv = 0.;
  if (D > 0.) {
    float z = .06 / (D + .035); vec2 w = vec2(p.x * z * 9., z * 26.);
    float a = vn(w + vec2(uT * .20, uT * .55)) - .5, b = vn(w * vec2(2.3, 2.6) - vec2(uT * .3, uT * .4)) - .5, rg = ring(p, uI0) + ring(p, uI1), ro = outw(length(vec2(p.x, (p.y - .80) * 3.4))) * .8; wv = a;
    s = vec2(p.x + (a * .05 + b * .025) * (.25 + D * 3.4) + rg * .05, hz - D * 1.55 + a * .03 + rg * .05 + ro * .03);
    // the moon's path on the water: broken into flakes of light
    float pa = abs(p.x + .52) / (.045 + D * .42); gl = smoothstep(.02, .34, a * .8 + b * .7 + rg * .6) * exp(-pa * pa) * (1.1 - D) + max(0., rg) * .45 * (.5 + uL.x) + ro * .35;
  }
  vec2 m = s - vec2(-.52, .27); float r = length(m), v = s.y / hz; vec3 c;
  float h0 = .565 - .15 * vn(vec2(s.x * 1.7 + 8., 9.)) - .07 * smoothstep(.3, .9, abs(s.x)) - .02 * vn(vec2(s.x * 9., 4.)), h = .612 - .080 * vn(vec2(s.x * 2.6 + 3., 2.)) - .024 * vn(vec2(s.x * 13., 6.)) - .010 * vn(vec2(s.x * 60., 1.));
  if (s.y < h0 + px) {
    c = mix(vec3(.013, .016, .042), vec3(.080, .092, .175), v * v) + mc * (.30 * exp(-r * 3.4) + .30 * exp(-max(0., r - .1) * 15.));
    { vec2 g = s * 32., id = floor(g); float k = h2(id); if (k > .90) c += vec3(.8, .88, 1.) * smoothstep(.08, .0, length(fract(g) - .3 - .4 * vec2(fract(k * 71.), fract(k * 37.)))) * (.40 + .22 * sin(uT * .8 + k * 90.)) * (1. - v) * smoothstep(.13, .4, r); }
    if (r < .115) c = mix(c, mix(vec3(.80, .88, 1.), vec3(1., .20, .16), dg) * (.84 + .26 * smoothstep(.35, .65, fb2(m * 15. + 7.)) + .06 * m.x / .1), smoothstep(px, -px, r - .112));
    // long clouds with a silver edge towards the moon
    float cl = fb2(vec2(s.x * 1.5 + uT * .011, s.y * 6.5 + s.x * .8)), b = smoothstep(.46, .74, cl) * (1. - .70 * smoothstep(.20, .08, r));
    c = mix(c, vec3(.030, .034, .066) + mc * .42 * exp(-r * 3.6) * smoothstep(.80, .50, cl), b * .8);
  } else c = vec3(0.);
  // two shores with mist between them
  c = mix(c, vec3(.040, .048, .096) + mc * (.17 * smoothstep(h0, hz, s.y) + .05 * exp(-r * 2.)), smoothstep(-px, px, s.y - h0));
  c = mix(c, vec3(.012, .015, .032) + mc * .16 * smoothstep(h + .005, hz + .01, s.y), smoothstep(-px, px, s.y - h));
  if (D > 0.) c = c * vec3(.62, .70, .86) * mix(1., .50, smoothstep(0., .34, D)) + mix(mc, RED, min(.9, uL.x)) * (gl * .62 + max(wv, 0.) * .07 * exp(-D * 5.));
  float my = p.y - hz + .012; c += mc * (.15 * exp(-sq(my / .040)) + .05 * exp(-sq(my / .12))) * (.35 + .9 * vn(vec2(p.x * 3. + uT * .05, p.y * 13.)));
  c += mix(vec3(.9, .95, 1.), uAc, .5) * (S.y * .30) * mix(.4, 1., C) + RED * K.y * .75;
  c *= mix(.40, 1., C);
  // reeds, three rows, bending away from every cut
  float y = 1.03 - p.y;
  if (ax > .24 && y < .72) for (int i = 0; i < 3; i++) {
    float fi = float(i), H0 = (.62 + .05 * fi) * smoothstep(.30, .82, ax + .06); if (y > H0) continue;
    float sc = 30. - fi * 8., bend = y * y * (.35 + .28 * sin(uT * .55 + p.x * 4. + fi) + .12 * sin(uT * 1.7 + p.x * 11.) + (uL.y * 1.1 - uL.x * .9) * sign(p.x) + fi * .25);
    float x = (p.x - bend) * sc + fi * 9., id = floor(x), hh = h2(vec2(id, fi + 2.)), xc = abs((id + .5 - fi * 9.) / sc), H = (.20 + .42 * hh + .05 * fi) * smoothstep(.36, .82, xc);
    if (y > H) continue;
    float t = y / H, ux = fract(x) - .5 - (hh - .5) * .4, u = abs(ux), w = .075 * (1. - t) + .014, ear = hh > .52 ? .105 * smoothstep(.0, .03, t - .72) * smoothstep(1., .90, t) : 0., wd = max(w, ear);
    float mk = smoothstep(.030, -.02, u - wd), rim = smoothstep(.1, .9, -ux * sign(p.x + .52) / wd) * t; vec3 rc = mix(vec3(.034, .042, .072), vec3(.005, .007, .015), fi * .5) + mc * (.07 * smoothstep(.3, 1., t) + .34 * rim * exp(-abs(p.x + .52) * .9)) * (1. - fi * .22);
    c = mix(c, rc + RED * K.y * .25 + uAc * S.y * .20, mk);
  }
  // leaves, falling and swept outward
  float sd = p.x < 0. ? 0. : 1.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sc = 9.5 - fi * 2.9; vec2 g = vec2(ax * sc - uT * .05 - uW * .55, p.y * sc - uT * (.17 + .03 * fi) - uW * .1), id = floor(g), f = fract(g) - .5; id += sd * 31. + fi * 7.;
    float a = h2(id), th = .78 - uL.z * .22 - uX.w * .3; if (a < th) continue; float k = fract(a * 77.7);
    f -= .22 * vec2(sin(uT * .6 + k * 30.), cos(uT * .43 + a * 50.)); if (dot(f, f) > .06) continue; f = rot(k * 6.3 + sin(uT * .5 + a * 40.) * 1.6) * f; f.y /= .30 + .70 * abs(cos(uT * .5 + k * 11.));
    float on = smoothstep(th, th + .07, a), L = (.13 + .05 * k) * on + .001, d = abs(f.y) - .045 * on * (1. - sq(f.x / L)) * (1.1 + f.x * 3.), mk = smoothstep(.012 + .02 * step(1.5, fi), -.008, d) * step(abs(f.x), L) * on;
    vec3 lc = mix(vec3(.56, .085, .060), vec3(.70, .32, .12), k) * (.46 + .24 * fi); lc *= 1. - .5 * smoothstep(.008, .0, abs(f.y));
    c = mix(c, lc * (1. + S.y + uX.x * .7), mk * mix(.15, 1., C));
  }
  c += mix(vec3(1.), uAc, .25) * S.x * mix(.45, 1.1, C) + (RED + vec3(.0, .28, .24) * K.x) * K.x;
  return c;
}`
});
