// Deep sea
TSkinLive.add({
  id: 'derin', warp: [0.4,1.6,1],
  glsl: `
// one jellyfish: v around its bell, sizes in bell radii; returns light, y = rim mask
vec2 jelly(vec2 v, float ph, float sd) {
  float pu = sin(ph), sw = .10 * pu; v.x /= 1. - sw; v.y /= 1. + sw;
  float r = length(v * vec2(1., 1.12)), top = step(v.y, .30 + .05 * sin(v.x * 17.));
  float bell = smoothstep(1., .93, r) * top, rim = exp(-sq((r - .95) * 11.)) * smoothstep(.42, .2, v.y);
  float ribs = pow(abs(sin(atan(v.x, 1.25 - v.y) * 13.)), 5.) * bell * smoothstep(.1, .9, r), core = exp(-dot(v - vec2(0., -.12), v - vec2(0., -.12)) * 5.5);
  float skirt = exp(-sq((v.y - .30 - .05 * sin(v.x * 17.)) * 15.)) * smoothstep(1., .85, abs(v.x));
  float l = bell * .20 + rim * .75 + ribs * .16 + core * .75 + skirt * .7, y = v.y - .25;
  if (y > 0. && y < 4.4) {
    float len = smoothstep(4.4, .4, y), th = 0.;
    for (int k = 0; k < 6; k++) {
      float fk = float(k), x = (fk - 2.5) * .29 * (1. - y * .06) + sin(y * 1.9 - ph * 1.0 + fk * 1.7 + sd * 9.) * (.05 + y * .075), arm = step(1.5, fk) * step(fk, 3.5);
      float wd = arm > .5 ? .085 * (1. + .5 * sin(y * 15. + fk * 2. - ph)) * smoothstep(3.1, .3, y) : .020;
      th += (arm > .5 ? .34 : .50) * exp(-sq((v.x - x) / (wd + .006))) * (arm > .5 ? smoothstep(3.1, .8, y) : 1.);
    }
    l += th * len;
  }
  return vec2(l, core);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = uT + uW, heat = uL.z, li = min(uL.x, 1.2), r0 = length(q);
  // damage comes up from below as a pressure wave
  float rb = length(vec2(p.x * .75, p.y - 1.25)), wi = 0.;
  wi += env(uI0, 1.) * exp(-sq((rb - .12 - uI0.x * .95) / (.05 + .08 * uI0.y))); wi += env(uI1, 1.) * exp(-sq((rb - .12 - uI1.x * .95) / (.05 + .08 * uI1.y)));
  float wo = outw(r0); vec2 b = p + q / max(r0, .05) * (wo * -.03) + vec2(0., wi * .035);
  float n = fb2(b * vec2(1.6, 2.2) + vec2(t * .015, -t * .02));
  vec3 vio = vec3(.62, .30, 1.), c = mix(vec3(.010, .075, .125), vec3(.002, .008, .022), smoothstep(-.05, .85, b.y + (n - .5) * .25));
  // light from the surface
  float sx = b.x + b.y * .28, ry = vn(vec2(sx * 5. / (1. + b.y * .6) + t * .05, t * .07)) * vn(vec2(sx * 13. / (1. + b.y * .6) - t * .06, 4.));
  c += mix(uAc, vec3(.5, 1., .9), .3) * ry * ry * exp(-b.y * 2.5) * (.85 + heat * .7);
  c += mix(uAc * .5, vec3(1., .5, .25), .25) * n * n * heat * .22;
  c += RED * li * n * n * .42 * smoothstep(.1, 1., b.y + abs(p.x) * .35);
  // jellyfish
  for (int i = 0; i < 6; i++) {
    float fi = float(i), sd = fract(fi * .618 + .31), side = mod(fi, 2.) < 1. ? -1. : 1., S = i < 2 ? .098 : (i < 4 ? .058 : .034), ph = w * (1.05 - S * 3.) + fi * 2.3;
    float lane = i < 2 ? .68 : (i < 4 ? .45 + .03 * fi : .84), yy = i < 2 ? .27 + fi * .24 + .10 * sin(w * .09 + fi * 2.) : 1.25 - mod(w * (.006 + .10 * S) + fi * .37, 1.60);
    vec2 o = vec2(side * lane + sin(w * .11 + fi * 1.7) * .035, yy - sin(ph) * S * .12), v = rot(sin(w * .13 + fi) * .22) * (b - o) / S;
    if (abs(v.x) > 2.6 || v.y < -2.2 || v.y > 4.8) continue;
    vec2 j = abs(v.x) < 1.6 && v.y > -1.3 ? jelly(v, ph, sd) : vec2(exp(-dot(v, v) * 5.) * .6, 0.); vec3 jc = mix(mix(uAc, vio, sd), vec3(1., .62, .35), heat * .35 * sd); float hit = min(li + wi, 1.);
    jc = mix(jc, RED * 1.1, hit * .85);
    float dim = i < 2 ? 1. : (i < 4 ? .55 : .32), gl = exp(-dot(v, v) * .55) * .16;
    c += (jc * (j.x * .72 + gl) + mix(jc, vec3(1.), .5) * j.y * .30) * dim * (.85 + wo * 1.5 + hit * .4 + heat * .25);
  }
  // plankton: a few always, a cloud of them where the attack passes
  for (int i = 0; i < 3; i++) {
    float fi = float(i), s = 17. + fi * 12.; vec2 g = b * s + vec2(sin(t * .2 + fi * 2.) * .6 + fi * 9., w * (.10 + fi * .05)), id = floor(g); float h = h2(id + fi * 23.); if (h < .42) continue;
    vec2 o = vec2(fract(h * 73.1), fract(h * 191.7)) * .6 + .2; float d = length(fract(g) - o), base = step(.86, h) * (.35 + .3 * sin(t * (.6 + h) + h * 70.));
    float wake = (wo * 1.5 + min(uL.y, 1.) * .35 * smoothstep(1.2, .3, abs(r0 - .5)) + heat * .30) * step(.42, h);
    c += mix(uAc, vec3(.75, 1., .95), fract(h * 37.9) * .7) * ((1. - smoothstep(0., .07, d)) * .9 + exp(-d * d * 55.) * .30) * (base + wake) * (1. - fi * .22);
  }
  c += RED * wi * (.10 + n * .34) + uAc * wo * (.03 + n * .12);
  // weed at the bottom
  if (p.y > .68) for (int i = 0; i < 2; i++) {
    float fi = float(i), sc = 15. - fi * 5., y = 1.02 - p.y, x = p.x * sc + sin(y * 7. - t * .5 + p.x * 3. + fi) * y * (1.6 + wi * 2.) + fi * 5., id = floor(x), h = h2(vec2(id, 41. + fi));
    float top = (.05 + .20 * h) * smoothstep(.16, .85, abs(p.x)) * (1. + fi * .25) + .015, wd = .30 * (1. - y / max(top, .01)) + .05 * sin(y * 60. + h * 9.);
    float m = step(y, top) * smoothstep(wd, wd - .09, abs(fract(x) - .5));
    c = mix(c, vec3(.003, .012, .020) + uAc * (.018 * (1. - fi) + .30 * smoothstep(.86, 1., y / top) * (.3 + heat + wo * 2.)) + RED * li * .05, m);
  }
  return c * mix(.50, 1., C);
}`
});
