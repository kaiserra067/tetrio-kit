// Inside a glacier: cupped walls, icicles, light coming through
TSkinLive.add({
  id: 'buz', name: 'Ice cave', group: 'Nature', color: '#4cc3ff', warp: [.6, 1.6, .5],
  desc: 'Light wandering through blue ice. Damage cracks the walls with glowing fractures, attacks send light through them, combos make the ice glint.',
  glsl: `
// the nearest cup: xy = way to its middle, z = distance squared, w = how near the next one is
vec4 cups(vec2 p) {
  vec2 i = floor(p), f = fract(p), b = vec2(0.); float m = 9., m2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)); float h = h2(i + g); vec2 d = g + .15 + .7 * vec2(h, fract(h * 61.7)) - f; float l = dot(d, d);
    if (l < m) { m2 = m; m = l; b = d; } else if (l < m2) m2 = l;
  }
  return vec4(b, m, sqrt(m2) - sqrt(m));
}
float crackAt(vec2 p, vec4 e, float sd) { // how far the fractures have come
  float R = (.16 + .62 * e.y) * (1. - exp(-e.x * 5.)), l = length(p - vec2(sd * (.70 + .1 * e.z), .22 + .5 * fract(e.z * 3.7)));
  return smoothstep(R + .03, R - .10, l) * e.y * smoothstep(0., .08, e.x) * exp(-e.x / 1.1);
}
// a row of icicles: returns light, y = mask
vec2 icicles(vec2 p, float sc, float seed, float len, float wave) {
  float x = p.x * sc + seed * 3.7, id = floor(x), h = h2(vec2(id, seed)), k = h2(vec2(id, seed + 5.)), l = len * (.25 + .9 * h * h) * (.30 + .9 * smoothstep(.10, .8, abs(p.x)));
  float y = p.y / l, dx = fract(x) - .5 - (k - .5) * .25, w = .36 * pow(max(1. - y, 0.), .75) * (1. + .10 * sin(p.y * 90. + k * 20.));
  float m = smoothstep(w, w - .05, abs(dx)) * step(y, 1.), n = dx / max(w, .02);
  return vec2(m * (.10 + .55 * smoothstep(.55, 1., abs(n)) + .75 * exp(-sq((n + .35) * 6.)) + .5 * smoothstep(.5, 1., y) + wave * (1. + y)), m);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), heat = uL.z, sd = p.x < 0. ? -1. : 1., wv = outw(length(q)), all = uX.w;
  vec3 deep = vec3(.004, .020, .046), ice = uAc, pale = mix(uAc, vec3(.85, 1., 1.), .65), vio = mix(uAc, vec3(.45, .35, 1.), .6);
  float r = length(q * vec2(.95, 1.25)); vec2 dir = q / max(r, .02);
  // three arches, the nearest on the outside
  float k = 3., R = 0., Rn = 0., rj = (vn(dir * 5. + 5.) - .5) * .07; if (r > .28)
  for (int i = 0; i < 3; i++) {
    float f = float(i); Rn = .82 - f * .17 + (vn(dir * 1.7 + f * 9. + 3.) - .5) * .26 + rj * (1. - f * .9);
    if (r > Rn) { k = f; R = Rn; break; }
  }
  vec3 c = deep * .7; if (k > 2.5) c += ice * (.05 * vn(q * 5. + t * .03) + .13 * sq(smoothstep(.16, .52, r)) * (.5 + .5 * vn(q * vec2(9., 4.) + 3.)));
  if (k < 2.5) {
    vec2 s = q * (4.2 + k * 2.6) * vec2(.85, 1.35) + k * 11.; float sm = vn(s * 3.1); float sl = vn(s * .6); s += 1.1 * vec2(sl, vn(s * .6 + 31.)) + .22 * vec2(sm, 1. - sm); vec4 u = cups(s);
    vec3 N = normalize(vec3(u.xy * 1.5, .62)); float an = t * .05 + k;
    vec2 lp = vec2(sd * (.62 + .10 * sin(t * .11 + sd)), .42 + .24 * sin(t * .083 + sd * 2.)) - p; float ll = length(lp);
    float dif = max(dot(N, normalize(vec3(lp, .28))), 0.), sp = pow(max(dot(N, normalize(vec3(lp * .6 + vec2(.1 * sin(an), -.25), .7))), 0.), 26.);
    float thin = exp(-(r - R) * 13.), vein = pow(1. - abs(2. * vn(s * 1.3 + 40. + sm * .8) - 1.), 9.), body = vn(s * .55 + vec2(T * .05, -T * .035));
    float near = 1. - k * .10;
    c = mix(deep, ice * .30, dif * exp(-ll * 1.5) + .10) * (.55 + .75 * body) * near;
    c += mix(ice, vio, body) * exp(-ll * 3.4) * (.20 + .20 * body) + ice * vein * .055;
    c += ice * smoothstep(.10, .0, u.w) * (1. - sm) * (.05 + .11 * exp(-ll * 3.)); c *= .62 + .70 * (1. - sl) + .16 * sm;
    c += pale * sp * exp(-ll * 1.6) * (.42 + heat * .55 + uX.x * .5) + mix(ice, pale, thin) * thin * thin * (.30 + .12 * sin(t * .23 + k * 2.));
    // light sent through the ice
    float band = wv * (.35 + .9 * body + smoothstep(.2, 0., u.w) * .45 + vein);
    c += mix(ice, pale, .45) * band * .62 + mix(ice, pale, .3) * (min(uL.y, 1.) * .10 + all * .22) * (body + thin);
    c += mix(vec3(1., .5, .9), vec3(.4, 1., .8), fract(u.x + body * 2.)) * (heat * .10 + all * .22) * (sp + smoothstep(.10, .0, u.w) * .5);
    if (li > .01) {
      float cr = crackAt(p, uI0, sd) + crackAt(p, uI1, sd);
      if (cr > .002) {
        vec2 w = p * 6.5 + (vec2(vn(p * 16.), vn(p * 16. + 9.)) - .5) * .85; vec4 a = cups(w);
        float ln = exp(-a.w * 44.) + .32 * exp(-a.w * 8.);
        c += (mix(RED, vec3(1., .55, .42), clamp(ln * cr, 0., 1.)) * ln * 1.25 + RED * .08) * cr;
      }
      c = mix(c, c * vec3(1.35, .62, .72) + RED * .035 * body, min(li, 1.) * .65);
    }
    c *= .25 + .75 * smoothstep(R, R + .022, r);
  }
  // floor: polished ice
  float fl = .875 + (vn(vec2(p.x * 4., 2.)) - .5) * .05 - .05 * smoothstep(.4, .9, abs(p.x)), D = p.y - fl;
  if (D > 0.) {
    float st = vn(vec2(p.x * 9. + vn(p * 30.) * .5, D * 5.)), ln = vn(vec2(p.x * 26., D * 60.));
    c = mix(c * .45, deep + ice * (.03 + .16 * st * st) * exp(-D * 7.) , .75) + mix(ice, RED, min(li, 1.) * .8) * (exp(-D * 60.) * .22 + st * ln * .10 * (1. + li)) + pale * wv * st * .30;
  }
  // icicles in two rows
  vec3 il = mix(ice, RED, min(li, 1.) * .55); float ce = p.y + (vn(vec2(p.x * 3., 7.)) - .5) * .05;
  vec2 a = icicles(vec2(p.x, ce), 15., 2., .26, wv * .8), b = icicles(vec2(p.x, ce + .015), 8.5, 9., .44, wv);
  c = mix(c, deep * .8 + il * .30 * a.x + pale * a.x * a.x * .13, a.y * .92);
  c = mix(c, deep * .5 + il * .36 * b.x + pale * b.x * b.x * (.22 + heat * .1 + all * .2), b.y * .95);
  c = mix(c, deep + ice * .05, smoothstep(.035, .0, ce));
  return c * mix(.34, 1., C);
}`
});
