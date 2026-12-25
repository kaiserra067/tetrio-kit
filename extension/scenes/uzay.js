// Three depths of stars and a nebula (Dizgi "Uzay")
TSkinLive.add({
  id: 'uzay', warp: [1,5,0],
  glsl: `
const vec3 bg = vec3(.035, .043, .075);

vec3 scene(vec2 p, vec2 q, float C) {
  float r0 = length(q), wi = inw(r0), wo = outw(r0), heat = uL.z, t = uT, tw = uT + uW;
  vec2 n0 = q / max(r0, .05); p += n0 * (wi * .09 - wo * .05);
  vec3 mid = bg * 2.5 + uAc * .015, ac = mix(uAc, RED, min(uL.x, 1.) * .8);
  float n = fb(p * 1.7 + vec2(t * .008, 3.)), m = fb(p * 3.1 - vec2(t * .012, 7.));
  float neb = pow(max(n * m * 2.2 - .32, 0.), 1.5);
  vec3 c = mix(bg * .7, mid, smoothstep(.35, .8, n) * 1.2) + ac * neb * (.45 + heat * .6 + uL.x * 1.5);
  for (int i = 0; i < 3; i++) {
    float fi = float(i); vec2 g = p * (13. + fi * 9.) + vec2(tw * (.16 - fi * .045), fi * 17.3 + t * .03);
    vec2 id = floor(g); float h = h2(id + fi * 31.); if (h < .76) continue;
    vec2 o = vec2(h2(id + 3.1), h2(id + 7.7)) * .7 + .15; float d = length(fract(g) - o);
    float k = .65 + .35 * sin(t * (.8 + h * 2.5) + h * 60.), sz = (h - .72) * .34;
    c += mix(vec3(1.), ac, h2(id + 1.7) * .7) * ((1. - smoothstep(0., sz, d)) * .9 + exp(-d * d * 90.) * .20) * k * (1. - fi * .22);
  }
  // warp streaks while an attack leaves
  if (uL.y > .02) {
    float a = atan(q.y, q.x) / 6.2831853 + .5;
    for (int i = 0; i < 2; i++) {
      float N = 70. + float(i) * 57., x = a * N, id = floor(x), h = h2(vec2(id, 5. + float(i)));
      float z = fract(h * 9. + uW * (.12 + h * .10)), rr = .22 + z * z * 1.1, len = .03 + z * .30 * min(uL.y, 1.);
      float s = smoothstep(rr - len, rr, r0) * (1. - smoothstep(rr, rr + .012, r0));
      c += mix(vec3(1.), uAc, h * .8) * s * exp(-sq((fract(x) - .5) * r0 * 6.2832 / N * 520.)) * z * min(uL.y, 1.) * .95;
    }
  }
  c += RED * wi * (.16 + n * .4) + mix(uAc, vec3(1.), .3) * wo * (.05 + n * .22);
  return c * mix(.75, 1., C);
}`
});
