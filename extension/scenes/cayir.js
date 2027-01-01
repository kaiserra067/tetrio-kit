// Tall grass, a full moon and fireflies
TSkinLive.add({
  id: 'cayir', name: 'Moon meadow', group: 'Nature', color: '#d6ff5c', warp: [.5, 1.2, 1],
  desc: 'Tall grass and fireflies under a full moon. Attacks run through the grass as a gust, damage bends it and turns the moon red, combos wake more fireflies.',
  glsl: `
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, ax = abs(p.x), sd = p.x < 0. ? -1. : 1.;
  float gu = outw1(ax + .08, uO0) + outw1(ax + .08, uO1), pr = inw1(ax + .1, uI0) + inw1(ax + .1, uI1), awake = min(1., heat + uX.w + uX.x * .5);
  vec3 moon = mix(vec3(.80, .90, 1.), vec3(1., .20, .10), er * .92), air = mix(vec3(.11, .20, .30), vec3(.34, .06, .05), er * .85);
  vec3 c = mix(vec3(.012, .022, .058), air * .80, smoothstep(.0, .72, p.y));
  if (p.y < .80) {
  vec2 m = p - vec2(-.60, .235); float r = length(m), R = .112;
  vec2 g = p * 36., id = floor(g); float h = h2(id);
  if (h > .88) c += vec3(.8, .9, 1.) * (1. - smoothstep(0., .07, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 5.))))) * (.32 + .26 * sin(t * 1.2 + h * 90.)) * smoothstep(.55, .2, p.y) * smoothstep(.1, .4, r);
  if (r < R + .01) {
    float ma = fb2(m * 21. + 4.), cr = vn(m * 46.), b = sqrt(max(1. - sq(r / R), 0.));
    c = mix(c, moon * (.60 + .42 * smoothstep(.25, .75, ma) + .10 * cr) * (.62 + .38 * b), smoothstep(R, R - .004, r));
  }
  // thin clouds, brighter near the moon
  if (p.y < .62) { float n = fb(vec2(p.x * 1.5 + t * .010, p.y * 5.5) + 3.), cl = smoothstep(.36, .72, n) * smoothstep(.62, .25, p.y);
  c = mix(c, moon * (.060 + .46 * exp(-r * 3.4)), cl * .78); }
  c += moon * (exp(-r * 9.) * .24 + exp(-r * 2.4) * .11) * (1. + er * .5);
  // hills and a far line of trees
  float a1 = .60 - .06 * sin(p.x * 2.6 + 1.) - .035 * vn(vec2(p.x * 5., 1.)), a2 = .665 + .05 * sin(p.x * 3.1 + 2.2) - .028 * vn(vec2(p.x * 9., 4.)) - .022 * vn(vec2(p.x * 60., 2.)) * smoothstep(.45, .7, vn(vec2(p.x * 7., 9.)));
  c = mix(c, air * .50, smoothstep(0., .004, p.y - a1)); c = mix(c, air * .26, smoothstep(0., .004, p.y - a2));
  c += air * exp(-sq((p.y - .70) * 11.)) * (.30 + .5 * vn(vec2(p.x * 3. - t * .03, p.y * 9.)));
  }
  // grass, far to near
  for (int i = 0; i < 5; i++) {
    float f = float(i), sc = 47. - f * 7.6, base = .80 + f * .075, H = mix(.11, .35, smoothstep(.12, .85, ax)) * (.62 + f * .20), y = base - p.y;
    if (y > H * 1.25 || y < -.075 && i < 4) continue; // too high, or the next row covers this one
    vec3 body = mix(vec3(.045, .115, .098), vec3(.010, .034, .032), f / 4.) + air * .12 * (1. - f / 4.);
    if (y < 0.) { c = body * .55; continue; }
    float wind = (vn(vec2(p.x * 1.5 - t * .30, f * .4)) - .25) * .11 + .012 * sin(t * 1.5 + p.x * 11. + f) + sd * (gu * .20 + uL.y * .03) - sd * (pr * .22 + li * .06);
    float yy = y / H, x0 = p.x - wind * yy * yy * (.7 + f * .12), sh = 0., ma = 0., ti = 0.;
    for (int j = 0; j < 2; j++) {
      float fj = float(j), x = x0 * sc + f * 7.7 + fj * .5, k = floor(x), hh = h2(vec2(k, f * 3. + fj * 17.)), le = h2(vec2(k, f + 40. + fj)) - .5, top = .45 + .75 * hh, v = yy / top;
      float dx = fract(x) - .5 - le * v * v * .55, w = max(.24 * (1. - v * v), .085) * step(v, 1.);
      if (hh > .80 && f > 1.) w = max(w * .55, .17 * smoothstep(.70, .80, v) * smoothstep(1.03, .93, v) * (.75 + .25 * sin(yy * 75.))); // an ear of grass
      float s = smoothstep(w, w * .45, abs(dx)) * smoothstep(1.02, .90, v) * step(.001, w); if (s > ma) { ma = s; ti = v; sh = dx / max(w, .01); }
    }
    float rim = smoothstep(.15, -.9, sh * sign(p.x + .60)) * .8 + .2, edge = exp(-abs(p.x + .60) * 1.1) * .75 + .25;
    vec3 gr = body * (.40 + 1.0 * ti) + moon * ti * ti * rim * edge * (.44 - f * .045) * (1. + gu * 3.2) + mix(vec3(.2, .8, .5), moon, .5) * gu * ti * .17 + RED * pr * ti * .28;
    c = mix(c, gr, ma);
    // low mist between the rows
    if (i < 3) c += air * exp(-sq((p.y - base + .03) * 17.)) * .16 * vn(vec2(p.x * 4. + t * .04 + f * 5., f));
  }
  // fireflies
  for (int i = 0; i < 3; i++) {
    float f = float(i), s = 7. + f * 4.; vec2 w = p + vec2(sin(t * .13 + f * 2. + p.y * 3.) * .03 - sd * gu * .04, sin(t * .17 + f + p.x * 4.) * .025), G = w * s + f * 13., I = floor(G);
    float k = h2(I + f * 7.); if (k > .30 + awake * .55) continue;
    vec2 o = .5 + .27 * vec2(sin(t * (.21 + k * .3) + k * 60.), cos(t * (.17 + k * .4) + k * 90.)); float dc = length(fract(G) - o), d = dc / s, bl = smoothstep(.15, .9, .5 + .5 * sin(t * (.55 + k) + k * 140.));
    float on = smoothstep(.30 + awake * .55, .22 + awake * .5, k) * smoothstep(.36, .56, p.y) * (.25 + .75 * bl) * (1. + awake * .4);
    c += mix(uAc, vec3(1., .85, .4), k) * (exp(-d * 420.) * 1.6 + exp(-d * 60.) * .34 * smoothstep(.23, .02, dc)) * on * (1. - f * .2);
  }
  return c * mix(.42, 1., C);
}`
});
