// Smiling octopuses waving on a reef
TSkinLive.add({
  id: 'ahtapotlar', name: 'Happy octopuses', group: 'Cute', color: '#ffb0c8', warp: [0.3, 0.9, 0.3],
  desc: 'Smiling octopuses wave from the reef at night. Attacks make them stretch and send bubbles out, damage makes them blush red and pout, combos light the corals.',
  glsl: `
float fl(float d) { return smoothstep(.0022, -.0022, d); }
float el(vec2 v, vec2 r) { return (length(v / r) - 1.) * min(r.x, r.y); }
// closed eye: a happy arch
float arc(vec2 z, float r, float w) { return max(abs(length(z) - r) - w, z.y); }
float smn(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float bed(float x) { return .905 - .10 * smoothstep(.22, .85, abs(x)) - .012 * sin(x * 9. + .6); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z * .8 + uX.w), ax = abs(p.x), sg = p.x < 0. ? -1. : 1., r0 = length(q), gu = outw(r0), gy = bed(p.x);
  vec3 lt = mix(vec3(.50, .85, .98), vec3(1., .55, .58), er * .6);
  vec3 c = mix(vec3(.075, .200, .350), vec3(.040, .055, .150), smoothstep(-.05, .85, p.y)); c = mix(c, vec3(dot(c, vec3(.5))) * vec3(1.25, .55, .75), er * .55);
  // light shafts from above
  float sx = p.x * 1.1 - p.y * .32, ry = vn(vec2(sx * 5. + t * .06, t * .08)) * vn(vec2(sx * 13. - t * .07, 5.)); c += lt * ry * exp(-p.y * 1.7) * .42;
  // far reef: soft domes and branches in the haze
  { float x = p.x * 5.5 + 2., k = floor(x), h = h2(vec2(k, 8.)), f = fract(x) - .5, y = .82 - .17 * smoothstep(.2, .9, ax) - .09 * h * sqrt(max(1. - f * f * 4.4, 0.)) - .012 * sin(p.x * 60.) * step(.5, h); c = mix(c, mix(c, vec3(.13, .14, .30), .55) , fl(y - p.y)); }
  // corals: puffy fans and tubes behind the friends
  for (int i = 0; i < 2; i++) {
    float f = float(i), n = 6.4 - f * 1.5, x = p.x * n + f * 3.3, k = floor(x), h = h2(vec2(k, 20. + f)), cx = (k + .5 - f * 3.3) / n; if (abs(cx) < .30 || p.y < gy - .26 || p.y > gy + .07) continue;
    vec2 v = vec2(p.x - cx - (h - .5) * .05, p.y - bed(cx) - .015); float y = -v.y, R = .055 + .035 * h; v.x += sin(t * .5 + k + y * 8.) * y * .06; vec3 hu = mix(mix(vec3(.96, .50, .66), vec3(.62, .52, .98), step(.35, h)), vec3(.38, .78, .82), step(.7, h));
    float d, g; if (h < .5) { float a = atan(v.x, y + .02), L = length(vec2(v.x, y + .02)), n2 = .5 + .5 * cos(a * 9.); float Rf = .040 + .05 * h; d = max(L - Rf * (1. + .22 * n2), min(.0042 - L * .10 * n2, .004) * step(.02, L)); g = L / (Rf * 1.2); }
    else { float w = R * .30, xi = clamp(floor(v.x / (w * 2.2) + .5), -1., 1.), tp = R * (2.1 - .7 * abs(xi - .3)); vec2 u = vec2(v.x - xi * w * 2.2, y - tp); d = (u.y > 0. ? length(u) : abs(u.x)) - w; g = y / tp; }
    vec3 cc = hu * (.28 + .46 * clamp(g, 0., 1.2)) * (.75 + .35 * smoothstep(0., -.012, d)) + hu * hot * .45 * g * g; c = mix(c, mix(cc, vec3(.10, .13, .30), .34 - .22 * f), fl(d));
  }
  // bubbles
  for (int i = 0; i < 2; i++) {
    float f = float(i), n = 9. + f * 6., x = p.x + .010 * sin(p.y * 12. + t * .8 + f), k = floor(x * n), hk = h2(vec2(k, 12. + f)); vec2 g = vec2(fract(x * n) - .5, p.y * n * .6 + T * (.20 + .18 * hk) + hk * 17.); float id = floor(g.y), h = h2(vec2(k, id + f * 40.)); if (h < .66 - at * .25 - hot * .15) continue;
    vec2 v = vec2(g.x - (h - .8) * .8, (fract(g.y) - .5) / .6); float R = .10 + .13 * fract(h * 37.), d = length(v); c += lt * (smoothstep(.045, .0, abs(d - R)) * .30 + smoothstep(.05, .015, length(v + R * .42)) * .55 + .05 * step(d, R)) * smoothstep(.24, .45, ax);
  }
  // octopuses, small ones behind
  for (int i = 0; i < 5; i++) {
    float f = float(i), s = i == 0 || i == 2 || i == 4 ? -1. : 1.; if (s * p.x < -.0) continue;
    float sz = i < 2 ? .054 : i == 2 ? .096 : i == 3 ? .088 : .040, x0 = i == 0 ? .455 : i == 1 ? .475 : i == 2 ? .665 : i == 3 ? .690 : .80, ph = f * 2.1;
    float fly = i == 4 ? 1. : 0., bob = sin(T * .9 + ph), pu = at * (.10 + .05 * sin(T * 3. + ph)) - er * .10;
    vec2 o = vec2(s * x0 + fly * .03 * sin(T * .17), fly > .5 ? .42 + .05 * sin(T * .25) : bed(x0) + (i < 2 ? .035 : .055)), z = (p - o) / sz; z.x *= s; if (abs(z.x) > 2.7 || z.y > .7 || z.y < -4.3) continue;
    vec3 base = i == 0 ? vec3(.66, .86, 1.) : i == 1 ? vec3(1., .82, .58) : i == 2 ? vec3(1., .62, .74) : i == 3 ? vec3(.76, .68, 1.) : vec3(.66, .95, .84); if (i == 2) base = mix(base, uAc, .5); base = mix(base, vec3(1., .42, .42), er * .55);
    if (fly < .5) c *= 1. - .45 * smoothstep(2.1, .7, length(vec2(z.x, z.y * 4.)));
    float up = 1.42 + .05 * bob + pu; vec2 b = z + vec2(.05 * sin(T * .45 + ph), up + .55); b = rot(.05 * sin(T * .45 + ph)) * b;
    // legs: down from the skirt, curling outwards at the tips
    float yl = z.y + up - .15, dl = 9., tl = 0., su = 9.;
    if (yl > -.35) for (int k = 0; k < 4; k++) {
      float n = float(k) - 1.5, end = (1.40 - .06 * n * n) * (1. + pu * .5) , u = clamp(yl / end, 0., 1.), cu = sin(u * 3.3 - T * .9 + n * 1.8 + ph) * .10 * u, xc = n * (.36 + .34 * u + .20 * u * u * u) + cu, w = mix(.215, .115, u);
      vec2 v = vec2(z.x - xc, yl - clamp(yl, -.4, end - .12)); v.x *= .93 - .12 * u * abs(n) * .6; float d = length(v) - w; if (d < dl) { dl = d; tl = u; su = length(vec2(v.x + sign(n) * .03, (fract(yl * 4.2) - .5) / 4.2)) - .055 * (1. - .4 * u); }
    }
    // two arms up and waving
    float xa = abs(z.x), ua = clamp((xa - .55) / 1.25, 0., 1.), wv = sin(T * (1.1 + at) + ph + (z.x > 0. ? 0. : 2.) + ua * 2.2), ya = -.92 + .30 * sin(ua * 2.4) - ua * ua * (1.05 + .30 * wv) + er * .5 * ua; vec2 va = vec2(xa - clamp(xa, .3, 1.72), z.y - ya); va.y *= .70 - .22 * ua * (1. - er);
    float da = length(va) - mix(.21, .105, ua);
    vec3 dk = base * vec3(.62, .55, .74); float m = min(dl, da);
    if (m * sz < .004) { vec3 k = mix(base * .92, dk, smoothstep(-.13, .02, m)) * (.72 + .28 * smoothstep(-1.2, 0., -z.y)); k = mix(k, mix(base, vec3(1.), .55), dl < da ? .75 * fl(su * sz) : 0.); c = mix(c, k * .92, fl(m * sz)); }
    // head
    float d = smn(el(b, vec2(1.02, 1.0)), el(b - vec2(0., .60), vec2(.86, .42)), .5);
    if (d * sz < .004) {
      float sh = smoothstep(.3, 1.5, length(b - vec2(-.35 * s, -.55))); vec3 k = mix(mix(base, vec3(1.), .16), dk, sh * .85) + lt * .18 * smoothstep(-.20, 0., d) * smoothstep(.1, -.8, b.y);
      k += vec3(1.) * (.42 * fl(el(rot(.6) * (b - vec2(-.46 * s, -.60)), vec2(.20, .11)) * sz) + .35 * fl((length(b - vec2(-.68 * s, -.32)) - .06) * sz));
      vec2 fr = b - vec2(.30 * s, -.72); k = mix(k, mix(base, dk, .45), .5 * max(fl((length(fr) - .12) * sz), max(fl((length(fr - vec2(.26 * s, .16)) - .075) * sz), fl((length(fr - vec2(-.02, .24)) - .05) * sz))));
      // face
      vec2 h = b - vec2(.04, .20), e = vec2(abs(h.x), h.y); float bl = smoothstep(.985, .995, sin(t * .63 + f * 2.7));
      k = mix(k, vec3(1., .38, .50), (.55 + .25 * er) * exp(-sq(length((e - vec2(.70, .20)) * vec2(1., 1.5)) / .16)));
      vec2 y = e - vec2(.42, -.02), g = h - vec2(sign(h.x) * .42, -.02), yy = y;
      k = mix(k, vec3(.085, .05, .13), fl(el(yy, vec2(.215, .255)) * sz) * (1. - bl)); k = mix(k, vec3(.16, .07, .18), fl(arc(y - vec2(0., .08), .16, .030) * sz) * bl); k = mix(k, mix(base, vec3(.5, .3, .8), .5) * .8, .7 * smoothstep(.17, .06, length((yy - vec2(0., .12)) * vec2(1., 1.2))) * (1. - bl));
      k = mix(k, vec3(1.), (1. - bl) * (fl((length(g - vec2(.065, -.095)) - .078) * sz) + fl((length(g - vec2(-.075, .085)) - .038) * sz)));
      if (er > .02) k = mix(k, mix(base, dk, .35), fl(el(y, vec2(.23, .27)) * sz) * smoothstep(.0, .04, -(y.y + .12 + y.x * .5)) * smoothstep(0., .4, er));
      vec2 mm = h - vec2(0., .19); float mo; if (er > .3) mo = max(abs(length(mm - vec2(0., .13)) - .12) - .024, mm.y - .08); else mo = max(length(mm) - .165, -mm.y);
      k = mix(k, er > .3 ? vec3(.16, .06, .14) : mix(vec3(.45, .10, .20), vec3(1., .50, .56), smoothstep(.06, .11, mm.y)), fl(mo * sz));
      c = mix(c, k * .93, fl(d * sz));
    }
  }
  // sand in front, with pebbles, a shell or star here and there
  { float gf = gy + .055, D = p.y - gf; if (D > -.004) { vec3 g = mix(vec3(.40, .36, .50), vec3(.12, .11, .24), smoothstep(0., .16, D)) * (.85 + .25 * vn(p * vec2(30., 80.)));
    vec2 u = p * vec2(9., 13.), id = floor(u), v = (fract(u) - .5) / vec2(9., 13.); float h = h2(id + 4.); if (h > .62) { v = rot(h * 40.) * v; float a = atan(v.y, v.x), L = length(v), st = L - (h > .82 ? .013 + .006 * cos(a * 5.) : .010); vec3 sc = h > .82 ? vec3(1., .66, .50) : vec3(.90, .76, .92); g = mix(g, sc * (.75 - 14. * L) , fl(st)); }
    float ca = pow(1. - abs(vn(p * 11. + t * .12) + vn(p * 17. - t * .10) - 1.), 5.); g += lt * ca * .10; c = mix(c, g * mix(vec3(1.), vec3(1.1, .7, .7), er), fl(-D) ); } }
  c += (uAc * gu * .12 + RED * inw(r0) * .16) * C;
  return c * mix(.26, .92, C);
}`
});
