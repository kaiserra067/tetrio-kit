// Two volcanoes over a cracked lava plain
TSkinLive.add({
  id: 'yanardag', name: 'Volcano', group: 'Nature', color: '#ff7a24', warp: [1, .6, 1.4],
  desc: 'Lava rivers on a ridge at night. Damage makes it erupt, attacks throw glowing bombs, line clears brighten the rivers.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
// a bomb thrown from the crater o: a short trail along its path
float bomb(vec2 p, vec2 o, vec4 e, float k, float sd) {
  float h = fract(e.z * 7.1 + k * .618), g = fract(h * 5.7 + .3), a = e.x - k * .045; if (a < 0. || e.y < .01) return 0.;
  vec2 v = vec2(sd * (h * .95 - .22), -(.62 + .42 * g)) * (.75 + .35 * min(e.y, 1.2)); float b = max(a - .10, 0.);
  vec2 A = o + v * a + vec2(0., .62) * a * a, B = o + v * b + vec2(0., .62) * b * b, d = B - A, w = p - A;
  float s = clamp(dot(w, d) / max(dot(d, d), 1e-5), 0., 1.), l = length(w - d * s);
  return (exp(-l * (330. - 130. * g)) * (1. - s * .75) * 1.5 + .22 * exp(-l * 42.)) * smoothstep(0., .08, a) * exp(-a * .8) * min(.8, e.y * 1.3);
}
// the spray over a crater
float spray(vec2 v, vec4 e) {
  if (e.y < .01) return 0.;
  float r = length(v), an = atan(v.x, -v.y), s = vn(vec2(an * 13. + e.z * 19., r * 11. - e.x * 8.)) * .7 + .5 * vn(vec2(an * 31., r * 26. - e.x * 15.));
  return env(e, .95) * s * s * exp(-sq(an / (.34 + .22 * e.y))) * exp(-r / (.07 + .15 * e.y)) * 1.5;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), heat = uL.z, sd = p.x < 0. ? -1. : 1., ax = abs(p.x);
  float up = min(1.4, uX.x * .9 + heat * .5 + uX.w), L = sd < 0. ? 1. : 0.;
  vec2 o = L > .5 ? vec2(-.61, .27) : vec2(.67, .41); float H = .85 - o.y, wd = L > .5 ? .165 : .125;
  vec3 hot = mix(uAc, vec3(1., .80, .38), .45), deep = mix(uAc, RED, .55);
  vec3 c = mix(vec3(.010, .010, .026), vec3(.075, .026, .030), smoothstep(.0, .85, p.y));
  vec2 g = p * 40., id = floor(g); float h = h2(id);
  if (h > .90) c += vec3(1., .85, .75) * (1. - smoothstep(0., .08, length(fract(g) - .5 + (h2(id + 4.) - .5) * .5))) * (.28 + .22 * sin(t * 1.1 + h * 80.)) * smoothstep(.6, .1, p.y);
  // smoke, lit from the crater
  float ris = max(o.y + .03 - p.y, 0.), ox = p.x - o.x + ris * .42 + .03 * sin(ris * 9. - t * .15), pw = .045 + ris * .62;
  float n = fb2(vec2(ox * 5. / (1. + ris * 1.6), p.y * 5.2 + T * .085) + o * 9.) * .94, er = min(li, 1.);
  if (ris > 0.) {
  float n2 = vn(vec2(ox * 9. + n * 3., p.y * 9. + T * .12));
  float pl = smoothstep(1.25, .25, abs(ox) / pw + (n - .5) * 1.7) * smoothstep(.0, .05, ris) * smoothstep(.02, .25, ax);
  float lit = exp(-ris * (5.2 - 2.6 * er));
  c = mix(c, vec3(.030, .024, .034) * (.5 + n) + deep * lit * (.16 + n2 * .50 + n * .2) * (1.05 + er * .7 + up * .2), pl * .90);
  }
  c += deep * exp(-length(p - o) * 5.5) * (.24 + er * .30 + up * .13);
  // spray, behind the rim
  vec2 v = p - o - vec2(0., .012);
  if (li > .01) { float s = spray(v, uI0) + spray(v, uI1); c += mix(deep, hot, clamp(s, 0., 1.)) * s; }
  // the cone
  float jag = vn(p * vec2(38., 24.)) - .5, jg = vn(p * vec2(11., 8.)) - .5, y = p.y - o.y + jag * .010, dx = p.x - o.x + jg * .035 * smoothstep(0., .2, y);
  float W = .038 + wd * -log(max(1. - y / H, .012)), u = dx / W;
  if (y > .012 * (1. - sq(dx / .04)) && abs(u) < 1.) {
    float gul = vn(vec2(u * 9. + o.x * 9., y * 3.)) * .6 + .4 * vn(vec2(u * 23., y * 7.)), sideL = smoothstep(-1., 1., u * sd * -1.);
    vec3 rk = (vec3(.040, .030, .042) + deep * .012) * (.35 + gul * 1.2) * (.6 + .6 * sideL); float lv = 0., gl = 0.;
    for (int i = 0; i < 4; i++) {
      float k = float(i), hk = h2(vec2(k, 3. + L * 5.)), pa = (k - 1.5) * .40 + (hk - .5) * .25 + (vn(vec2(y * 10. + k * 7., L + 2.)) - .5) * .42 * smoothstep(0., .14, y) + (n1(y * 34. + k * 7., 8.) - .5) * .07;
      float d = abs(u - pa) * W, w1 = (.0022 + .009 * y) * (1. + up * .5 + er * .5), end = (.22 + .42 * hk) * (1. + up * .35 + er * .25);
      float fl = (.35 + .95 * vn(vec2(k * 5., y * 26. - T * .55))) * smoothstep(end, end * .45, y);
      lv += exp(-sq(d / w1)) * fl; gl += exp(-d * 26.) * fl;
    }
    c = rk + deep * exp(-(1. - abs(u)) * W * 70.) * .10 * (1. + er) + deep * gl * (.13 + gul * .20) * (1. + up * .7 + er * .5) + mix(deep, hot, clamp(lv * .9, 0., 1.)) * lv * (1.05 + up * .5 + er * .3);
    c += hot * exp(-y * 30.) * .16 * (1. + er * 2.);
  }
  c += vec3(.10, .032, .022) * smoothstep(.55, .84, p.y) * (.35 + .35 * n) * (1. + er);
  // cracked plain
  float hy = .815 + (n1(p.x * 7., 3.) - .5) * .035 + jag * .010, D = p.y - hy;
  if (D > 0.) {
    float z = 1. / (D + .10); vec2 s = vec2(p.x * z, z * 2.1);
    float a = vn(s * 1.35 + vn(s * 3.1) * .55), b = vn(s * 3.2 + 7. + jag * .3), cr = pow(1. - abs(2. * a - 1.), 13.) + .45 * pow(1. - abs(2. * b - 1.), 15.);
    float pul = .40 + .85 * vn(s * .8 + vec2(T * .10, 0.)), sh = outw(length(vec2(p.x, .1))) * .5 + inw(ax + .12) * .9;
    c = vec3(.026, .017, .021) * (.4 + .9 * vn(s * 8.)) + deep * cr * .28 + mix(deep, hot, cr * .8) * cr * pul * (.75 + up * .7 + er * .5 + sh * .8) + deep * exp(-D * 26.) * (.13 + .2 * er);
  }
  if (uL.y > .01) { float b = 0.; for (int i = 0; i < 6; i++) { float k = float(i); b += bomb(p, o, uO0, k, sd); b += bomb(p, o, uO1, k, sd); } c += mix(deep, hot, clamp(b, 0., 1.)) * b; }
  // near rocks in the corners
  float fr = 1.03 - .22 * smoothstep(.34, .95, ax + (n1(p.x * 8., 1.) - .5) * .22) + jag * .022 + (n1(p.x * 21., 9.) - .5) * .03;
  if (p.y > fr) c = vec3(.008, .006, .010) + deep * exp(-(p.y - fr) * 95.) * (.12 + er * .25 + up * .1);
  return c * mix(.36, 1., C);
}`
});
