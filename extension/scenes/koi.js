// Koi seen from above
TSkinLive.add({
  id: 'koi', warp: [0.4,3.2,2.2],
  glsl: `
vec2 drop(vec2 p, vec4 e, vec2 o, float sp, float n, inout float lit) {
  if (e.y < .01 || e.x > 4.) return vec2(0.);
  vec2 v = p - o; float r = length(v), f = e.x * sp, k = e.y * smoothstep(0., .08, e.x) * exp(-e.x * 1.25);
  float a = exp(-sq((r - f * .72) / (.05 + f * .26))) * k * smoothstep(f + .05, f, r), s = sin((r - f) * n);
  lit += a * pow(max(s, 0.), 3.); return v / max(r, .02) * a * s * .022;
}
// rgb colour, a cover; also adds a shadow through sh
vec4 fish(vec2 p, vec2 o, float a, float L, float sd, float ph) {
  vec2 v = rot(a) * (p - o) / L; if (abs(v.x) > 1.35 || abs(v.y) > .75) return vec4(0.);
  float u = v.x, back = clamp(.55 - u, 0., 2.); v.y += sin(u * 3.4 + ph) * .085 * back;
  float b = u > -.72 && u < 1. ? .215 * pow(max(1. - u * u * .98, 0.), .55) * (1. - .42 * smoothstep(.1, -.75, u)) : -1.;
  float body = smoothstep(.018, -.018, abs(v.y) - b);
  float tl = clamp((-.52 - u) / .72, 0., 1.), tail = smoothstep(.03, -.03, abs(abs(v.y) - tl * .20) - tl * .13 * (1. - tl * .5)) * step(.01, tl) * smoothstep(1., .75, tl);
  vec2 fv = vec2(u - .30 + abs(v.y) * .75, abs(v.y) - .27); float fin = smoothstep(.03, -.03, length(fv * vec2(1., .62)) - .105);
  float sp = smoothstep(.47, .55, vn(vec2(u * 2.3 + sd * 9., v.y * 3.1 + sd * 5.)));
  vec3 wh = vec3(.94, .90, .84), col = mix(wh, uAc, sp); if (sd > .72) col = mix(uAc, vec3(1., .74, .22), .5 * sp); else if (sd > .5) col = mix(col, vec3(.06, .06, .09), smoothstep(.60, .66, vn(vec2(u * 3.7 - sd * 7., v.y * 4.))));
  col *= .58 + .55 * smoothstep(.24, .0, abs(v.y)) + .12 * smoothstep(.03, .0, abs(v.y));
  float eye = smoothstep(.034, .018, length(vec2(u - .76, abs(v.y) - .098))); col = mix(col, vec3(.01), eye);
  float sf = max(tail, fin) * (.42 + .25 * sin(v.y * 90.)) * (1. - body);
  return vec4(mix(mix(wh, uAc, .45) * .8, col, body), max(body, sf));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = uT + uW, heat = uL.z, li = min(uL.x, 1.2), li0 = 0., lo = 0.;
  vec2 d = drop(p, uI0, vec2(uI0.w * (.48 + .30 * fract(uI0.z * 7.3)), .22 + .56 * uI0.z), .75, 62. - 26. * uI0.y, li0) * (.7 + uI0.y);
  d += drop(p, uI1, vec2(uI1.w * (.48 + .30 * fract(uI1.z * 7.3)), .22 + .56 * uI1.z), .75, 62. - 26. * uI1.y, li0) * (.7 + uI1.y);
  d += drop(p, uO0, vec2(0., .5), 1.15, 44., lo) + drop(p, uO1, vec2(0., .5), 1.15, 44., lo);
  vec2 s = p + d; d += (vec2(vn(p * 6. + t * .25), vn(p * 6. + 9. - t * .22)) - .5) * .008; vec2 b = p + d;
  // floor and caustics
  float n = fb2(b * 2.6 + 3.), v1 = vn(b * 5.5 + vec2(t * .16, n * 2.)), v2 = vn(b * 5.5 * rot(1.1) + vec2(4. - t * .13, n * 2.));
  float ca = pow(1. - abs(v1 - v2), 9.);
  vec3 c = mix(vec3(.010, .058, .068), vec3(.030, .175, .165), n * .9 + .05) + vec3(.16, .52, .44) * ca * .30 * (.5 + n);
  float peb = fb2(b * 15.); c *= .66 + peb * .75;
  c += vec3(1., .55, .18) * heat * (.05 + ca * .28) * smoothstep(.95, .1, abs(abs(p.x) - .72));
  // fish: three on each side, on slow loops
  for (int i = 0; i < 7; i++) {
    float fi = float(i), sd = fract(fi * .618 + .13), side = mod(fi, 2.) < 1. ? -1. : 1., dir = fract(fi * .37) > .45 ? 1. : -1., a = w * (.13 + .05 * sd) * dir + fi * 2.4;
    vec2 R = vec2(.17 + .05 * sd, .31 + .10 * fract(fi * .77)), o = vec2(side * (.66 + .05 * sin(fi * 3.)), .5 + .10 * sin(fi * 5.)) + R * vec2(cos(a), sin(a));
    if (i == 6) { o = vec2(1.15 * sin(w * .05 + 1.), .13 + .05 * sin(w * .11)); }
    vec2 vel = i == 6 ? vec2(cos(w * .05 + 1.), .1 * cos(w * .11)) : R * vec2(-sin(a), cos(a)) * dir; float an = atan(vel.y, vel.x), L = .088 + .030 * sd;
    vec2 e = b - o; float ee = dot(e, e); if (ee > .030) continue;
    { vec2 z = rot(an) * (e - vec2(.016, .026)) / L; z.y += sin(z.x * 3.4 + w * 5.5 + fi * 2.) * .085 * clamp(.55 - z.x, 0., 2.); c *= 1. - .5 * smoothstep(1.15, .75, length(z * vec2(1., 4.4 + z.x * -1.2))); }
    vec4 f = fish(b, o, an, L, sd, w * 5.5 + fi * 2.); c = mix(c, f.rgb * vec3(.86, .95, .90) * (.80 + ca * .35 + heat * .15), f.a * .95);
  }
  // lily pads in the corners
  if (abs(p.x) > .26 && abs(p.y - .5) > .13) for (int i = 0; i < 9; i++) {
    float fi = float(i), sd = fract(fi * .754 + .21), side = mod(fi, 2.) < 1. ? -1. : 1., R = .055 + .055 * sd;
    vec2 o = vec2(side * (.50 + .40 * fract(fi * .431 + .55)), fract(fi * .5 * .618 + .1) < .5 ? .02 + .13 * sd : 1.0 - .13 * sd) + vec2(sin(t * .13 + fi), cos(t * .11 + fi * 2.)) * .006, v = s + d * .6 - o;
    float r = length(v); if (r > R * 1.5) continue;
    float a = atan(v.y, v.x) + fi * 2.1, cut = smoothstep(.13, .19, abs(mod(a, 6.2831853) - 3.14159)), e = R * (1. + .02 * sin(a * 9.));
    c *= 1. - .5 * smoothstep(R * 1.25, R * .8, length(v - vec2(.012, .02)));
    float m = smoothstep(e, e - .004, r) * cut, vein = pow(abs(sin(a * 7.)), 14.) * smoothstep(.0, R, r);
    vec3 g = mix(vec3(.035, .17, .085), vec3(.09, .30, .12), r / R * .7 + sd * .3) * (1. - vein * .25) + vec3(.06, .10, .05) * smoothstep(e - .010, e - .002, r) + vec3(.5, .25, .05) * heat * .12;
    c = mix(c, g, m);
    if (sd > .55) { // lotus
      vec2 f = v - vec2(.01, -.01); float fr = length(f), fa = atan(f.y, f.x), pt = .030 + .012 * abs(sin(fa * 4. + fi)), p2 = .017 + .008 * abs(cos(fa * 4. + fi));
      c = mix(c, mix(vec3(1., .82, .86), vec3(.95, .35, .52), fr / .042) * .85, smoothstep(pt, pt - .003, fr)); c = mix(c, vec3(1., .90, .88), smoothstep(p2, p2 - .003, fr)); c = mix(c, vec3(1., .75, .25), smoothstep(.008, .005, fr));
    }
  }
  c = mix(c, c * vec3(1.7, .42, .34) + vec3(.060, .0, .0), min(li, 1.) * .80 * smoothstep(.15, .7, abs(p.x)));
  c += mix(vec3(.75, .95, 1.), RED, .68) * min(li0, 1.) * .85 + mix(vec3(.75, 1., .95), uAc, .25) * lo * .62;
  return c * (1. - .25 * dot(q, q)) * mix(.42, 1., C);
}`
});
