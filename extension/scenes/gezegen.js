// A ringed giant over the horizon of an icy moon
TSkinLive.add({
  id: 'gezegen', name: 'Ringed planet', group: 'Nature', color: '#8fb4ff', warp: [.8, 3, .6],
  desc: 'A ringed giant over an icy moon. Damage is a meteor shower that hits the ice, attacks and line clears light up the rings.',
  glsl: `
// one meteor: x = trail in the sky, y = light of its impact on the ground
vec2 meteor(vec2 p, vec4 e, float k) {
  float s = mod(k, 2.) < 1. ? e.w : -e.w, h = fract(e.z * 5.3 + k * .618), g = fract(h * 7.7 + .4), a = e.x - k * .075; if (e.y < .01 || a < 0. || a > 2.4) return vec2(0.); float on = smoothstep(k * .18, k * .18 + .15, e.y); if (on <= 0.) return vec2(0.);
  vec2 H = vec2(s * (.42 + .42 * h), .82 + .13 * g), d = normalize(vec2(-s * .42, 1.)), v = p - H; float fall = .30, l = dot(v, d) + (fall - a) * 2.6, w = abs(dot(v, vec2(-d.y, d.x)));
  float tr = exp(l * 6.) * step(l, 0.) * exp(-w * (230. - 90. * g)) * 1.5 * step(p.y, H.y) * smoothstep(fall + .45, fall, a), hd = exp(-length(vec2(l, w)) * 60.) * step(a, fall);
  float b = max(a - fall, 0.), r = length(v * vec2(1., 3.2)), im = step(fall, a) * smoothstep(0., .07, b) * (exp(-r * (9. + b * 10.)) * exp(-b * 2.2) * 1.3 + exp(-sq((r - b * .42) * 34.)) * exp(-b * 2.8) * .8);
  float up = v.y < 0. ? exp(-sq(v.x / (.012 + -v.y * .5)) + v.y * 13. / (.3 + b)) * exp(-b * 2.6) * step(fall, a) * smoothstep(0., .07, b) : 0.;
  return vec2(tr + hd * .8 + up * .7, im) * on;
}
// ice crags: room under the slope, side
vec2 crag(vec2 p, float sc, float seed, float lift) {
  float x = p.x * sc + seed * 5.1, i0 = floor(x), f = 9.; vec2 o = vec2(-9., 0.);
  for (int k = -1; k <= 1; k++) {
    float id = i0 + float(k), h = h2(vec2(id, seed)), c = id + .5 + (h2(vec2(id, seed + 3.)) - .5) * .6, top = (.25 + .85 * h * h) * lift, dx = x - c - (h - .5) * p.y * 2.2, y = top * (1. - abs(dx) / (.60 + .25 * h)) - p.y;
    if (y > 0. && (o.x < 0. || top < f)) { o = vec2(y, dx); f = top; }
  }
  return o;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, ax = abs(p.x), flare = min(1.4, uX.x * .7 + uX.w + heat * .3);
  vec3 ice = mix(uAc, vec3(.85, .95, 1.), .45), warm = vec3(1., .74, .46), vio = vec3(.42, .24, .72);
  float hy = .805 - .035 * cos(p.x * 1.6), D = p.y - hy - (vn(vec2(p.x * 6., 8.)) - .5) * .014; vec3 c = vec3(0.), sky = mix(ice, RED, er * .55);
  if (D <= 0.) {
  // sky
  float neb = fb2(p * vec2(2.1, 3.) + 4.); c = mix(vec3(.005, .007, .022), vec3(.022, .024, .070), smoothstep(0., .8, p.y)) + mix(vio, uAc, neb) * neb * neb * .15;
  for (int i = 0; i < 2; i++) { float s = 30. + float(i) * 26.; vec2 g = p * s, id = floor(g); float h = h2(id + float(i) * 7.);
    if (h > .86) c += mix(vec3(1.), ice, h2(id + 1.)) * (1. - smoothstep(0., .085, length(fract(g) - .25 - .5 * vec2(h2(id + 3.), h2(id + 5.))))) * (.42 + .30 * sin(t * (.6 + h) + h * 90.)) * (h - .72) * 5.; }
  // a small moon far away
  vec2 mm = (p - vec2(.70, .16)) / .032; float mr = dot(mm, mm); if (mr < 1.) c = vec3(.012, .012, .03) + ice * .75 * max(dot(vec3(mm, sqrt(1. - mr)), normalize(vec3(-.75, .35, .25))), 0.) * (.7 + .5 * vn(mm * 3.));
  // planet and rings
  vec2 P = vec2(-.50, .52), v = p - P; float R = .335, r = length(v) / R; mat2 M = rot(.30); vec2 w = M * v;
  vec3 L = normalize(vec3(.62, -.50, .42)); vec2 e = vec2(w.x, w.y / .20); float rr = length(e) / R, ra = atan(e.y, e.x);
  float den = 0.; vec3 rc = vec3(0.);
  if (rr > 1.25 && rr < 4.1) {
    float a = vn(vec2(rr * 13., 2.)), b = vn(vec2(rr * 47., 5.)), d = vn(vec2(rr * 130., 8.));
    den = (.25 + .55 * a + .30 * b + .16 * d) * smoothstep(1.25, 1.42, rr) * smoothstep(4.1, 3.6, rr) * (1. - .92 * exp(-sq((rr - 2.62) * 13.))) * (1. - .7 * exp(-sq((rr - 3.30) * 26.))) * (.45 + .55 * smoothstep(1.4, 2., rr));
    // waves of light running out along the rings, and glints that orbit
    float wo = uO0.y * smoothstep(0., .09, uO0.x) * exp(-uO0.x / .9) * exp(-sq((rr - 1.3 - uO0.x * 2.9) / (.22 + .3 * uO0.y))) + uO1.y * exp(-uO1.x / .9) * exp(-sq((rr - 1.3 - uO1.x * 2.9) / (.22 + .3 * uO1.y)));
    float gl = pow(vn(vec2(cos(ra - T * .022) * 5. + rr * 11., sin(ra - T * .022) * 5.)), 3.);
    float sh = smoothstep(1.06, .92, length(v - vec2(-.62, .50) * max(dot(v, vec2(-.62, .50)), 0.) * 1.58) / R + step(dot(v, vec2(-.62, .50)), 0.) * 9.);
    rc = mix(mix(ice, vec3(.86, .74, .66), a * .8), mix(uAc, vio, .4), smoothstep(2.5, 3.8, rr)) * (.36 + .34 * b + gl * .5) * (1. - sh * .88) * (.75 + .25 * cos(ra));
    rc += mix(ice, vec3(1.), .4) * (wo * 1.5 + min(uL.y, 1.) * .22 + flare * (.25 + gl * 1.2)); rc = mix(rc, rc * vec3(1.15, .50, .48) + RED * .05, er * .7);
  }
  if (w.y < 0.) c = mix(c, rc, den * .88);
  if (r < 1.02) {
    float z = sqrt(max(1. - r * r, 0.)); vec3 N = vec3(v / R, z); float la = w.y / R / .98 - z * .20, tu = vn(vec2(w.x * 9. / (z + .35) + T * .02, la * 9.)) - .5;
    float ba = vn(vec2(la * 7. + tu * .30, 3.)), b2 = vn(vec2(la * 21. + tu * .9 + ba, 9.)), di = smoothstep(-.10, .95, dot(N, L));
    vec3 pc = mix(mix(uAc * vec3(.42, .52, .78), warm * vec3(.95, .82, .86), smoothstep(.30, .72, ba)), vec3(.86, .88, 1.), smoothstep(.55, .9, b2) * .45) * (.72 + .5 * b2);
    vec2 st = vec2((w.x / R + .28) / .17, (la - .34) / .075); float sp = exp(-dot(st, st)); pc = mix(pc, vec3(.95, .50, .42), sp * .7);
    float rs = length(vec2(w.x, w.y + .045 * z) / vec2(1., .20)) / R, shd = smoothstep(1.4, 1.9, rs) * smoothstep(3.4, 2.4, rs) * step(w.y, .0) * .55;
    vec3 pl = pc * di * .92 * (1. - shd) + mix(uAc, vio, .3) * pow(1. - z, 3.5) * (.06 + di * .75) + pc * .012;
    pl = mix(pl, pl * vec3(1.2, .55, .50), er * .6); c = mix(c, pl, smoothstep(1.003, .994, r));
  }
  c += mix(uAc, RED, er * .6) * exp(-max(r - 1., 0.) * 13.) * step(1., r) * (.05 + .13 * max(dot(v / R, L.xy), 0.));
  if (w.y >= 0.) c = mix(c, rc, den * .90);
  // the moon we stand on
  if (p.y > hy - .30 * smoothstep(.0, .75, ax) - .04) { float ja = vn(p * vec2(60., 44.)) - .5;
  for (int i = 0; i < 2; i++) {
    float f = float(i); vec2 m = crag(vec2(p.x, hy + f * .035 - p.y + ja * .007), 5.2 + f * 2.8, 4. + f * 5., mix(.05, .24, smoothstep(.12, .85, ax)) * (1. - f * .45));
    if (m.x > 0.) { float li2 = smoothstep(-.02, .02, m.y * -1. + (vn(vec2(m.y * 9., p.y * 40.)) - .5) * .16), rk = .6 + .8 * vn(vec2(p.x * 40. + p.y * 30., p.y * 26.));
      c = mix(vec3(.012, .018, .042), vec3(.105, .145, .225), li2) * rk * (1. - f * .15) + sky * (.05 * li2 + .12 * exp(-m.x * 60.) * li2) + sky * flare * li2 * .06; }
  } }
  }
  vec2 mt = vec2(0.);
  if (li > .01 || uI0.x < 2.5) { mt = meteor(p, uI0, 0.) + meteor(p, uI0, 1.) + meteor(p, uI0, 2.) + meteor(p, uI0, 3.) + meteor(p, uI0, 4.) + meteor(p, uI1, 0.) + meteor(p, uI1, 1.) + meteor(p, uI1, 2.) + meteor(p, uI1, 3.) + meteor(p, uI1, 4.); }
  if (D > 0.) {
    float z = 1. / (D + .075); vec2 s = vec2(p.x * z * 1.7, z * 1.9); float a = vn(s + vn(s * 2.3) * .5), b = vn(s * 2.7 + 4.), sn = vn(s * 2.1 + vn(s * 5.) * .7), cr = pow(1. - abs(2. * a - 1.), 12.) + .5 * pow(1. - abs(2. * b - 1.), 16.);
    float re = exp(-sq((p.x + .42) * 1.9)) * .7 + .3 * exp(-sq((p.x - .55) * 2.2));
    c = vec3(.040, .060, .112) * (.45 + .7 * b + .6 * sn) + sky * (.030 + .13 * re) * smoothstep(.35, .9, a * .6 + sn * .5) + sky * exp(-D * 30.) * .10;
    c = c * (1. - cr * .55) + mix(uAc, RED, er) * cr * (.34 * exp(-D * 3.) + flare * .26 + er * .30 + outw(ax + D) * .8);
    c += mix(RED, warm, clamp(mt.y, 0., 1.) * .7) * mt.y * (.55 + .7 * sn);
  } else c += mix(RED, warm, .3) * mt.y * .10;
  c += mix(mix(RED, warm, .35), vec3(1., .92, .8), clamp(mt.x - .4, 0., 1.)) * mt.x;
  return c * mix(.38, 1., C);
}`
});
