// Skyline in the rain, mirrored in a wet street
TSkinLive.add({
  id: 'neon', warp: [0.5,1.5,0.8],
  glsl: `
float box(vec2 v, vec2 b) { return max(abs(v.x) - b.x, abs(v.y) - b.y); }
vec3 scene(vec2 p, vec2 q, float C) {
  float gy = .74, t = uT, heat = min(1., uL.z + uX.w * .7), li = min(uL.x, 1.2), er = min(li, 1.), D = p.y - gy, r0 = length(q), wi = inw(r0 * .95), wo = outw(r0), wet = 1., rp = 0.;
  vec2 s = p;
  if (D > 0.) {
    float z = 1. / (D + .06); rp = (vn(vec2(p.x * z * 1.6, z * 7. - t * .35)) - .5) * .7 + (vn(vec2(p.x * z * 4., z * 19. + t * .5)) - .5) * .3;
    wet = smoothstep(.30, .62, vn(vec2(p.x * z * .55 + 3., z * 1.3))); // puddles
    rp *= mix(.090, .030, wet) * (.25 + D * 3.) + wo * .02; s = vec2(p.x + rp * .55, gy - D * 1.75 - abs(rp) * .9);
  }
  float px = 1.2 / uR.y, h0 = gy - s.y, hit = clamp(li * smoothstep(.2, .7, abs(p.x)) + wi, 0., 1.);
  vec3 cy = vec3(.12, .72, 1.), am = vec3(1., .66, .32), ne = mix(uAc, RED, er * .8), haze = mix(mix(vec3(.20, .07, .30), uAc * .40, .45), vec3(.36, .03, .05), er * .7);
  // a tall tower with a big sign on each side
  float sd = s.x < 0. ? -1. : 1.; vec2 T = sd < 0. ? vec2(.690, .560) : vec2(.735, .485), b = vec2(abs(s.x) - T.x, h0); float hw = .088 - .018 * step(T.y - .06, h0), a = 0., bo = max(abs(b.x) - hw, h0 - T.y);
  vec3 c = vec3(0.), w = c;
  if (bo < .10) {
    vec3 k1 = mix(sd < 0. ? uAc : cy, RED, hit * .75), k2 = mix(sd < 0. ? cy : uAc, RED, hit * .75);
    if (bo < px) {
      w = mix(haze * .34, vec3(.016, .013, .034), smoothstep(0., .3, h0)) + haze * .8 * exp(bo * 230.); vec2 g = vec2((b.x + .09) * 62., h0 * 38.), id = floor(g), f = fract(g); float r = h2(id + sd * 7.);
      w += mix(mix(am, cy, step(.90, r)), RED * 1.1, hit) * smoothstep(.62 - heat * .2, .75 - heat * .2, r) * (D > 0. ? 0. : smoothstep(.12, .25, f.x) * smoothstep(.86, .74, f.x) * smoothstep(.2, .32, f.y) * smoothstep(.82, .7, f.y)) * (.62 + wo * .5);
      if (D > 0.) { float r1 = h2(vec2(id.x, 5.)); w += mix(mix(am, cy, step(.6, fract(r1 * 9.))), RED, hit) * r1 * r1 * smoothstep(0., .4, f.x) * smoothstep(1., .6, f.x) * .42; }
      a = smoothstep(px, -px, bo);
    }
    vec2 v = vec2(b.x, h0 - T.y + .165); float fr = box(v, vec2(.066, .078)); if (fr < 0.) w = vec3(.020, .012, .036) + k1 * .10;
    c = w * a;
    // abstract signs: rings over a wave, bars that breathe
    float d; if (sd < 0.) { d = min(abs(length(v - vec2(0., .018)) - .034), abs(length(v - vec2(0., .018)) - .016)); d = min(d, max(abs(v.y + .044 - .007 * sin(v.x * 110. + t * .9)), abs(v.x) - .046)); }
    else { float i = floor(v.x / .022 + .5), hh = .020 + .034 * (.5 + .5 * sin(t * .7 + i * 1.9)); d = max(abs(abs(v.x - i * .022) - .0045), abs(v.y) - hh); d = max(d, abs(v.x) - .056); }
    float pw = (.95 + wo * .5 + heat * .25 + uX.x * .3) * (D > 0. ? .8 : 1.);
    c += k2 * (smoothstep(.0050, .0020, d) * .95 + exp(-max(d, 0.) * 75.) * .28) * step(fr, 0.) * pw + k1 * (smoothstep(.0045, .0018, abs(fr)) * .9 + exp(-abs(fr) * 42.) * .26) * pw;
  }
  float Tr = 1. - a;
  // three rows of towers, near to far, so hidden ones cost nothing
  float nh; for (int j = 0; j < 3; j++) {
    if (Tr < .02) break;
    float fi = 2. - float(j), sc = 15. - fi * 4.2, x = s.x * sc + fi * 7.7 + 40., id = floor(x), fx = x - id, h = h2(vec2(id, 3. + fi));
    float top = (.15 + .11 * fi + h * (.20 + fi * .05)) * mix(.42, 1.12, smoothstep(.10, .78, abs((id + .5 - 40. - fi * 7.7) / sc))), gap = .05 + .05 * h, cx = min(fx - gap, 1. - gap * .4 - fx);
    top -= step(.62, h) * smoothstep(.17, .16, min(fx, 1. - fx)) * .035;
    a = smoothstep(px, -px, h0 - top) * smoothstep(-px, px, cx / sc), nh = step(.24, h) * step(h, .62) * step(.5, fi);
    vec3 nc = mix(h > .43 ? uAc : cy, RED, hit * .8); float sx = abs(fx - .22);
    if (h > .55 && h0 > top - .01 && h0 < top + .08) { float mx = abs(fx - .5) / sc; c += Tr * ne * exp(-length(vec2(mx, h0 - top - .052)) * 95.) * (.55 + .25 * sin(t * 1.1 + h * 40.) + li * .4); float m = smoothstep(.0024, .0012, mx) * step(h0, top + .05); c += Tr * m * vec3(.03, .02, .05); Tr *= 1. - m; }
    c += Tr * haze * exp(-h0 * (7. + fi * 5.)) * .16;
    if (a > 0.) {
      vec3 wall = mix(haze * (.62 - fi * .22), vec3(.018, .014, .036), smoothstep(.0, .22 + .10 * fi, h0) * (.45 + .25 * fi)) + haze * .5 * exp(-cx / sc * 260.) * (.4 + h0) + ne * smoothstep(top - .010, top, h0) * .16;
      vec2 g = vec2((fx - gap) * (6. + floor(h * 3.)), h0 * (54. - fi * 11.)), wd = floor(g), f = fract(g);
      float r = h2(wd + id * 17. + fi * 5.), lum = smoothstep(.62 - heat * .22, .74 - heat * .22, r), on = D > 0. ? 0. : smoothstep(.12, .22, f.x) * smoothstep(.86, .76, f.x) * smoothstep(.20, .32, f.y) * smoothstep(.82, .70, f.y);
      vec3 wc = mix(mix(am, cy, step(.88, r)), uAc, step(.955, r) + step(r, .70) * .35);
      wall += mix(wc, RED * 1.1, hit) * lum * on * (.30 + .22 * fi + hit * .35 + wo * .7) * (.8 + .2 * sin(t * .3 + r * 80.)) + mix(am, RED, hit) * .020;
      if (D > 0.) { float r1 = h2(vec2(wd.x, id + 5.)), r2 = h2(vec2(wd.x + 7., id)); wall += mix(mix(am, r2 > .75 ? uAc : cy, step(.55, r2)), RED, hit) * r1 * r1 * smoothstep(0., .4, f.x) * smoothstep(1., .6, f.x) * (.24 + .12 * fi) * smoothstep(top, top * .6, h0) * (1. + wo); }
      // neon signs down the front
      if (nh > .5) { float sy = smoothstep(top * .32, top * .35, h0) * smoothstep(top * .84, top * .82, h0), seg = D > 0. ? .8 : smoothstep(.12, .22, fract(h0 * 24.)); wall += nc * sy * (smoothstep(.060, .045, sx) * seg * .95 + exp(-sx * 7.) * .42) * (1. + heat * .4 + wo + li * .3); }
      c += Tr * a * wall; Tr *= 1. - a;
    }
  }
  if (Tr > .02) {
  // low clouds lit by the city
  float cl = fb2(vec2(s.x * 1.8 + t * .010, s.y * 4.6));
  vec3 k = mix(haze * 1.15, vec3(.020, .018, .060), smoothstep(0., .70, h0)) + haze * smoothstep(.38, .85, cl) * (.55 + heat * .3) * smoothstep(.05, .4, h0);
  k += cy * .06 * exp(-sq((s.x - .55) * 2.2)) * cl + RED * li * cl * cl * .25 * smoothstep(.1, .8, abs(p.x));
  // beams from the rooftops for attacks
  if (uL.y > .004) for (int i = 0; i < 4; i++) {
    float fi = float(i), sd = i < 2 ? -1. : 1., bx = sd * (.42 + .17 * mod(fi, 2.)), a = sd * (.12 + .34 * mod(fi, 2.)) + sin(t * .4 + fi * 2.) * .05, dx = abs(s.x - bx - a * h0), w = .006 + h0 * .035;
    k += mix(cy, uAc, mod(fi, 2.)) * exp(-sq(dx / w)) * (env(uO0, .85) * smoothstep(h0 - .2, h0, uO0.x * 2.6) + env(uO1, .85) * smoothstep(h0 - .2, h0, uO1.x * 2.6)) * .75 * exp(-h0 * .8);
  }
  // lights of slow traffic high between the towers
  { float yy = h0 - .455 - .02 * s.x, l = step(0., yy) * 2. - 1.; float u = s.x * 5. + l * (t + uW) * .10 + 30., i = floor(u); vec2 v = vec2((u - i - .5) / 5., abs(yy) - .012); if (h2(vec2(i, l + 3.)) > .45 && abs(yy) < .06) k += mix(l > 0. ? vec3(1., .25, .22) : vec3(.9, .95, 1.), RED, er) * (exp(-length(v) * 330.) + .15 * exp(-length(v) * 70.)) * .8; }
  c += Tr * k;
  }
  c += haze * exp(-h0 * 15.) * (.30 + heat * .2);
  if (D > 0.) { // the street: reflections stretched by the wet asphalt
    c = c * mix(.50, .95, wet) * exp(-D * 1.5) + vec3(.010, .009, .022) + haze * .12 * exp(-D * 9.); c += (uAc * wo + RED * wi) * (.10 + 2. * abs(rp));
  }
  // rain
  for (int i = 0; i < 2; i++) {
    float fi = float(i); vec2 g = vec2(p.x * (52. + fi * 34.) + p.y * 5., p.y * (2.6 + fi) + (t + uW) * (2.1 - fi * .4)), id = floor(g), f = fract(g);
    if (h2(id + fi * 19.) > .70 - li * .28) c += mix(vec3(.6, .7, 1.), ne, .45) * exp(-sq((f.x - .5) * 7.)) * smoothstep(0., .6, f.y) * smoothstep(1., .85, f.y) * (.07 + li * .06);
  }
  return c * mix(.36, 1., C);
}`
});
