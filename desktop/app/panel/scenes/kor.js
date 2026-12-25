// Sparks rising from below (Dizgi "Kor")
TSkinLive.add({
  id: 'kor', warp: [0.6,1.6,1.2],
  glsl: `
const vec3 bg = vec3(.035, .043, .075);

vec3 scene(vec2 p, vec2 q, float C) {
  float heat = uL.z, y = p.y, t = uT, tw = uT + uW, li = min(uL.x, 1.2);
  // an attack is a front of hot air that climbs
  float up = 0.;
  up += env(uO0, .8) * exp(-sq((y - 1.05 + uO0.x * 1.15 + abs(p.x) * -.12) / (.06 + .10 * uO0.y)));
  up += env(uO1, .8) * exp(-sq((y - 1.05 + uO1.x * 1.15 + abs(p.x) * -.12) / (.06 + .10 * uO1.y)));
  p.x += up * .03 * sin(y * 30. + t * 3.);
  vec3 mid = bg * 2.5 + uAc * .015, ac = mix(uAc, RED, min(li, 1.) * .55);
  float w = fb(vec2(p.x * 1.4 + sin(t * .11) * .4, y * 1.1 + tw * .07));
  vec3 c = mix(mid * .55, bg * .7, smoothstep(0., .7, y)) + ac * pow(y, 4.) * (.06 + .34 * w) * (.8 + heat + li * 1.5);
  // damage: fire climbs the sides
  float fl = fb(vec2(p.x * 3.2, y * 2.2 + tw * .55)), climb = (1. - y) - li * .62 * smoothstep(.15, .85, abs(p.x)) - .02;
  c += mix(RED, uAc, fl) * smoothstep(.12, -.32, climb + fl * .45 - .12) * fl * li * .95;
  for (int i = 0; i < 4; i++) {
    float fi = float(i), s = 6. + fi * 4.;
    vec2 g = vec2(p.x * s + sin(p.y * 4. + t * .35 + fi * 2.) * .5, p.y * s + tw * (.55 + fi * .28));
    vec2 id = floor(g); float h = h2(id + fi * 13.), on = smoothstep(.80 - li * .30, .81 - li * .22, h); if (on <= 0.) continue;
    vec2 o = vec2(h2(id + 2.3), h2(id + 9.1)) * .6 + .2; float d = length((fract(g) - o) * vec2(1., .75));
    float l = (.5 + .5 * sin(t * (1.5 + h * 3.) + h * 50.)) * smoothstep(-.05, .9, y + li * .3 + up * .4);
    c += (ac * exp(-d * d * 70.) * .45 + mix(ac, vec3(1.), .55) * (1. - smoothstep(0., .045 * h, d))) * l * on * (.8 + heat * .8 + li * .7 + up * 1.6);
  }
  c += mix(uAc, vec3(1., .85, .6), .45) * up * (.10 + w * .42);
  return c * mix(.72, 1., C);
}`
});
