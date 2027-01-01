// A front line at night
TSkinLive.add({
  id: 'cephe', name: 'Night front', group: 'War', color: '#ffc070', warp: [.4, .7, .5],
  desc: 'Searchlights sweep over a night front of tanks and barbed wire. Attacks send tracers outward, damage reddens the horizon with smoke, combos raise flares.',
  glsl: `
float ed(float d) { return smoothstep(.0016, -.0016, d); }
float cap(vec2 p, vec2 a, vec2 b, float r, float s) { vec2 v = p - a, d = b - a; float h = clamp(dot(v, d) / dot(d, d), 0., 1.); return length(v - d * h) - mix(r, s, h); }
float bx(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return max(d.x, d.y); }
// searchlight from o, turned by a: soft beam that shows the clouds it passes
float beam(vec2 p, vec2 o, float a, float cl) { vec2 v = p - o, d = vec2(sin(a), -cos(a)); float u = dot(v, d), w = abs(dot(v, vec2(d.y, -d.x))), h = .007 + max(u, 0.) * .062; if (w > h * 1.6 || u < -.02) return exp(-dot(v, v) * 1500.) * 1.2; return exp(-sq(w / h * 1.25)) * smoothstep(-.01, .05, u) * exp(-u * 1.15) * (.34 + .9 * cl) + exp(-dot(v, v) * 1500.) * 1.2; }
// ruined houses: height of the broken walls
float ruin(float x, float w, float s) { float k = floor(x / w), h = h2(vec2(k, s)), u = fract(x / w); return h * w * 1.9 * step(.24, h2(vec2(k, s + 2.))) - (.5 + .5 * h) * w * vn(vec2(x / w * 5., s)) * step(.45, h2(vec2(k, s + 5.))) - w * .9 * max(0., .5 - abs(u - .5) * 1.6) * step(h2(vec2(k, s + 5.)), .45) * -1.; }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), up = min(1., uL.z * .6 + uX.w + uX.x * .4), ax = abs(p.x), sd = p.x < 0. ? 0. : 1., sg = sd * 2. - 1.;
  vec3 F = mix(uAc, vec3(1., .52, .20), .5), G = vec3(.74, 1., .72);
  vec2 cp = vec2(p.x * 1.8 - t * .010, p.y * 4.2 + p.x * .3); float cl = fb2(cp), sl = smoothstep(.36, .76, cl), hz = smoothstep(.05, .76, p.y);
  // sky and the far glow of the guns, swelling slowly
  float g1 = .72 + .28 * sin(t * .37), g2 = .72 + .28 * sin(t * .29 + 2.), g3 = .7 + .3 * sin(t * .23 + 4.);
  float gl = exp(-sq((p.x + .66) * 3.)) * g1 + exp(-sq((p.x - .52) * 2.8)) * g2 + .35 * exp(-sq((p.x + .1) * 3.)) * g3, lo = exp(-max(.76 - p.y, 0.) * 5.2);
  vec3 H = mix(F, RED, er * .65), c = mix(vec3(.018, .044, .074), vec3(.060, .118, .142), hz) + vec3(.074, .126, .150) * sl * (1. - hz * .5);
  c += H * gl * lo * (.26 + .30 * sl) * (1. + er * .7 + up * .2);
  // searchlights
  float b1 = beam(p, vec2(-.40, .745), -.30 + .36 * sin(T * .11), sl), b2 = beam(p, vec2(.36, .735), .26 + .34 * sin(T * .093 + 1.7), sl), b3 = beam(p, vec2(.70, .745), -.20 + .30 * sin(T * .081 + 3.6), sl) * .7;
  c += vec3(.72, .92, 1.) * (b1 + b2 + b3) * (.40 + up * .12);
  // smoke columns
  for (int i = 0; i < 2; i++) { float f = float(i), X = i == 0 ? -.70 : .50, ri = .75 - p.y, sx = p.x - X - ri * (i == 0 ? .28 : .42); if (ri < 0. || abs(sx) > .34) continue;
    float n = fb2(vec2(sx * 7. + f * 5., p.y * 6. + T * .09)), s = smoothstep(1., .2, abs(sx) / (.035 + ri * .34) + (n - .5) * 1.5) * smoothstep(0., .04, ri) * smoothstep(.75, .35, ri); c = mix(c, vec3(.022, .028, .036) * (.7 + n) + H * (.42 * exp(-ri * 6.) + er * .05) * n, s * .82); }
  // flares on their parachutes
  vec3 fl = vec3(0.); vec2 fp = vec2(0.); float fi = 0.;
  { float k = fract(T * .026 + sd * .5), e = smoothstep(0., .14, k) * smoothstep(1., .80, k) * (.94 + .06 * sin(t * 3.1)); fp = vec2(sg * (.56 + .16 * h2(vec2(floor(T * .026 + sd * .5), sd))) + .05 * sin(k * 7.), .10 + .44 * k); vec2 v = p - fp; float r = length(v); fi = e * (1. + up * .5);
    fl = G * (exp(-r * 6.5) * .30 + exp(-r * 24.) * .40) + vec3(1., 1., .92) * (smoothstep(.0085, .002, r) + exp(-r * 110.) * .8); c += fl * fi; float tr = -v.y; if (tr > 0. && tr < .34) { float w = .003 + tr * .05, m = v.x - .016 * sin(tr * 17. + t * .3) * tr * 6.; c += G * exp(-sq(m / w)) * exp(-tr * 8.) * .16 * fi * (.5 + vn(vec2(m * 40., tr * 26. + t * .3))); } }
  // slow tracers far away
  for (int i = 0; i < 2; i++) { float f = float(i), X = i == 0 ? -.52 : .44, dr = i == 0 ? -.55 : .50; vec2 v = p - vec2(X, .74); float u = -v.y, y = v.x - dr * u + .30 * dr * u * u; if (u > 0. && u < .62 && abs(y) < .02) { float s = fract(u * 7. - T * .42 + f * .4); c += F * exp(-sq(y / .0022)) * smoothstep(.0, .08, s) * smoothstep(.34, .08, s) * smoothstep(.62, .2, u) * 1.1 * (.6 + at * .5); c += F * exp(-abs(y) * 170.) * smoothstep(0., .1, s) * smoothstep(.5, .1, s) * smoothstep(.62, .2, u) * .14; } }
  // ruins
  float r1 = p.y > .62 && p.y < .82 ? .765 - ruin(p.x + 4., .062, 1.) * .75 : 9.; if (p.y > r1) { vec2 w = vec2(fract(p.x * 58.), fract(p.y * 34.)) - .5; float on = step(.80, h2(floor(vec2(p.x * 58., p.y * 34.)))) * step(max(abs(w.x) * 1.4, abs(w.y)), .30); c = mix(c, vec3(.030, .052, .066) + H * gl * .07 + H * on * .28 * gl, smoothstep(0., .003, p.y - r1)); }
  c += (vec3(.05, .09, .10) + H * gl * .18) * exp(-sq((p.y - .775) * 13.)) * (.5 + cl);
  // no man's land
  float g0 = .80 - .012 * vn(vec2(p.x * 9., 4.)) - .010 * vn(vec2(p.x * 31., 7.)), D = p.y - g0; float gn = D < 0. ? 0. : vn(vec2(p.x * 22. / (1. + D * 3.), p.y * 70.)), fw = exp(-sq((ax - abs(fp.x)) * 2.6)) * fi;
  if (D > 0.) c = vec3(.030, .037, .040) * (.45 + gn) + (H * gl * .30 * exp(-D * 14.) + G * fw * .070) * (.25 + gn * 1.1);
  // tanks at both sides, guns outward
  float s = sd < .5 ? 1.08 : .86; vec2 z = (vec2(ax, p.y) - vec2(sd < .5 ? .585 : .60, sd < .5 ? .872 : .858)) / s;
  if (abs(z.x) < .34 && z.y > -.31 && z.y < .06) {
    float tk = length(vec2(max(abs(z.x) - .145, 0.), z.y * 1.05)) - .038, hl = max(max(abs(z.x + .005) - .188 - (z.y + .035) * .55, -.078 - z.y), z.y + .010), tu = max(max(abs(z.x + .012) - .088 - (z.y + .076) * .62, -.136 - z.y), z.y + .072);
    hl = min(hl, max(abs(z.x) - .196, abs(z.y + .036) - .0045)); tu = min(tu, bx(z, vec2(-.045, -.143), vec2(.026, .011))); tu = min(tu, bx(z, vec2(-.118, -.108), vec2(.024, .019)));
    float el = .035 + .012 * sin(t * .21 + sd), rc = at * .018 * exp(-uO0.x * 2.); vec2 a = vec2(.06 - rc, -.108), b = vec2(.285 - rc, -.108 - el * 1.5), bd = normalize(b - a), m = z - b; float gu = cap(z, a, b, .0098, .0066); vec2 mb = vec2(dot(m, bd), dot(m, vec2(-bd.y, bd.x))); gu = min(gu, bx(mb, vec2(.004, 0.), vec2(.017, .0115))); gu = min(gu, cap(z, vec2(.070, -.106), vec2(.10, -.112), .021, .015));
    float an = cap(z, vec2(-.085, -.13), vec2(-.105 + .004 * sin(t * .8), -.285), .0016, .0010), mg = min(cap(z, vec2(-.045, -.158), vec2(.02, -.170), .0035, .0025), an), d = min(min(tk, hl), min(min(tu, gu), mg));
    if (d < .004) { float n = vn(z * vec2(70., 90.) + sd * 9.), tl = G.x * fw + .25; vec3 L = G * fw * .34 + H * gl * .13 + vec3(.05, .08, .09), o = vec3(.052, .064, .050) * (.6 + .7 * n), k;
      if (tu < .0016 || mg < .0016) { k = o * 1.15 + L * (.16 + .62 * smoothstep(-.088, -.134, z.y)) * (.55 + .5 * n); k *= 1. - .5 * smoothstep(.0022, .0008, abs(z.y + .110)) * step(abs(z.x + .01), .07); }
      else k = o + L * (.10 + .50 * smoothstep(-.045, -.076, z.y)) * (.55 + .5 * n);
      if (gu < .0016) k = o + L * (.12 + .75 * smoothstep(.004, -.007, mb.y));
      if (tk < .0016 && z.y > -.034) { k = vec3(.016, .019, .020); float X = z.x + .174, i = floor(X / .058), w = length(vec2(X - (i + .5) * .058, z.y)); if (abs(z.x) < .174) { float ring = smoothstep(.0272, .0255, w); k = mix(k, o * .95 + L * (.12 + .30 * smoothstep(.012, -.022, z.y)) * (.7 + .4 * n), ring); k *= 1. - .6 * smoothstep(.0028, .001, abs(w - .017)) - .5 * smoothstep(.0062, .0045, w); }
        float e = smoothstep(-.0085, -.0065, tk); k = mix(k, vec3(.040, .046, .044) * (.4 + step(.45, fract(z.x * 62. - .0)) * .9) + L * .12, e); }
      c = mix(c, k, ed(d * s)); }
  }
  // a soft glow at the muzzle of a shot
  if (at > .01) { float l = length(z - vec2(.30, -.165)); c += F * smoothstep(0., .5, at) * exp(-uO0.x * 1.3) * (exp(-l * 15.) * .62 + exp(-l * 60.) * .8); }
  // tracers of an attack: leave the guns outward
  if (uO0.y > .01 && uO0.x < 1.6) { vec2 o = vec2(sd < .5 ? .88 : .84, sd < .5 ? .69 : .72); for (int i = 0; i < 3; i++) { float f = float(i), u = o.y - p.y; vec2 v = vec2(ax - (.40 + f * .10) - u * (.42 + f * .05) + .22 * u * u, u); if (u < 0. || abs(v.x) > .03) continue;
      float h = uO0.x * .95 - f * .12, bk = h - u; float w = exp(-sq(v.x / .0026)) + exp(-abs(v.x) * 190.) * .22 * smoothstep(0., .05, bk); c += mix(F, vec3(1., .9, .7), .35) * w * smoothstep(0., .014, bk) * exp(-bk * 9.) * smoothstep(0., .1, h) * uO0.y * 1.1; } }
  // coils of barbed wire on posts, near
  float W = smoothstep(.17, .30, ax), wy = .945 - .040 * smoothstep(.3, .9, ax);
  if (p.y > .825 && W > 0.) { float gy = wy + .030 + .012 * vn(vec2(p.x * 17., 2.)); float X = p.x / .047, i = floor(X - .5), d = 1.; for (int j = 0; j < 2; j++) { float k = i + float(j), h = h2(vec2(k, 6.)); vec2 v = p - vec2((k + .5) * .047, wy + .006 * (h - .5)); v.x += v.y * (h - .5) * .5; float R = length(v * vec2(1.15, 1.)), a = atan(v.y, v.x); d = min(d, abs(R - .038 - .003 * h) - .0011 - .0024 * smoothstep(.90, 1., cos(a * 7. + h * 6.))); }
    float px = p.x / .19 + .5, pk = floor(px), ph = h2(vec2(pk, 8.)); vec2 v = p - vec2(pk * .19, gy); v.x += v.y * (ph - .5) * .28; float po = max(abs(v.x) - .0052, -v.y - .105 - .02 * ph); d = min(d, max(abs(p.y - (gy - .088 + .012 * sin(fract(px) * 3.1416))) - .0011, .0));
    vec3 wc = vec3(.012, .016, .018) + (G * fw * .30 + H * gl * .20) * smoothstep(.02, -.03, p.y - wy); c = mix(c, wc * 1.15, ed(d) * W); c = mix(c, vec3(.014, .016, .016) + (G * fw * .22 + H * gl * .12) * smoothstep(-.002, .005, -v.x * (fp.x > p.x ? -1. : 1.)), ed(po) * W);
    if (p.y > gy) c = mix(c, vec3(.010, .014, .015) * (.5 + gn) + G * fw * exp(-(p.y - gy) * 40.) * .07 * gn, W * smoothstep(0., .003, p.y - gy)); }
  // embers, only when things burn
  float am = .14 + er * .6 + up * .5; vec2 e = vec2(p.x * 12. + sin(p.y * 6. + t * .35) * .6, p.y * 12. + T * .5), id = floor(e); float he = h2(id); if (he > .80 - er * .16) { float l = length(fract(e) - .25 - .5 * vec2(h2(id + 3.), h2(id + 7.))); c += H * (exp(-l * 24.) * 1.2 + smoothstep(.05, .02, l)) * (.38 + .34 * sin(t * 1.2 + he * 60.)) * am * smoothstep(.02, .5, p.y) * smoothstep(.14, .5, ax); }
  float r = length(q); c += RED * inw(r) * .24 * C * (.4 + cl) + F * outw(r) * .07;
  c = mix(c, vec3(.15, .024, .020) * (.35 + cl), er * .42 * smoothstep(.35, .95, ax + (cl - .5) * .9));
  return c * mix(.34, 1., C);
}`
});
