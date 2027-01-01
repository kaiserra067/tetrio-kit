// Dunes in front of a huge low sun
TSkinLive.add({
  id: 'col', name: 'Desert', group: 'Nature', color: '#ff8b3d', warp: [.4, 1.6, 1.4],
  desc: 'Dunes in the haze of a huge low sun. Damage rolls in as a sandstorm from both sides, attacks sweep the sand off the crests.',
  glsl: `
// dune profile: smooth valleys, sharp crests; y = which side of the crest
vec2 dune(float x) { x += .55 * sin(x * .63 + 1.) + .22 * sin(x * 1.7); float s = sin(x); return vec2(1. - abs(s), s * cos(x)); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, ax = abs(p.x), sd = p.x < 0. ? -1. : 1., all = uX.w;
  float gu = env(uO0, .8) * exp(-sq((ax - .12 - uO0.x * 1.15) / (.13 + .10 * uO0.y))) + env(uO1, .8) * exp(-sq((ax - .12 - uO1.x * 1.15) / (.13 + .10 * uO1.y)));
  vec3 sun = mix(mix(uAc, vec3(1., .74, .38), .55), RED, max(er * .55, uX.y * .35));
  // sky; the air near the ground shimmers
  // which dune is in front here (the nearest that reaches this high); the sky is only drawn where there is none
  float f = 3., y = -1., X = 0., fr = 1.;
  for (int i = 0; i < 4; i++) {
    fr = 5.6 - f * 1.15; X = p.x * fr + f * 4.1 + 1.3;
    y = p.y - (.605 + f * .098 - (.030 + f * .026 + .05 * smoothstep(.2, .9, ax) * f * .5) * dune(X).x + (vn(vec2(p.x * 5., f)) - .5) * .014);
    if (y >= 0.) break;
    f -= 1.;
  }
  vec3 c;
  if (y < 0.) {
  float hz = smoothstep(.28, .60, p.y); vec2 s = p + vec2((vn(vec2(p.x * 10., p.y * 46. + t * 1.1)) - .5) * .008, (vn(vec2(p.x * 7. + 3., p.y * 34. + t * .9)) - .5) * .008) * hz * (1. + heat);
  vec2 m = s - vec2(.56, .435); float r = length(m), R = .235 + heat * .012;
  c = mix(vec3(.020, .012, .040), vec3(.20, .060, .060), smoothstep(-.05, .50, p.y)); c = mix(c, sun * .42, smoothstep(.34, .66, p.y) * (.45 + .55 * exp(-sq(p.x - .5) * 1.6)));
  vec2 g = p * 38., id = floor(g); float h = h2(id);
  if (h > .90) c += vec3(1., .85, .8) * (1. - smoothstep(0., .07, length(fract(g) - .5))) * (.25 + .2 * sin(t + h * 90.)) * smoothstep(.34, .05, p.y);
  c += sun * (exp(-max(r - R, 0.) * 7.) * .34 + exp(-max(r - R, 0.) * 2.4) * .10) * (1. + heat * .5 + all * .5);
  float ban = smoothstep(.35, .65, vn(vec2(s.x * 2.4 + t * .012, s.y * 30.))) * smoothstep(-.12, .20, m.y);
  c = mix(c, mix(sun * 1.05, mix(uAc, RED, .5) * .80, smoothstep(-R, R, m.y)) * (1. - ban * .42), smoothstep(R, R - .005, r) * .94);
  float cl = smoothstep(.50, .78, fb(vec2(p.x * 1.3 - t * .006, p.y * 9.) + 5.)) * smoothstep(.02, .2, p.y) * smoothstep(.52, .3, p.y);
  c = mix(c, sun * (.12 + .38 * exp(-r * 2.6)), cl * .5);
  } else {
  float gr = vn(p * vec2(230., 260.));
    // the crest line winds down the face
    vec2 d = dune(X + y * fr * (.95 + .5 * sin(y * 15. + f * 2.)) + (vn(vec2(p.x * 3., y * 11. + f)) - .5) * .30);
    float lit = smoothstep(-.03, .03, -d.y), far = 1. - f / 3.2;
    float rp = sin((y * (150. - f * 26.) + sin(p.x * 13. + y * 20.) * 1.4 + vn(p * 9. + f) * 6.)) * .5 + .5;
    vec3 sa = mix(vec3(.20, .078, .050), sun * .56, .45 + .3 * exp(-ax)), dk = mix(vec3(.030, .014, .034), vec3(.13, .042, .055), far * .8);
    float gl = exp(-abs(p.x - .5) * 1.1);
    c = mix(dk * (1. + .10 * rp), sa * (.50 + .55 * gl) * (.80 + .20 * rp + (gr - .5) * .12), lit * (.92 - f * .05) * exp(-y * (1.6 + f)));
    c += sun * exp(-y * 150.) * (.15 + .20 * gl) + sun * step(.965, gr) * lit * (.05 + all * .8 + uX.x * .35) * C;
    c = mix(c, sun * .30, far * far * .45);
    // sand torn off the crest
    if (gu > .003) c += sun * gu * exp(-y * 24.) * (.22 + .7 * vn(vec2(ax * 9. - T * 2.4, p.y * 60.)));
  }
  // wind over everything
  float ln = vn(vec2(ax * 3.6 - T * 1.3, p.y * 34. + ax * 5. + sin(ax * 8. - t) * 1.6)), ln2 = vn(vec2(ax * 9. - T * 2.6, p.y * 88. + ax * 13. + sin(ax * 6. + t * .6) * 2.)), low = smoothstep(.36, .80, p.y);
  c += sun * (gu * .85 * low + .035 * low) * (ln * ln * .7 + ln2 * ln2 * ln2);
  if (gu > .01) { float du = fb2(vec2(ax * 3.4 - T * .9, p.y * 7. + ax * 2.)); c = mix(c, sun * (.30 + .45 * du), min(gu, 1.) * smoothstep(.34, .8, du) * smoothstep(.40, .72, p.y) * .75); }
  // the sandstorm: a wall of rolling dust
  if (li > .005) {
    vec2 w = vec2(ax * 2.7 + T * .22, p.y * 2.7 + T * .06); float a = fb(w + sd * 7.), b = fb2(w * 2.1 + vec2(a * 1.8, a - t * .10) + sd * 3.);
    float fro = .98 - .52 * min(li, 1.15) + .10 * (1. - p.y), de = smoothstep(-.10, .13, ax - fro + (a - .45) * .46 + (b - .45) * .20) * smoothstep(0., .15, li);
    float fa = smoothstep(.22, .0, abs(ax - fro + (a - .45) * .46 - .03));
    vec3 du = mix(vec3(.21, .080, .045), mix(uAc, RED, .34) * vec3(.62, .66, .74), smoothstep(.28, .82, b * .8 + a * .3)) + mix(sun, RED, .35) * fa * b * b * .55;
    c = mix(c, du * (.55 + .55 * p.y), de * .95); c = mix(c, du * .8, er * .22 * low * C);
  }
  return c * mix(.36, 1., C);
}`
});
