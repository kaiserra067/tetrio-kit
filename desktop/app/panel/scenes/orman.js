// Fog between tall trunks
TSkinLive.add({
  id: 'orman', name: 'Foggy forest', group: 'Nature', color: '#a8e6c8', warp: [.4, 1.4, 1],
  desc: 'Light shafts in a foggy forest. Damage wakes red eyes between the trunks, attacks push the fog away, line clears let more light in.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
float eyes(vec2 p, vec4 e, float k) {
  float s = mod(k, 2.) < 1. ? e.w : -e.w; if (p.x * s < .2) return 0.; float h = fract(e.z * 7.7 + k * .618), g = fract(h * 9.3 + .2), a = e.x - k * .06, S = .013 + .013 * g;
  vec2 v = p - vec2(s * (.34 + .50 * h), .40 + .34 * g); if (dot(v, v) > .04) return 0.;
  float op = smoothstep(0., .16, a) * smoothstep(2.6, 1.3, e.x) * smoothstep(k * .11, k * .11 + .12, e.y); if (op <= 0.) return 0.;
  v /= S; v.x = abs(v.x) - 1.35; v = rot(-.38) * v; float d = length(v * vec2(1., 2.3 / max(op, .1)));
  return op * (smoothstep(1., .72, d) * (1. - .75 * smoothstep(.34, .16, abs(v.x))) * 1.3 + .42 * exp(-d * .85)) * smoothstep(.2, .14, length(p - vec2(s * (.34 + .50 * h), .40 + .34 * g)));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, px = 1.2 / uR.y, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, ax = abs(p.x), r = length(q), wv = outw(r), more = min(1.3, uX.x * .7 + heat * .45 + uX.w * .8), clr = min(1., wv + uL.y * .45);
  vec3 lig = mix(mix(uAc, vec3(1., .92, .66), .45 + heat * .25), RED, er * .72), fog = mix(uAc * vec3(.21, .30, .32), vec3(.33, .060, .050), er * .80);
  // two clearings where the light falls in
  float g1 = exp(-sq((p.x + .56) * 2.3) - sq((p.y - .22) * 1.7)), g2 = exp(-sq((p.x - .64) * 2.6) - sq((p.y - .30) * 1.9)), gl = g1 + g2 * .8;
  float sx = p.x + p.y * .40, sh = vn(vec2(sx * 5.2 + t * .013, t * .045)) * .62 + .38 * n1(sx * 17. - t * .03, 7.), n = vn(vec2(p.x * 2.6 + t * .035, p.y * 5.5 - t * .010)), n2 = vn(vec2(p.x * 6.1 - t * .05 + n * 1.5, p.y * 12.));
  sh = smoothstep(.42, .82, sh) * smoothstep(1.02, .20, p.y) * (.55 + .6 * n);
  vec3 beam = lig * sh * (.20 + .75 * gl) * (.46 + more * .32 + wv * .45), c = vec3(0.); float Tr = 1.;
  // near to far: hidden rows cost nothing
  for (int j = 0; j < 4; j++) {
    float f = 4. - float(j), nr = f * .25, sc = 14.6 - f * 2.85, x = p.x * sc + f * 5.3 + .03 * sin(p.y * 4.6 + f * 9.), id = floor(x), h = h2(vec2(id, f + 3.)), k = h2(vec2(id, f + 21.)), m = 0., xc = (id + .5 - f * 5.3) / sc;
    float gy = .70 + f * .070 + .022 * sin(p.x * (4. + f) + f * 3.) - .05 * smoothstep(.3, .9, ax), y = gy - p.y, rf = 0.; bool on = j > 0 || abs(xc) > .46;
    if (j == 1 && li > .01) { float e = 0.; for (int i = 0; i < 6; i++) { e += eyes(p, uI0, float(i)); e += eyes(p, uI1, float(i)); } c += Tr * mix(RED, vec3(1., .72, .30), clamp(e - .35, 0., 1.)) * e; }
    if (y > -.03 && on) {
      float dx = x - id - .5 - (h - .5) * .46 - (k - .5) * .16 * (p.y - .5), wd = (.072 + .075 * k) * (1. + .35 * smoothstep(.1, 1., p.y)) + .10 * exp(-max(y, 0.) * 26.) + .005 * sin(p.y * 47. + id * 9.), e = px * sc;
      m = smoothstep(e, -e, abs(dx) - wd); rf = clamp(dx / wd, -1., 1.) * (p.x < .04 ? 1. : -1.);
      // bare branches, slanting up
      if (p.y < .62 && abs(dx) < .49) { float s = step(0., dx), by = p.y * (5.5 - f * .5) + abs(dx) * 1.5 * (.6 + .5 * k) + h * 9. + s * .43, bi = floor(by), len = (h2(vec2(bi + id * 7., f + s)) - .35) * .75, bw = .050 * (1. - abs(dx) / max(len, .01)); if (len > .02 && abs(dx) < len) m = max(m, smoothstep(bw, bw * .4, abs(by - bi - .5))); }
    }
    rf *= m;
    // crowns above, ferns below
    float cw = (.045 + .13 * smoothstep(.1, .9, ax)) * (.7 + nr * .5);
    if (p.y < cw + .15) { float cn = vn(p * vec2(9., 11.) * (1.5 - nr * .5) + f * 5.) * .6 + .4 * vn(p * vec2(31., 35.) * (1.3 - nr * .4) + vec2(sin(t * .4 + p.y * 9.) * .15, f)); m = max(m, smoothstep(.0, .010 + .02 * nr, cw + (cn - .5) * .30 - p.y)); }
    float top = 0.; if (y < .078 + nr * .09) { float fx = p.x * (9. - f) + f * 4., fr = .018 + (.028 + .065 * nr) * n1(fx, f) + (.014 + .026 * nr) * abs(sin(fx * 7. + y * 26. + 2. * sin(fx * 2.3))) + .010 * nr * abs(sin(fx * 23. - y * 60.)); m = max(m, smoothstep(px, -px, y - fr)); top = exp(-abs(fr - y) * 60.) * step(.0, m); }
    if (m > .003) {
      vec3 tr = mix(fog * .80, vec3(.012, .022, .023), sqrt(nr)) + lig * (.05 + gl * (.10 + .34 * sq(max(-rf, 0.)))) * (1. - nr * .62) * (1. + more * .5 + wv * 1.3) * (.7 + .5 * n2) + lig * top * gl * .13 * (1. - nr * .4);
      c += Tr * m * tr; Tr *= 1. - m; if (Tr < .02) break;
    }
    if (j < 3) { // light and a sheet of fog behind this row
      c += Tr * beam * (j < 1 ? .16 : j < 2 ? .22 : .42);
      float d = (.30 + .085 * float(j)) * smoothstep(.10, .90, (float(j) == 1. ? n2 * .5 + n * .5 : n) * .85 + p.y * .60 - .10) * (1. - clr * .8); c += Tr * d * (fog * (1.05 + .9 * n) + lig * (.04 + .13 * gl) + lig * wv * n * .2); Tr *= 1. - d;
    }
  }
  if (Tr > .02) c += Tr * (mix(fog * 1.45, fog * .75, smoothstep(.05, 1., p.y + ax * .10)) + lig * gl * (.25 + more * .08) + beam * .5);
  // dust turning in the light
  { vec2 g = p * 14. + vec2(t * .07 + sin(t * .19 + p.y * 5.) * .3, t * .05), id = floor(g); float h = h2(id), th = .62 - more * .3; if (h > th) c += lig * exp(-dot(fract(g) - .3 - .4 * vec2(h2(id + 2.), h2(id + 6.)), fract(g) - .3 - .4 * vec2(h2(id + 2.), h2(id + 6.))) * 330.) * smoothstep(th, th + .08, h) * (.10 + .45 * gl + sh * .5 + more * .25) * (.6 + .4 * sin(t * .8 + h * 70.)); }
  c += RED * inw(r) * .10 * C;
  return c * mix(.30, 1., C);
}`
});
