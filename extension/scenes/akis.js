// Ribbons that wander slowly (Dizgi "Akis")
TSkinLive.add({
  id: 'akis', warp: [1.2,5,1.5],
  glsl: `
const vec3 bg = vec3(.035, .043, .075);

vec3 scene(vec2 p, vec2 q, float C) {
  float r0 = length(q), wi = inw(r0), wo = outw(r0), heat = uL.z, t = uT + uW;
  vec2 n = q / max(r0, .05); p += n * (wi * .10 - wo * .09);
  vec3 mid = bg * 2.5 + uAc * .015;
  vec2 w = vec2(fb(p * 1.3 + vec2(0., t * .035)), fb(p * 1.3 + vec2(5.2, 1.3 - t * .028)));
  float f = fb(p * vec2(1.1, 2.) + w * 2.1 + vec2(t * .018, 0.));
  float r = smoothstep(.32, .72, f), edge = 1. - abs(fract(f * 5. + t * .02) - .5) * 2.;
  float side = smoothstep(.2, .95, r0);
  vec3 ac = mix(uAc, RED, min(uL.x * side * 1.2, 1.));
  float line = pow(edge, 18.) * .30 * r, body = pow(r, 5.) * .05;
  vec3 c = mix(bg * .75, mid, min(r * 1.5, 1.)) + ac * (body + line) * (.7 + heat * 1.8 + uL.x * side * 2.4 + uL.y * .9);
  c += RED * wi * (.10 + line * 4. + r * .22) + mix(uAc, vec3(1.), .45) * wo * (.05 + line * 5. + r * .20);
  return c * mix(.72, 1., C);
}`
});
