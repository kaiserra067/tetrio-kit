// Skyline in the rain, mirrored in a wet street
TSkinLive.add({
  id: 'neon', warp: [0.5,1.5,0.8],
  glsl: `
vec3 scene(vec2 p, vec2 q, float C) {
  float gy = .74, t = uT, heat = uL.z, li = min(uL.x, 1.2), ax = abs(p.x), below = step(gy, p.y);
  float D = p.y - gy, r0 = length(q), wi = inw(r0 * .95), wo = outw(r0);
  vec2 s = p; float mir = 1.;
  if (D > 0.) {
    float rp = (vn(vec2(p.x * 9., p.y * 60. - t * .9)) - .5) * (.012 + D * .10) + wo * .02;
    s.x += rp; s.y = gy - D * 1.55 - abs(rp) * .8; mir = .62 * exp(-D * 2.6);
  }
  float h0 = gy - s.y;
  vec3 cy = vec3(.16, .75, 1.), am = vec3(1., .66, .32);
  // sky
  float cl = fb2(vec2(s.x * 2.2 + t * .012, s.y * 3.6));
  vec3 c = mix(vec3(.052, .020, .075), vec3(.010, .010, .030), smoothstep(0., .62, h0));
  c += uAc * exp(-h0 * 5.2) * (.26 + heat * .30) + uAc * cl * cl * .12 * (1. + heat);
  c += RED * li * (.05 + cl * cl * .40) * smoothstep(.1, .8, ax);
  // rooftop beams for attacks
  for (int i = 0; i < 4; i++) {
    float fi = float(i), sd = i < 2 ? -1. : 1., bx = sd * (.42 + .17 * mod(fi, 2.)), a = sd * (.12 + .34 * mod(fi, 2.)) + sin(t * .4 + fi * 2.) * .05;
    float dx = abs(s.x - bx - a * h0), w = .006 + h0 * .035;
    float e0 = env(uO0, .85) * smoothstep(h0 - .2, h0, uO0.x * 2.6), e1 = env(uO1, .85) * smoothstep(h0 - .2, h0, uO1.x * 2.6);
    c += mix(cy, uAc, mod(fi, 2.)) * exp(-sq(dx / w)) * (e0 + e1 + uL.y * .1) * .95 * exp(-h0 * .8);
  }
  // three rows of towers, far to near
  for (int i = 0; i < 3; i++) {
    float fi = float(i), sc = 15. - fi * 4.2, x = s.x * sc + fi * 7.7 + 40., id = floor(x), fx = fract(x), h = h2(vec2(id, 3. + fi));
    float top = (.13 + .11 * fi + h * (.20 + fi * .05)) * mix(.42, 1.12, smoothstep(.10, .78, abs((id + .5 - 40. - fi * 7.7) / sc)));
    float gap = .05 + .05 * h; top -= step(.62, h) * step(abs(fx - .5), .5) * smoothstep(.18, .17, min(fx, 1. - fx)) * .035;
    if (h0 > top || fx < gap || fx > 1. - gap * .4) {
      // antenna light
      float mx = abs(fx - .5) / sc; if (h > .55 && h0 < top + .05 && h0 > top) c = mix(c, vec3(.02, .015, .04), smoothstep(.0022, .0012, mx));
      float bl = h > .55 ? exp(-(sq(fx - .5) / sc / sc + sq(h0 - top - .052)) * 9000.) : 0.; c += mix(uAc, RED, .6) * bl * (.45 + .35 * sin(t * 1.4 + h * 40.) + li);
      continue;
    }
    vec3 wall = mix(vec3(.040, .022, .070), vec3(.012, .010, .024), fi * .5) * (1. + .5 * exp(-h0 * 6.));
    wall += uAc * smoothstep(top - .012, top, h0) * .05;
    vec2 g = vec2((fx - gap) * (6. + floor(h * 3.)), h0 * (62. - fi * 13.)), wd = floor(g), f = fract(g);
    float r = h2(wd + id * 17. + fi * 5.), on = smoothstep(.66 - heat * .22, .70 - heat * .20, r) * step(.18, f.x) * step(f.x, .80) * step(.28, f.y) * step(f.y, .74);
    vec3 wc = mix(mix(am, cy, step(.90, r)), uAc, step(.955, r) + step(r, .73) * .55);
    float hit = clamp(li * smoothstep(.2, .7, ax) + wi * 1.5, 0., 1.);
    wall += mix(wc, RED * 1.15, hit) * on * (.34 + .20 * fi + hit * .55 + wo * 1.1) * (.7 + .3 * sin(t * .3 + r * 80.));
    // neon signs
    if (h > .24 && h < .60 && i > 0) {
      float sx = abs(fx - .22), sy = step(top * .35, h0) * step(h0, top * .82), seg = step(.22, fract(h0 * 30.));
      vec3 nc = mix(h > .43 ? uAc : cy, RED, hit * .8);
      wall += nc * sy * (step(sx, .045) * seg * .95 + exp(-sx * 9.) * .34) * (1. + heat * .5 + wo * 1.5 + li * .4);
    }
    c = wall;
  }
  c += uAc * exp(-h0 * 16.) * (.10 + heat * .10);
  if (D > 0.) { c = c * mir + vec3(.006, .006, .014); c += (uAc * wo + RED * wi) * .22; }
  // rain
  for (int i = 0; i < 2; i++) {
    float fi = float(i); vec2 g = vec2(p.x * (52. + fi * 34.) + p.y * 5., p.y * (2.6 + fi) + (t + uW) * (2.9 - fi * .5)), id = floor(g), f = fract(g);
    c += mix(vec3(.6, .7, 1.), mix(uAc, RED, min(li, 1.)), .45) * step(.70 - li * .28, h2(id + fi * 19.)) * exp(-sq((f.x - .5) * 7.)) * smoothstep(0., .6, f.y) * smoothstep(1., .85, f.y) * (.07 + li * .08);
  }
  return c * mix(.50, 1., C);
}`
});
