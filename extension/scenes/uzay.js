// Depths of stars, a glowing nebula with dust lanes and a far spiral galaxy (Dizgi "Uzay")
TSkinLive.add({
  id: 'uzay', warp: [1,5,0],
  glsl: `
vec3 stars(vec2 p, float s, float thin, float t, float fi) {
  vec2 g = p * s, id = floor(g); float h = h2(id + fi * 31.); if (h < thin) return vec3(0.);
  float k = fract(h * 77.7), d = length(fract(g) - .2 - .6 * vec2(h2(id + 3.1), h2(id + 7.7))) / s, z = .0015 + .0022 * k * k * k;
  return mix(vec3(1., .80, .62), vec3(.66, .82, 1.), fract(h * 31.)) * (smoothstep(z, z * .25, d) * (.35 + .65 * k) + .30 * k * k * k * exp(-d * 150.)) * (.85 + .15 * sin(t * (.5 + k) + h * 60.));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float r0 = length(q), wi = inw(r0), wo = outw(r0), heat = min(1., uL.z + uX.w), t = uT, tw = uT + uW, er = min(uL.x, 1.);
  p += q / max(r0, .05) * (wi * .07 - wo * .04);
  vec3 ac = mix(uAc, RED, er * .7), cool = mix(vec3(.16, .38, .95), vec3(.55, .08, .16), er * .7);
  // gas, folded once by slower gas; dust in front of it
  vec2 u = p * 1.55 + vec2(t * .006, 3.); float w = fb2(u * 1.3), m = fb2(p * 5.2 + w * 3.2 - t * .008), n = fb2(u * 1.5 + w * 1.7) * .80 + m * .15;
  float A = exp(-sq((p.x - .60) * 1.9) - sq((p.y - .58) * 1.9)), B = exp(-sq((p.x + .68) * 2.0) - sq((p.y - .74) * 2.0)), body = .20 + 1.05 * A + .85 * B;
  float gas = smoothstep(.30, .85, n + .20 * (A + B)), core = smoothstep(.52, .92, n * .8 + m * .25 + .16 * (A + B)), dust = smoothstep(.44, .70, m * .72 + (1. - n) * .42);
  vec3 c = mix(vec3(.010, .013, .036), vec3(.022, .030, .080), w);
  c += mix(cool, mix(ac, cool, .25), smoothstep(.30, .70, w + (A - B) * .22)) * gas * body * (.36 + heat * .16 + er * .22) * (1. - dust * .80);
  c += mix(ac, vec3(1., .86, .74), .50) * core * core * body * (.52 + heat * .25) * (1. - dust * .88);
  c += (ac * A + cool * B) * .10;
  // a far spiral galaxy, seen from the side
  vec2 g = rot(.55) * (p - vec2(-.60, .27)); g.y *= 2.5; float r = length(g);
  if (r < .34) { float a = atan(g.y, g.x), arm = .5 + .5 * cos(2. * a - 8.5 * log(r + .012) + t * .02), f = exp(-r * 13.) * smoothstep(.34, .20, r); vec3 gc = mix(cool * .6 + vec3(.35, .42, .55), vec3(1., .82, .62), exp(-r * 22.));
    c += gc * (f * (.16 + 1.05 * arm * arm * (.55 + .8 * m)) + .95 * exp(-r * 48.)) * (1. - .55 * smoothstep(.55, .8, m) * step(.03, r)); }
  // three depths of stars, drifting at their own speed
  c += stars(p + vec2(tw * .0040, 0.), 40., .66, t, 0.) * .55 * (1. - dust * .7 * gas) + stars(p + vec2(tw * .0075, 4.), 22., .72, t, 1.) * .85 + stars(p + vec2(tw * .0120, 9.), 9., .74, t, 2.) * 1.15;
  // streaks while an attack leaves
  if (uL.y > .02) {
    float a = atan(q.y, q.x) / 6.2831853 + .5;
    for (int i = 0; i < 2; i++) {
      float N = 70. + float(i) * 57., x = a * N, id = floor(x), h = h2(vec2(id, 5. + float(i)));
      float z = fract(h * 9. + uW * (.12 + h * .10)), rr = .22 + z * z * 1.1, len = .03 + z * .30 * min(uL.y, 1.);
      c += mix(vec3(1.), uAc, h * .8) * smoothstep(rr - len, rr, r0) * (1. - smoothstep(rr, rr + .012, r0)) * exp(-sq((fract(x) - .5) * r0 * 6.2832 / N * 480.)) * z * min(uL.y, 1.) * .8;
    }
  }
  c += RED * wi * (.08 + n * .24) + mix(uAc, vec3(1.), .3) * wo * (.03 + n * .15);
  return c * mix(.42, 1., C);
}`
});
