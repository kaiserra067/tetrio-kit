// Inside a reactor: a glowing column behind the board, containment rings turning around it
TSkinLive.add({
  id: 'reaktor', name: 'Reactor', group: 'City and tech', color: '#3fc4ff', warp: [0.7, 3, 0.3],
  desc: 'Containment rings turn around a glowing core. Combos raise the core, attacks spin the rings, damage shakes them and danger starts the warning lights.',
  glsl: `
// one ring (a short cylinder band). side 1: the near half, dark outside; -1: the far half, lit inside. rgb + coverage
vec4 ring(vec2 q, float y0, float R, float hb, float a0, float side, float lit) {
  float x = q.x / R; if (abs(x) >= .999) return vec4(0.);
  float cx = sqrt(1. - x * x), yc = y0 + side * y0 * .40 * R * cx, dy = (q.y - yc) / hb;
  if (abs(dy) > 1.) return vec4(0.);
  float an = asin(x), u = ((side > 0. ? an : 3.14159 - an) + a0) * 24. / 6.28318, k = mod(floor(u), 24.), f = fract(u), h = h2(vec2(k, R * 31.));
  float ew = .02 / max(cx, .12), seam = smoothstep(ew + .03, ew, min(f, 1. - f)), lip = smoothstep(.76, .84, abs(dy));
  float slot = step(.30, h) * smoothstep(.14, .14 + ew * 2., f) * smoothstep(.86, .86 - ew * 2., f) * smoothstep(.40, .33, abs(dy));
  float lamp = step(mod(k, 4.), .5); vec2 lv = vec2((f - .5) * cx * R * .26, (dy) * hb);
  if (side < 0.) {
    vec3 c = uAc * (.14 + .72 * cx * cx) * (.55 + .45 * h) * (1. - .7 * seam) * (.35 + lit) * (1. - .75 * slot);
    c += mix(uAc, vec3(1.), .4) * lip * .30 * (.3 + lit) * cx; return vec4(c, 1.);
  }
  vec3 c = vec3(.026, .033, .044) * (.7 + .6 * h) * (1. - .6 * seam) * (.5 + 1.1 * cx);
  c += vec3(.05, .06, .075) * smoothstep(.10, .0, abs(dy + .80)) + uAc * (.10 + .30 * lit) * smoothstep(.12, .0, abs(dy - sign(-y0) * .97)) ;
  c += uAc * lit * .22 * exp(-abs(abs(dy) - .40) * 9.) * step(.30, h) * (1. - slot) * smoothstep(.04, .2, f) * smoothstep(.96, .8, f);
  if (lamp > .5 && h > -.1) {
    float l = length(lv), g = max(uX.y, min(uL.x, 1.) * .8), pu = .55 + .45 * sin(uT * 3.2 + k * 1.57);
    slot *= 0.; c *= .8; c += mix(vec3(1., .52, .12) * .35, RED * (.5 + 1.6 * pu), g) * (smoothstep(.012, .008, l) + .35 * exp(-l * 55.));
  }
  return vec4(c, 1. - slot * .96);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW, li = min(uL.x, 1.2), heat = uL.z;
  float sh = env(uI0, .55) * sin(uI0.x * 31.) + env(uI1, .55) * sin(uI1.x * 31.);
  float r = length(q * vec2(1., .8)), wo = outw(r), ax = abs(q.x);
  vec3 core = mix(uAc, vec3(.86, .97, 1.), .25 + heat * .45); core = mix(core, vec3(1., .22, .14), min(li, 1.) * .85);
  // the wall behind: ribs and plates, lit by the core
  float top = .10 - heat * .55 - uX.w * .3, lv = smoothstep(-.10, .16, q.y - top - .012 * sin(q.x * 9. + t * .8)), lum = .30 + .70 * lv + uL.y * .5 + heat * .3 + uX.x * .25;
  float an = asin(clamp(q.x / 1.08, -1., 1.)), wu = an * 9.5, wf = abs(fract(wu) - .5), wy = q.y * (1. + .4 * cos(an)) * 5. + h2(vec2(floor(wu), 3.)) * 3.;
  float plate = .6 + .5 * h2(vec2(floor(wu), floor(wy))), jo = smoothstep(.0, .05, min(fract(wy), 1. - fract(wy)) ) * smoothstep(.50, .455, wf);
  vec3 c = vec3(.010, .014, .022) + mix(uAc, RED, min(li, 1.) * .6) * .20 * 1.35 * plate * (.35 + .65 * jo) * exp(-max(ax - .30, 0.) * 2.6) * lum;
  c += uAc * .16 * smoothstep(.035, .0, abs(wf - .44)) * exp(-ax * 1.8) * lum;
  // far halves of the rings
  float Y[4]; Y[0] = -.37; Y[1] = -.145; Y[2] = .135; Y[3] = .37;
  vec2 v = q;
  for (int i = 0; i < 4; i++) {
    float fi = float(i), odd = mod(fi, 2.), R = i == 0 || i == 3 ? .80 : .66, y = Y[i] + sh * .016 * (odd * 2. - 1.) + .004 * sin(t * .5 + fi * 2.);
    vec4 k = ring(v + vec2(sh * .010, sh * .020 * q.x * (1. - odd * 2.)), y, R, i == 0 || i == 3 ? .046 : .034, (odd * 2. - 1.) * w * (.05 + .02 * fi) + fi, -1., lum * .55 + wo * 1.2);
    c = mix(c, mix(k.rgb, dot(k.rgb, vec3(.3, .4, .3)) * vec3(1.9, .42, .34), min(li, 1.) * .7), k.a);
  }
  // the core: a column of plasma, dark behind the board, bright at its edge
  float W = .325, e = ax / W;
  if (e < 1.) {
    float ca = asin(q.x / W), fl = fb2(vec2(ca * 3.2 + sin(t * .2), q.y * 4. + w * .55)) * .6 + vn(vec2(ca * 11., q.y * 9. + w * 1.1)) * .4;
    float rim = smoothstep(.55, 1., e); c = core * (.03 + .95 * rim * rim * (.35 + fl)) * lum;
    c += core * exp(-sq((q.y - top + sqrt(1. - e * e) * .03) * 26.)) * .55 * mix(.2, 1., rim);
    c += vec3(.8, .95, 1.) * smoothstep(.035, .0, 1. - e) * .30 * lum;
  }
  c += core * exp(-max(ax - W, 0.) * 7.5) * step(1., e) * .55 * lum * (.8 + .2 * sin(t * .9 + q.y * 5.));
  // energy leaving, and rising motes
  c += mix(core, vec3(1.), .3) * wo * .34 * (.5 + .5 * smoothstep(.3, .0, abs(fract(q.y * 7. + .5) - .5)));
  vec2 g = vec2(q.x * 15., q.y * 9. + w * .35); vec2 id = floor(g); id.y = mod(id.y, 301.); float hh = h2(id);
  if (hh > .80 && e > 1.) c += core * smoothstep(.10, .0, length((fract(g) - .5 - (vec2(h2(id + 4.), h2(id + 8.)) - .5) * .6) * vec2(1., .6))) * .5 * (.5 + .5 * sin(t + hh * 50.)) * lum;
  // near halves
  for (int i = 0; i < 4; i++) {
    float fi = float(i), odd = mod(fi, 2.), R = i == 0 || i == 3 ? .80 : .66, y = Y[i] + sh * .016 * (odd * 2. - 1.) + .004 * sin(t * .5 + fi * 2.);
    vec4 k = ring(v + vec2(sh * .010, sh * .020 * q.x * (1. - odd * 2.)), y, R, i == 0 || i == 3 ? .046 : .034, (odd * 2. - 1.) * w * (.05 + .02 * fi) + fi, 1., lum * .7 + wo * 1.5);
    c = mix(c, k.rgb, k.a * mix(.75, 1., C));
  }
  c += RED * (inw(r) * .24 + li * .05 * C + uX.y * .05 * C * (.5 + .5 * sin(t * 1.6 + sign(q.x) * 1.5)));
  return c * mix(.42, 1., C);
}`
});
