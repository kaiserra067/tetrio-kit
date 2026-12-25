// Cats on the rooftops
TSkinLive.add({
  id: 'kediler', name: 'Rooftop cats', group: 'Cute', color: '#ffd98a', warp: [0.3, 0.8, 0.4],
  desc: 'Cats sit on the rooftops under a big moon. Attacks send paw prints outward, damage arches their backs and turns their eyes red.',
  glsl: `
float fl(float d) { return smoothstep(.002, -.002, d); }
vec3 stars(vec2 p, float t) {
  vec2 g = p * 26., id = floor(g); float h = h2(id);
  if (h < .86) return vec3(0.);
  return mix(vec3(1., .85, .95), vec3(.8, .9, 1.), h2(id + 9.)) * smoothstep(.11, .0, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 5.)))) * (.40 + .25 * sin(t * .9 + h * 90.));
}
float star(vec2 z, float r) { float a = atan(z.x, -z.y), k = 6.28318 / 5.; a = abs(mod(a + k * .5, k) - k * .5); vec2 w = length(z) * vec2(cos(a), sin(a)); return dot(w - vec2(r, 0.), vec2(.588, .809)) * .9; }
float roofY(float k) { return .80 - .17 * h2(vec2(k, 3.)) * step(1.5, abs(k)) + .10 * step(abs(k), 1.5); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), ax = abs(p.x), sd = p.x < 0. ? -1. : 1.;
  vec3 mc = mix(vec3(1., .88, .66), vec3(1., .42, .34), er * .7);
  vec3 c = mix(vec3(.030, .030, .105), vec3(.23, .15, .32), smoothstep(.05, .85, p.y)) + stars(p, t) * smoothstep(.7, .3, p.y);
  vec2 m = p - vec2(-.56, .33); float r = length(m);
  c += mc * (exp(-max(r - .2, 0.) * 7.) * .22 + exp(-r * 2.2) * .12);
  float cr = smoothstep(.052, .044, length(m - vec2(.07, -.08))) + smoothstep(.034, .028, length(m - vec2(-.09, -.03))) + smoothstep(.026, .020, length(m - vec2(.02, .06)));
  c = mix(c, mc * (.80 - .10 * cr - .5 * r), fl(r - .205));
  c = mix(c, vec3(.34, .24, .42), smoothstep(.52, .78, fb2(vec2(p.x * 2. + t * .012, p.y * 7.))) * .45 * smoothstep(.7, .3, p.y));
  // paw prints, lit by the attack wave
  vec2 g = vec2(ax * 6.5, p.y * 6.5), id = floor(g); float w = outw(length(q)) + at * .22, pr = inw(length(q));
  if (h2(id + sd * 9.) > .35 && w > .01) {
    vec2 z = (fract(g) - .5) * rot(1.2 + (h2(id + 2.) - .5)) * 3.4; float d = length((z - vec2(0., .28)) * vec2(.85, 1.)) - .40;
    vec2 a = vec2(abs(z.x), z.y); d = min(d, length(a - vec2(.20, -.46)) - .17); d = min(d, length(a - vec2(.56, -.12)) - .16);
    c += vec3(1., .66, .76) * smoothstep(.05, -.05, d) * min(w, 1.) * .60 * smoothstep(.3, .5, ax);
  }
  c += RED * pr * .16 * C;
  // stars of an all clear
  if (uX.w > .01) { vec2 G = vec2(p.x * 7., 0.); float k = floor(G.x), hk = h2(vec2(k, 1.)); G.y = p.y * 7. - T * (.9 + hk * .5) + hk * 20.; vec2 I = floor(G);
    if (h2(I) > .5) c = mix(c, vec3(1., .86, .45), smoothstep(.02, -.02, star((fract(G) - .5) * rot(t * .5 + hk * 6.), .32)) * uX.w * smoothstep(.3, .45, ax)); }
  // houses
  float fk = p.x * 4., k = floor(fk + .5), dx = p.x - k * .25, ry = roofY(k), rf = ry + max(abs(dx) - .035, 0.) * .62;
  float far = .76 + .05 * sin(floor(p.x * 9.) * 2.4) + .10 * (1. - smoothstep(.1, .5, ax)); c = mix(c, vec3(.13, .09, .21), fl(far - p.y));
  if (p.y > rf - .004) {
    float v = p.y - rf, wall = ry + .105; vec3 b = mix(vec3(.17, .095, .20), vec3(.13, .10, .24), h2(vec2(k, 8.)));
    b *= .85 + .25 * smoothstep(.25, .75, abs(fract((p.y - rf) * 34.) - .5) * 2.);
    if (p.y > wall) { b = vec3(.085, .062, .145); vec2 wn = vec2(abs(dx) - .052, mod(p.y - wall - .055, .13) - .02); float on = step(.4, h2(vec2(k * 3. + step(0., dx), floor((p.y - wall - .055) / .13))));
      float wd = max(abs(wn.x) - .021, abs(wn.y) - .027) - .004; b = mix(b, mix(vec3(.13, .10, .20), mix(vec3(1., .72, .36), RED, er * .4) * .72, on), fl(wd)); b *= 1. - .6 * fl(min(abs(wn.x), abs(wn.y)) - .0015) * fl(wd); }
    b += mc * smoothstep(.012, .0, v) * .22; c = mix(c, b, smoothstep(-.002, .002, v));
  }
  // one cat on each roof beside the board
  for (int i = 0; i < 4; i++) {
    float f = float(i), s = f < 1.5 ? -1. : 1., kk = s * (2. + mod(f, 2.)), hh = h2(vec2(kk, 5.)), sc = .070 + .012 * hh, tn = hh > .5 ? 1. : -1.;
    vec2 z = vec2(p.x - kk * .25, roofY(kk) + .006 - p.y) / sc; if (abs(z.x) > 2. || z.y < -.2 || z.y > 3.) continue;
    z.y /= 1. + er * .22 + .012 * sin(t * 1.1 + f * 2.); 
    float tw = .06 * sin(t * .35 + f * 2.); vec2 H = z - vec2(tw, 1.50 - er * .10);
    float d = length((z - vec2(0., .50)) * vec2(1.05 - .10 * er, .80)) - .56; d = min(d, length((z - vec2(0., .95 + er * .12)) * vec2(1.1, 1.)) - .36 - er * .10); d = max(d, -z.y);
    d = min(d, length(H * vec2(.90, 1.10)) - .46);
    vec2 e = vec2(abs(H.x) - .29, H.y - .26); d = min(d, max(abs(e.x + e.y * .02) * 1.75 + e.y - .40, -e.y - .1) * .5);
    float yy = clamp(z.y, .12, 1.25 + er * .35), tx = tn * (.38 + .50 * sin(yy * 1.9) + (.20 + at * .12) * yy * sin(t * .8 + f * 1.9 + yy * 1.6)); d = min(d, length(vec2(z.x - tx, z.y - yy) * vec2(.85, 1.)) - .10 - er * .04);
    vec3 b = mix(vec3(.052, .036, .092), vec3(.11, .06, .10), step(.7, h2(vec2(f, 2.)))) + mc * smoothstep(-.10, 0., d) * .30;
    float bl = 1. - .93 * smoothstep(.965, .99, sin(t * .55 + f * 1.7 + hh * 5.)); vec2 y = vec2(abs(H.x) - .19, (H.y + .02) / bl);
    float ey = smoothstep(.115, .080, length(y * vec2(1.05, .9)));
    b = mix(b, mix(mix(vec3(1., .85, .35), vec3(.60, 1., .62), step(.5, h2(vec2(f, 4.)))), vec3(1., .16, .12), er) * (1. - .85 * smoothstep(.05, .03, length(y * vec2(1.7, .8)))), ey);
    b = mix(b, vec3(.95, .50, .58), smoothstep(.055, .03, length((H + vec2(0., .15)) * vec2(.8, 1.2)))); b += vec3(.9, .35, .42) * exp(-sq(length(vec2(abs(H.x) - .30, H.y + .16)) / .09)) * .28;
    c = mix(c, b, fl(d * sc));
  }
  return c * mix(.42, 1., C);
}`
});
