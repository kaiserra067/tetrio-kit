// A sunlit reef with a school of fish
TSkinLive.add({
  id: 'mercan', name: 'Coral reef', group: 'Nature', color: '#ffd166', warp: [.5, 3, 1],
  desc: 'A sunlit reef where fish swim as one. Attacks make the school dart, damage sends a great shadow over the reef, combos make the corals glow.',
  glsl: `
// one coral, v: foot at 0, about 1 tall; returns mask, light, y of the tip glow
vec3 coral(vec2 v, float ty, float h) {
  if (ty < .34) { // branches, folded into each other
    vec2 z = v * 1.25; float d = 9., s = 1., tip = 0.;
    for (int i = 0; i < 5; i++) {
      float l = length(vec2(z.x, z.y - clamp(z.y, 0., .36))) / s, w = (.075 - .009 * float(i)); if (l - w < d) { d = l - w; tip = float(i) / 4. + z.y * .4; }
      z.y -= .33; z.x = abs(z.x) - .015; z = rot(-.50 - h * .22) * z; z *= 1.22; s *= 1.22;
    }
    return vec3(smoothstep(.012, -.008, d), .45 + .6 * smoothstep(0., -.05, d), tip);
  }
  if (ty < .58) { // sea fan
    float r = length(v), a = atan(v.x, v.y), n = vn(v * 7. + h * 9.), R = .92 + .10 * sin(a * 7. + h * 9.);
    float lace = max(smoothstep(.55, .95, abs(sin(a * 17. + n * 2.4))), smoothstep(.62, .95, abs(sin(r * 34. + n * 5.))) * .85), ed = smoothstep(R, R - .03, r) * smoothstep(1.12, 1.0, abs(a));
    float st = smoothstep(.045, .02, abs(v.x)) * step(v.y, .4) * step(0., v.y);
    return vec3(max(ed * (.35 + .65 * lace) * smoothstep(.05, .2, r), st), .35 + .65 * lace, smoothstep(.55, 1., r));
  }
  if (ty < .80) { // brain coral
    vec2 w = v * vec2(1., 1.35); float r = length(w), z = sqrt(max(1. - sq(r / .70), 0.)), g = abs(sin((vn(w * 6. + h * 9.) + vn(w * 13.) * .4) * 15.));
    return vec3(smoothstep(.70, .685, r) * step(-.1, v.y), (.28 + .85 * z) * (.55 + .55 * g) * (.65 + .5 * v.y), g * z);
  }
  vec3 o = vec3(0.); // tubes
  for (int i = 0; i < 4; i++) {
    float f = float(i), k = fract(h * 7. + f * .618), H = .40 + .50 * k, x = v.x - (f - 1.5) * .235 - v.y * (f - 1.5) * .07, w = .085 + .03 * v.y;
    float m = smoothstep(w, w - .015, abs(x)) * step(v.y, H) * step(-.1, v.y), mo = smoothstep(1., .85, length(vec2(x / w, (v.y - H) / .035)));
    if (max(m, mo) > .5) o = vec3(1., (.40 + .6 * sqrt(max(1. - sq(x / w), 0.))) * mix(1., .35, mo), smoothstep(.12, .0, H - v.y) * (1. - mo));
  }
  return o;
}
float shade(vec2 p, vec4 e) { // the shadow of something very large
  float a = e.x; if (a > 3.2) return 0.;
  vec2 v = p - vec2(e.w * (-1.12 + a * 1.05), .40 + .10 * e.z + .05 * sin(a * 2.)); v.x *= e.w;
  // a ray: swept wings that beat, two lobes at the head, a thin tail
  float y = abs(v.y), k = y / (.34 + .06 * sin(a * 3.2)), x = v.x + .10 * k * k * sin(a * 3.2 - .8);
  float fr = .17 - .20 * k * sqrt(k) + .05 * exp(-sq((y - .042) / .016)), bk = -.17 + .14 * sqrt(k);
  float s = min(min(fr - x, x - bk), (1. - k) * .4); s = max(s, min(.010 - y * 1.2, min(-.12 - x, x + .46)));
  return smoothstep(-.010, .022, s) * min(1., e.y * 1.5) * smoothstep(3.2, 2.4, a);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, sd = p.x < 0. ? -1. : 1., ax = abs(p.x), wv = outw(length(q)), glow = min(1.3, heat * .8 + uX.x * .6 + uX.w);
  vec3 sun = mix(vec3(.62, 1., .94), vec3(1., .42, .32), er * .7);
  vec3 c = mix(vec3(.050, .300, .360), vec3(.006, .050, .110), smoothstep(-.10, .80, p.y)) * mix(vec3(1.), vec3(2.4, .60, .60), er * .75);
  if (p.y < .966 - .24 * smoothstep(.25, 1., ax)) { // below this the reef covers everything
  // shafts and the surface from below
  float sx = p.x * 1.1 - p.y * .30, ry = vn(vec2(sx * 6. + t * .07, t * .10)) * vn(vec2(sx * 15. - t * .09, 5. + t * .06));
  c += sun * ry * exp(-p.y * 1.9) * (.62 + glow * .25);
  float cz = 1. / (p.y + .10), ca = 0.; if (p.y < .42) { ca = vn(vec2(p.x * cz * .9 + t * .10, cz * 1.7 - t * .16)) + vn(vec2(p.x * cz * 1.7 - t * .13, cz * 2.9 + 7.)); c += sun * pow(1. - abs(ca - 1.), 9.) * exp(-p.y * 9.) * .55; }
  c = mix(c, vec3(dot(c, vec3(.45))) * vec3(1.35, .42, .38), er * .65);
  // far reef
  if (p.y > .54) { float fr = .80 - .16 * smoothstep(.25, .95, ax) - .06 * vn(vec2(p.x * 6., 3.)) - .025 * vn(vec2(p.x * 24., 5.)); c = mix(c, c * .52 + vec3(.004, .022, .045), smoothstep(0., .008, p.y - fr)); }
  // the school: a flock in formation, one on each side
  float dart = env(uO0, 1.) + env(uO1, 1.), hu = T * .20 + sd * 1.3, vx = clamp(cos(hu) * 5., -1., 1.), dir = vx;
  vec2 cc = vec2(sd * (.62 + dart * .10) + .12 * sin(hu), .37 + sd * .05 + .10 * sin(T * .13 + sd) - dart * .05 + er * .05), v = p - cc;
  v = rot(.30 * cos(hu * 1.7 + sd) * dir) * v; float rv = length(v); v *= 1. - dart * .16 * smoothstep(.0, .25, rv) + er * .16;
  v.y += sin(v.x * 13. - T * 1.1) * .016;
  float lum = 0., msk = 0.;
  if (rv < .36) for (int i = 0; i < 2; i++) {
    float f = float(i), S = 21. + f * 7.; vec2 g = v * vec2(S, S * 2.0) + f * vec2(7.3, 3.7); g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g); float h = h2(id + sd * 5. + f * 9.), k = h2(id + 13. + sd);
    vec2 ce = (id + .5 - vec2(.5 * mod(id.y, 2.), 0.) - f * vec2(7.3, 3.7)) / vec2(S, S * 2.); float bl = length(ce / vec2(.225 + .03 * sin(T * .23), .125 + .02 * sin(T * .31))) + (h - .5) * .5;
    if (bl > 1.) continue;
    vec2 o = fract(g) - .5 - vec2((h - .5) * .26 + .05 * sin(T * (.8 + h) + h * 40.), (k - .5) * .34); o.x /= (abs(dir) * .8 + .2) * (dir < 0. ? -1. : 1.); o.x /= 1. + dart * .35;
    float bo = length(vec2((o.x - .03) / .29, o.y / .21)), ta = -.24 - o.x, tl = step(0., ta) * step(ta, .15) * smoothstep(.02, -.02, abs(o.y - .10 * sin(T * 7. + h * 30.) * ta * 4.) - .05 - ta * 1.05), m = max(smoothstep(1., .86, bo), tl);
    float fla = .45 + .55 * sin(ce.x * 19. + ce.y * 11. - T * 1.4) * .7 + h * .3, ey = smoothstep(.055, .03, length((o - vec2(.20, -.035)) * vec2(1., .8)));
    if (m > msk) { msk = m; lum = (.40 + .75 * max(fla, 0.) + dart * .40) * (.75 + .5 * smoothstep(.2, -.2, o.y)) * (1. - ey * .85) * (1. - f * .28); }
  }
  c = mix(c, mix(uAc, vec3(.80, 1., 1.), .30 + .25 * dart) * lum * mix(vec3(1.), vec3(1.1, .45, .40), er * .75), msk * .95);
  }
  // reef
  float cau = -1.;
  for (int i = 0; i < 3; i++) {
    float f = float(i), sc = 5.3 - f * 1.15; if (i < 2 && p.y > .957 + f * .055 - (.24 - f * .06) * smoothstep(.25, 1., ax) || p.y < .895 + f * .055 - (.30 - f * .06) * smoothstep(.25, 1., ax) - .30) continue; // the next row covers this one here
    float x = p.x * sc + f * 3.37, id = floor(x), h = h2(vec2(id, 7. + f)), ty = h2(vec2(id, 31. + f * 3.)), sz = .60 + .22 * h;
    float cx = (id + .5 - f * 3.37) / sc, gy = .895 + f * .055 - (.30 - f * .06) * smoothstep(.25, 1., abs(cx)), hy = .895 + f * .055 - (.30 - f * .06) * smoothstep(.25, 1., ax) - .035 * vn(vec2(p.x * 9., f)) - .014 * vn(vec2(p.x * 31., f));
    if (p.y < hy - .35) continue;
    if (cau < 0.) cau = pow(1. - abs(vn(p * 9. + vec2(t * .16, -t * .10)) + vn(p * 14. - vec2(t * .13, 0.)) - 1.), 5.);
    float dp = .42 + .29 * f;
    {
      vec2 v2 = vec2(x - id - .5, (gy + .02 - p.y) * sc) / sz; v2.x += sin(t * .55 + id * 2. + v2.y * 1.5) * .05 * max(v2.y, 0.) * step(ty, .58);
      vec3 k = abs(v2.x) < 1.05 && v2.y < 1.5 ? coral(v2, ty, h) : vec3(0.); if (k.x > 0.) {
      vec3 hue = .55 + .45 * cos(6.283 * (vec3(0., .36, .64) + h2(vec2(id, 90. + f)) * .95 - .10)); hue = mix(hue, vec3(1., .42, .30), .22);
      vec3 cc2 = hue * k.y * (.50 + .34 * cau) * dp + mix(hue, vec3(1.), .4) * k.z * k.z * (.10 + glow * .75 + wv * .8) * dp;
      cc2 = mix(cc2, vec3(.03, .15, .23), .46 - f * .21);
      cc2 = mix(cc2, cc2 * vec3(1.1, .40, .45), er * .75); c = mix(c, cc2, k.x); }
    }
    if (p.y < hy) continue;
    float ro = vn(p * 17. + f * 5.), rk = smoothstep(0., .006, p.y - hy);
    vec3 rc = mix(vec3(.022, .060, .085), vec3(.050, .036, .070), vn(p * 6. + f)) * (.70 + 1.3 * ro) * (1. - f * .12) + sun * cau * .14 * exp(-(p.y - hy) * 9.) + vec3(.16, .05, .12) * smoothstep(.72, .95, vn(p * 34.)) * .5;
    c = mix(c, rc * mix(vec3(1.), vec3(1.2, .45, .45), er * .7), rk);
  }
  // bubbles and drifting specks
  vec2 g = p * vec2(15., 9.) + vec2(sin(p.y * 9. + t * .5) * .15, T * .35), id = floor(g); float h = h2(id), d = length((fract(g) - .5 - (h2(id + 4.) - .5) * .5) * vec2(.6, 1.));
  c += sun * step(.90 - wv * .3, h) * (exp(-sq((d - .07) * 60.)) * .30 + exp(-d * d * 900.) * .2) * C;
  if (li > .003 || uI0.x < 3.2) { float s = max(shade(p, uI0), shade(p, uI1)); c = mix(c, c * .10 + vec3(.020, .003, .008), s * .88) + RED * s * (1. - s) * .42; }
  return c * mix(.32, 1., C);
}`
});
