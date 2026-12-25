// Live background "Moon blade": reeds, dark water and drifting leaves; every hit is a cut of light.
TSkinLive.add({
  id: 'kilic', name: 'Moon blade', group: 'Japan', color: '#a9c8ff', warp: [.8, .8, .8],
  desc: 'Reeds and still water in cold moonlight. Attacks are a crescent slash of light, damage is a red cut that closes in and shakes the water.',
  glsl: `
// crescent of light flying outward on both sides: x light, y glow
vec2 slash(vec2 q, vec4 e) {
  if (e.y < .01) return vec2(0.);
  q.x = abs(q.x); q = rot((e.z - .5) * .9) * q;
  float R = .32 + .11 * e.y, X = .24 + e.x * 1.15, r = length(q - vec2(X - R, 0.)) - R, an = q.y / (R * (.47 + .13 * e.y)), tp = max(0., 1. - an * an) * step(X - R, q.x);
  float w = .0012 + .036 * e.y * tp * tp, body = smoothstep(.0025, -.0015, r) * smoothstep(-w, -w * .15, r) * smoothstep(0., .25, tp);
  float tr = step(r, 0.) * exp(r * 13.) * tp * (.5 + .5 * vn(vec2(q.y * 90., e.z * 30.)));
  return vec2(body, tr * .30 + exp(-abs(r) * 26.) * tp * .42) * env(e, .42) * 1.25;
}
// red cut closing in from one side, a little on the other
vec2 cut(vec2 q, vec4 e) {
  if (e.y < .01) return vec2(0.);
  float s = q.x * e.w > 0. ? 1. : .55, X = .92 - .50 * (1. - exp(-e.x * 3.2)); q.x = abs(q.x);
  vec2 g = rot((e.z - .5) * .8 + .32) * (q - vec2(X, -.02)); float L = .30 + .30 * e.y, tp = max(0., 1. - sq(g.y / L)), d = g.x + g.y * g.y * .25;
  return vec2(smoothstep(.0008 + .0085 * tp * e.y, .0, abs(d)) * smoothstep(0., .2, tp), exp(-abs(d) * 20.) * tp * .55 + step(0., d) * exp(-d * 6.) * tp * .28) * env(e, .85) * s * 1.35;
}
vec3 sky(vec2 s, float dg, float C) {
  float v = s.y / .64; vec3 c = mix(vec3(.010, .012, .032), vec3(.055, .060, .115), smoothstep(.0, 1., v));
  vec2 m = s - vec2(-.52, .27); float r = length(m), px = 1.4 / uR.y;
  vec3 mc = mix(vec3(.80, .88, 1.), vec3(1., .20, .16), dg);
  c += mc * (.20 * exp(-r * 4.2) + .24 * exp(-max(0., r - .1) * 17.));
  c = mix(c, mc * (.80 + .22 * smoothstep(.35, .65, fb2(m * 15. + 7.))), smoothstep(px, -px, r - .112));
  float cl = fb(vec2(s.x * 1.5 + uT * .011, s.y * 6.5 + s.x * .8)), b = smoothstep(.46, .70, cl) * (1. - .72 * smoothstep(.20, .08, r));
  return mix(c, vec3(.018, .019, .040) + mc * .30 * exp(-r * 5.) * smoothstep(.72, .50, cl), b * .85);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.4 / uR.y, hz = .64, dg = clamp(uX.y * .85 + uL.x * .25, 0., 1.), ax = abs(p.x), D = max(0., p.y - hz); vec2 s = p; vec3 mc = mix(vec3(.62, .74, 1.), vec3(1., .18, .14), dg);
  vec2 S = slash(q, uO0) + slash(q, uO1), K = cut(q, uI0) + cut(q, uI1);
  float gl = 0.;
  if (D > 0.) {
    float z = .06 / (D + .035); vec2 w = vec2(p.x * z * 9., z * 26.);
    float a = vn(w * vec2(1., 1.) + vec2(uT * .20, uT * .55)) - .5, b = vn(w * vec2(2.3, 2.6) - vec2(uT * .3, uT * .4)) - .5;
    // rings on the water, seen flat
    vec2 o = vec2(p.x - uI0.w * .58, (p.y - .82) * 3.4); float r = length(o), rg = sin((r - uI0.x * .55) * 46.) * exp(-sq((r - uI0.x * .55) / .16)) * env(uI0, 1.6);
    o = vec2(p.x - uI1.w * .58, (p.y - .82) * 3.4); r = length(o); rg += sin((r - uI1.x * .55) * 46.) * exp(-sq((r - uI1.x * .55) / .16)) * env(uI1, 1.6);
    r = length(vec2(p.x, (p.y - .80) * 3.4)); float ro = outw(r) * .8;
    s = vec2(p.x + (a * .05 + b * .025) * (.3 + D * 5.) + rg * .05, hz - D * 1.25 + a * .03 + rg * .05 + ro * .03);
    gl = smoothstep(.10, .40, a * .8 + b * .7 + rg * .6) * exp(-sq((p.x + .52) / (.05 + D * .55))) + max(0., rg) * .45 * (.5 + uL.x) + ro * .35;
  }
  vec3 c = sky(s, dg, C);
  // far shore with mist
  float h = .605 - .085 * vn(vec2(s.x * 2.6 + 3., 2.)) - .028 * vn(vec2(s.x * 13., 6.)) - .008 * vn(vec2(s.x * 70., 1.)), h0 = .60 - .16 * vn(vec2(s.x * 1.7 + 8., 9.)) - .02 * vn(vec2(s.x * 9., 4.));
  c = mix(c, vec3(.032, .036, .074) + mc * .09 * smoothstep(h0, hz, s.y), smoothstep(-px, px, s.y - h0));
  c = mix(c, vec3(.010, .012, .026) + mc * .13 * smoothstep(h + .01, hz + .01, s.y), smoothstep(-px, px, s.y - h));
  if (D > 0.) c = c * vec3(.62, .68, .82) * mix(1., .45, smoothstep(0., .34, D)) + mix(mc, RED, min(.9, uL.x)) * gl * .55;
  c += mc * .10 * exp(-sq((p.y - hz) / .035)) * (.4 + .9 * vn(vec2(p.x * 4. + uT * .06, p.y * 20.)));
  c += mix(vec3(.9, .95, 1.), uAc, .5) * (S.y * .30) * mix(.4, 1., C) + RED * K.y * .75;
  c *= mix(.40, 1., C);
  // reeds, three rows, bending away from every cut
  if (ax > .22) for (int i = 0; i < 3; i++) {
    float fi = float(i), y = 1.03 - p.y, sc = 30. - fi * 8., bend = y * y * (.35 + .28 * sin(uT * .55 + p.x * 4. + fi) + .12 * sin(uT * 1.7 + p.x * 11.) + uL.y * 1.1 * sign(p.x) - uL.x * .9 * sign(p.x) + fi * .25);
    float x = (p.x - bend) * sc + fi * 9., id = floor(x), hh = h2(vec2(id, fi + 2.)), xc = abs((id + .5 - fi * 9.) / sc), H = (.20 + .42 * hh + .05 * fi) * smoothstep(.36, .82, xc);
    if (y > H) continue;
    float t = y / H, u = abs(fract(x) - .5 - (hh - .5) * .4), w = .075 * (1. - t) + .012, ear = hh > .52 ? .105 * smoothstep(.0, .03, t - .72) * smoothstep(1., .90, t) * (.8 + .3 * vn(vec2(x * 9., y * 240.))) : 0.;
    float m = smoothstep(.035, -.02, u - max(w, ear)); vec3 rc = mix(vec3(.030, .036, .062), vec3(.004, .005, .011), fi * .5) + mc * .10 * smoothstep(.3, 1., t) * (p.x < 0. ? 1. : .55) * (1. - fi * .3);
    c = mix(c, rc + RED * K.y * .25 + uAc * S.y * .20, m);
  }
  // leaves, falling and swept outward
  float sd = p.x < 0. ? 0. : 1.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sc = 9.5 - fi * 2.9; vec2 g = vec2(ax * sc - uT * .05 - uW * .55, p.y * sc - uT * (.17 + .03 * fi) - uW * .1), id = floor(g), f = fract(g) - .5; id += sd * 31. + fi * 7.;
    float a = h2(id), k = h2(id + 4.4); float th = .78 - uL.z * .22 - uX.w * .3; if (a < th) continue;
    f -= .22 * vec2(sin(uT * .6 + k * 30.), cos(uT * .43 + a * 50.)); f = rot(k * 6.3 + sin(uT * .5 + a * 40.) * 1.6) * f; f.y /= .30 + .70 * abs(cos(uT * .5 + k * 11.));
    float on = smoothstep(th, th + .07, a), L = (.13 + .05 * k) * on + .001, d = abs(f.y) - .045 * on * (1. - sq(f.x / L)) * (1.1 + f.x * 3.), m = smoothstep(.012 + .02 * step(1.5, fi), -.008, d) * step(abs(f.x), L) * on;
    vec3 lc = mix(vec3(.50, .075, .055), vec3(.62, .27, .10), k) * (.42 + .22 * fi); lc *= 1. - .5 * smoothstep(.008, .0, abs(f.y));
    c = mix(c, lc * (1. + S.y + uX.x * .7), m * mix(.15, 1., C));
  }
  c += mix(vec3(1.), uAc, .25) * S.x * mix(.45, 1.1, C) + (RED + vec3(.0, .28, .24) * K.x) * K.x;
  return c;
}`
});
