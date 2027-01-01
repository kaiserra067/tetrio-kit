// Sparks rising from a bed of glowing coals (Dizgi "Kor")
TSkinLive.add({
  id: 'kor', warp: [0.6,1.6,1.2],
  glsl: `
// coals: x = distance to the gap between two of them, y = number of the coal, z = distance to its middle
vec3 coals(vec2 p) {
  vec2 i = floor(p), f = p - i; float a = 9., b = 9., n = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)); float h = h2(i + g); vec2 d = g + .15 + .7 * vec2(h, fract(h * 57.3)) - f; float l = dot(d, d);
    if (l < a) { b = a; a = l; n = h; } else b = min(b, l);
  }
  a = sqrt(a); return vec3(sqrt(b) - a, n, a);
}
float p0;
float front(float y, vec4 e) { return env(e, .8) * exp(-sq((y - 1.05 + e.x * 1.15 - abs(p0) * .12) / (.06 + .10 * e.y))); }
vec3 scene(vec2 p, vec2 q, float C) {
  float heat = uL.z, y = p.y, t = uT, tw = uT + uW, li = min(uL.x, 1.2), ax = abs(p.x), all = uX.w;
  p0 = p.x; float up = front(y, uO0) + front(y, uO1); // an attack is a front of hot air that climbs
  p.x += up * .025 * sin(y * 30. + t * 2.);
  vec3 ac = mix(uAc, RED, min(li, 1.) * .55), hot = mix(ac, vec3(1., .80, .42), .62);
  float side = smoothstep(.12, .85, ax), bed = .925 - .115 * side - .020 * vn(vec2(p.x * 5., 3.)), h = bed - y, br = .75 + .25 * sin(t * .37 + p.x * 3.) + heat * .35 + all * .4 + li * .5;
  vec3 c = mix(vec3(.050, .020, .026), vec3(.010, .011, .024), smoothstep(.95, .1, y));
  if (h > -.01) {
    // smoke, lit from below
    vec2 s = vec2(p.x * 2.1 + .25 * sin(y * 3.1 + t * .10), y * 1.7 + tw * .055); float a = fb2(s + .9 * vn(s * 1.3 + 7.)), b = smoothstep(.36, .80, a), lo = exp(-h * 2.6);
    c = mix(c, vec3(.060, .052, .070) + ac * (.05 + .42 * lo * br) , b * (.30 + .5 * side)); c += ac * (exp(-h * 6.) * .30 * (.35 + .65 * side) + lo * .06) * br;
    // low flames, higher at the sides; damage lets them climb
    float H = (.030 + .150 * side * (.55 + .75 * vn(vec2(p.x * 3.2, t * .16)))) * (1. + heat * .5 + all * .5) + li * .46 * side;
    if (h < H * 1.7) {
      float u = max(h, 0.) / H, n = vn(vec2(p.x * 9. + sin(h * 14. - t * 1.1) * .25, h * 6.5 + tw * .85)) * .62 + vn(vec2(p.x * 21. + sin(h * 24. - t * 1.6) * .3, h * 13. + tw * 1.45)) * .38;
      float fl = n * 1.25 + .28 - u * .95, m = smoothstep(.10, .55, fl);
      c = mix(c, c * .6, m) + mix(ac * vec3(.75, .42, .4), hot, smoothstep(.35, .95, fl)) * m * (.14 + .80 * smoothstep(.2, 1., fl)) * (.35 + .65 * side);
    }
  }
  if (h < 0.) {
    float D = -h, z = 1. / (D + .16); vec3 k = coals(vec2(p.x * z * 1.7, z * 1.9) + 20.);
    float w = smoothstep(.25, .75, vn(vec2(p.x * z * .8 - t * .05, z * 1.5 + t * .09))), gap = exp(-k.x * (6. + 40. * smoothstep(.02, .0, D))), g2 = gap * gap; 
    vec3 ash = mix(vec3(.040, .028, .032), vec3(.13, .10, .10), k.y) * (.25 + 1.1 * smoothstep(.62, .0, k.z + .5 * D)) * (.7 + .5 * vn(p * 120.));
    vec3 co = ash + ac * (gap * (.10 + .80 * w) + (.05 + .30 * w) * smoothstep(.45, .9, k.y) * smoothstep(.75, .1, k.z)) * br + hot * g2 * g2 * w * w * 1.1 * br;
    c = mix(c, co * (.40 + .60 * side), smoothstep(0., .006, D)); c += ac * exp(-D * 26.) * .22 * br;
  }
  // sparks
  for (int i = 0; i < 4; i++) {
    float fi = float(i), s = 6. + fi * 4.;
    vec2 g = vec2(p.x * s + sin(p.y * 4. + t * .35 + fi * 2.) * .5, p.y * s + tw * (.55 + fi * .28));
    vec2 id = floor(g); float hh = h2(id + fi * 13.), on = smoothstep(.84 - li * .30, .86 - li * .24, hh); if (on <= 0.) continue;
    vec2 o = vec2(fract(hh * 91.7), fract(hh * 37.1)) * .6 + .2, v = fract(g) - o; float d = length(v * vec2(1., .75));
    float l = (.55 + .45 * sin(t * (1. + hh * 2.) + hh * 50.)) * smoothstep(.0, .9, y + li * .3 + up * .4);
    c += (ac * exp(-d * d * 60.) * .42 + hot * (1. - smoothstep(.01, .055, d))) * l * on * (.85 + heat * .8 + li * .5 + up * 1.4);
  }
  c += mix(uAc, vec3(1., .85, .6), .45) * up * .16 + RED * li * .05 * side;
  return c * mix(.42, 1., C);
}`
});
