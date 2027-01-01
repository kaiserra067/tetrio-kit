// A mountain valley before dawn: ridges, pines and drifting fog
TSkinLive.add({
  id: 'sisli-vadi', name: 'Misty valley', group: 'Atmosphere', color: '#ffb48a', warp: [.3, 1, .6],
  desc: 'Fog drifts between pine ridges before dawn, a lit cabin on the slope. Attacks part the fog with light, damage turns moon and mist red, combos bring the dawn.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
// height of ridge k (0 near .. 5 far)
float ridge(float x, float k) {
  float s = smoothstep(.10, .95, abs(x)), f = 1.7 + k * .55, a = n1(x * f + k * 7.3 + 3., k), b = k > 2.5 ? n1(x * f * 2.9 + k * 3.1, k + 9.) : .5 + .5 * sin(x * f * 6.3 + k * 3.1 + a * 5.);
  if (k > 2.5) { a = 1. - abs(2. * a - 1.); b = 1. - abs(2. * b - 1.); }
  return 1.03 - k * .092 - s * (.13 + .022 * k) - (.05 + .022 * k) * (a * .75 + b * .3);
}
// a pine: v from its foot, y up, H tall; negative inside
float pine(vec2 v, float H, float n) {
  float u = v.y / H; if (u > 1. || u < -.2) return 1.;
  float d = max(1. - u, 0.), ti = fract(d * n + .15 * abs(v.x) / H * n);
  return min(abs(v.x) - H * .24 * d * (.42 + .58 * ti) * smoothstep(1.02, .86, d), max(abs(v.x) - H * .014, u - .5));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, px = 1.1 / uR.y, ax = abs(p.x), er = min(uL.x, 1.), r0 = length(q), wo = outw(r0), wi = inw(r0), day = min(1., uL.z * .6 + uX.w * .7 + uX.x * .15);
  vec3 dawn = mix(mix(uAc, vec3(1., .66, .50), .5), vec3(1., .16, .10), er * .85);
  vec3 fog = mix(mix(vec3(.24, .33, .47), vec3(.50, .40, .43), smoothstep(-.5, .9, p.x) * .55 + day * .35), vec3(.42, .07, .07), er * .75 * smoothstep(.15, .7, ax));
  fog *= 1. + day * .35 + wo * .45;
  float ss = smoothstep(.10, .95, ax), N = vn(vec2(p.x * 3.1 + T * .035, p.y * 6. - t * .012)), clear = min(1., wo * 1.2 + uL.y * .35), Tr = 1., m; vec3 c = vec3(0.);
  // front to back, so that what is hidden costs nothing
  for (int i = 0; i < 6; i++) {
    float k = float(i), am = .05 + .022 * k, bt = 1.03 - k * .092 - ss * (.13 + .022 * k), HH = i == 0 ? .33 : i == 1 ? .165 : i == 2 ? .37 : i == 3 ? .046 : .02;
    if (p.y < bt - max(am * 1.05 + HH, .125 + ss * .022 + am * .52)) continue; // all of it lies lower
    float h = ridge(p.x, k) - (i > 2 ? .014 * n1(p.x * 61., k) : 0.), y = p.y - h, hz = k * .165, a = 0.;
    if (i == 2) { // the cabin and its light in the mist
      vec2 v = (p - vec2(.615, ridge(.615, 2.) - .004)) / .85;
      if (abs(v.x) < .22 && v.y > -.35 && v.y < .16) {
        vec3 li = mix(vec3(1., .62, .26), RED, er * .5);
        c += Tr * li * (exp(-length((v + vec2(.008, .022)) * vec2(1., 1.15)) * 17.) * .62 + .16 * exp(-length(v) * 9.)) * smoothstep(.22, .10, abs(v.x)) * smoothstep(.16, .06, v.y) * (.92 + .08 * sin(t * .9));
        float roof = max(-(v.y + .098 - abs(v.x) * .72), v.y + .098 - abs(v.x) * .72 - .013); roof = max(roof, abs(v.x) - .068);
        float body = max(max(abs(v.x) - .050, v.y - .02), -(v.y + .092 - abs(v.x) * .72)), ch = max(abs(v.x - .030) - .007, abs(v.y + .098) - .022);
        float win = max(abs(abs(v.x + .006) - .019) - .0105, abs(v.y + .030) - .0125);
        m = smoothstep(px, -px, win); m *= 1. - .6 * smoothstep(px * 2., 0., abs(abs(v.x + .006) - .019)); c += Tr * li * 1.25 * m; Tr *= 1. - m;
        m = smoothstep(px, -px, roof); c += Tr * m * (vec3(.10, .12, .17) + fog * .25); Tr *= 1. - m;
        m = smoothstep(px, -px, min(body, ch)); c += Tr * m * (vec3(.030, .026, .036) + li * .05); Tr *= 1. - m;
        // smoke from the chimney
        float s = -v.y - .115; if (s > 0.) { float sx = v.x - .030 - s * s * 1.6 - .012 * sin(s * 30. - t * .8) * smoothstep(0., .1, s); m = exp(-sq(sx / (.007 + s * .11))) * smoothstep(.22, .0, s) * smoothstep(0., .012, s) * .5; c += Tr * m * fog * 1.25; Tr *= 1. - m; }
      }
    }
    // pines, two rows on each of the nearer ridges
    if (i < 4) {
      float sc = i == 0 ? 6. : i == 1 ? 11. : i == 2 ? 19. : 46.; if (i == 2) HH = .090;
      if (-y < HH * 1.05 && y < .03) {
        for (int j = 0; j < 2; j++) {
          if (j > 0 && (a > .99 || i == 3)) break;
          float x = p.x * sc + float(j) * .5 + k * 3.7, id = floor(x), hh = h2(vec2(id, k * 2. + float(j) + 30.)), xc = (id + .5 - float(j) * .5 - k * 3.7) / sc;
          if (hh < .22 || (i == 0 && abs(xc) < .42) || (i == 2 && abs(xc - .615) < .055)) continue;
          float H = HH * (.42 + .62 * hh) * (i == 0 ? smoothstep(.30, .85, abs(xc)) : 1.), dx = x - id - .5 - (fract(hh * 7.) - .5) * .45;
          vec2 v = vec2(dx / sc, .012 - y); v.x -= sin(t * .5 + id) * .010 * sq(max(v.y, 0.) / H) * H;
          a = max(a, smoothstep(px, -px, pine(v, H, 6. + floor(hh * 4.))));
        }
      }
    }
    a = max(a, smoothstep(-px, px, y));
    if (a > 0.) {
      vec3 col = mix(vec3(.012, .022, .034), fog * mix(.95, .80, k / 5.), hz) ;
      col = mix(col, fog * 1.05, smoothstep(.0, .15 + .03 * k, y) * (.35 + .10 * k)); // mist in the hollows
      if (i > 2) col += mix(vec3(.22, .28, .40), dawn, smoothstep(-.3, .5, p.x)) * exp(-max(y, 0.) * 55.) * .10;
      c += Tr * a * col; Tr *= 1. - a;
    }
    if (Tr < .05) break;
    // a sheet of fog behind this ridge
    if (i == 5) break; float yb = p.y - bt + .092 + ss * .022 + (am + .022) * .52, nn = .55 + .45 * sin(p.x * (5. + k * 1.3) + p.y * 5. + T * (.07 - k * .015) + k * 2.4 + N * 4.5);
    if (i < 5) { m = smoothstep(-.02, .13, yb) * smoothstep(.22, .85, nn) * (.82 - k * .06) * (1. - clear * .75); c += Tr * m * fog * (1.02 + .35 * nn); Tr *= 1. - m; }
  }
  if (Tr > .01) {
    float v = clamp(p.y / .62, 0., 1.);
    vec3 s = mix(vec3(.035, .060, .135), vec3(.17, .23, .36), smoothstep(0., .75, v)); s = mix(s, mix(vec3(.36, .33, .42), dawn * .75, .35 + .4 * day), smoothstep(.45, 1.1, v) * (.55 + .45 * smoothstep(-.6, .7, p.x)));
    s += dawn * (.26 + .4 * day) * exp(-sq((p.x - .66) * 1.9) - sq((p.y - .56) * 3.6));
    vec2 g = p * 24., id = floor(g); float h = h2(id); if (h > .84) s += vec3(.8, .9, 1.) * smoothstep(.09, .0, length(fract(g) - .25 - .5 * vec2(h2(id + 3.), h2(id + 5.)))) * (.35 + .15 * sin(t * .7 + h * 90.)) * smoothstep(.42, .05, p.y);
    vec2 o = p - vec2(-.60, .185); float r = length(o); vec3 mc = mix(vec3(.95, .93, .88), vec3(1., .34, .26), er * .8);
    float mm = smoothstep(px, -px, r - .062); s += mc * (exp(-r * 13.) * .30 + exp(-r * 4.) * .22) ;
    if (mm > 0.) s = mix(s, mc * (.96 - .26 * smoothstep(.40, .72, fb2(o * 30. + 11.)) - .16 * smoothstep(.02, .062, r)), mm);
    float cl = fb2(vec2(p.x * 1.5 - T * .010, p.y * 9. + p.x * .8)); s = mix(s, mix(vec3(.30, .33, .44), dawn * .8, smoothstep(-.3, .8, p.x) * .6), smoothstep(.50, .85, cl) * .45 * smoothstep(.0, .2, p.y));
    // a loose flock crossing the moon
    float fx = mod(T * .012 + .2, 2.6) - 1.4; vec2 b0 = p - vec2(fx, .235 + .02 * sin(t * .13));
    if (abs(b0.x) < .16 && abs(b0.y) < .07) for (int i = 0; i < 6; i++) { float f = float(i), sd = mod(f, 2.) * 2. - 1., n = floor((f + 1.) * .5); vec2 b = b0 - vec2(-n * .037 - .006 * sin(f * 5.), sd * n * .013 + .004 * sin(t * .5 + f * 2.)); b.x = abs(b.x);
      float fl = .55 + .40 * sin(t * 2.2 + f * 1.3); s = mix(s, vec3(.03, .04, .07), smoothstep(.0028, .0012, abs(b.y + b.x * fl - b.x * b.x * 48. * fl)) * step(b.x, .0135)); }
    c += Tr * s;
  }
  c += (mix(vec3(.7, .85, 1.), dawn, .5) * wo * .10 + RED * wi * .13) * C;
  // fireflies of a combo
  float hot = min(1., uL.z + uX.w); if (hot > .02 && p.y > .42) { vec2 g = vec2(p.x + .02 * sin(t * .4 + p.y * 9.), p.y + t * .008) * 11., id = floor(g); float h = h2(id + 5.); c += vec3(1., .80, .40) * exp(-length(fract(g) - .3 - .4 * vec2(h2(id + 1.), h2(id + 2.))) * 13.) * step(h, .5) * smoothstep(-.2, 1., sin(t * .9 + h * 60.)) * hot * C * smoothstep(.42, .58, p.y); }
  return c * mix(.30, 1., C);
}`
});
