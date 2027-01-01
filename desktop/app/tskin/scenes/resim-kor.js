// Live background "Burning picture": heat haze, glowing edges and embers over the player's picture.
TSkinLive.add({
  id: 'resim-kor', name: 'Burning picture', group: 'Your picture', image: true, color: '#ff7a2e', warp: [.7, .6, .8],
  desc: 'Your own background picture with glowing edges, heat haze and embers. Damage burns inward from the sides, combos add embers, attacks send out a wave of heat.',
  glsl: `
vec3 ember(vec2 p, float s, float fi, float more) {
  vec2 g = vec2(p.x * s + sin(p.y * 5. + uT * .4 + fi * 2.) * .5, p.y * s + uT * (.38 + .13 * fi) + uW * .55), id = floor(g), f = fract(g) - .5; float h = h2(id + fi * 37.), k = h2(id + fi * 11. + 3.);
  f -= (vec2(k, fract(k * 13.)) - .5) * .55 + .08 * vec2(sin(uT * 1.1 + h * 40.), 0.); float r = length(f * vec2(1., .72)), z = .030 + .05 * k * k;
  return (vec3(1., .72, .36) * smoothstep(z, z * .2, r) + vec3(1., .26, .05) * exp(-r * 15.) * .42 * smoothstep(.5, .3, r)) * smoothstep(.72 - more, .95, h) * (.65 + .35 * sin(uT * (2. + k * 2.) + h * 70.));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float ax = abs(p.x), r = length(q), I = inw(r), O = outw(r), dmg = min(1.15, uL.x);
  // haze rises, strongest low down and at the sides
  vec2 hz = vec2(vn(vec2(p.x * 13., p.y * 9. + uT * .75)) - .5, vn(vec2(p.x * 11. + 7., p.y * 10. + uT * .9)) - .5);
  float hs = .0020 + .0065 * smoothstep(.5, 1.05, p.y) + .004 * smoothstep(.5, .9, ax) + .012 * dmg * smoothstep(.3, .8, ax) + .022 * O + .003 * uL.z;
  vec3 c = pic(q * .965 + vec2(0., .5) + hz * hs * 2. - q / max(r, .1) * O * .012); float lum = dot(c, vec3(.3, .55, .15));
  c *= vec3(.90, .82, .78);
  // distance to the burning edge: sides, and a little of the floor and ceiling
  float asp = uR.x / uR.y * .5, n = fb2(p * vec2(5.5, 4.6) + vec2(0., uT * .035)) * .94, fine = vn(p * 42. + vec2(0., uT * .16));
  float e = min(asp - ax, min(p.y + .045, 1.035 - p.y) * 1.25), dep = .012 + .035 * uX.y + (.21 * dmg + .03 * I) * smoothstep(.10, .55, ax);
  float d = e + (n - .5) * .19 + (fine - .5) * .022 - dep;
  vec3 hot = mix(vec3(1., .34, .07), uAc, .35), warm = mix(hot, vec3(1., .13, .05), min(.7, dmg * .7));
  float burnt = smoothstep(.006, -.012, d), rim = exp(-abs(d) * 75.), glow = exp(-max(0., d) * 13.) * exp(min(0., d) * 11.), sc = smoothstep(.11, .0, d);
  c = mix(c, c * vec3(.52, .27, .18), sc * .85);                                                     // scorched
  float vein = 0.; if (burnt > 0.) vein = sq(1. - abs(2. * fb2(p * 15. + vec2(0., uT * .04)) - 1.)); vein = smoothstep(.72, 1., vein) * (.25 + .9 * fine);  // glowing cracks in the char
  c = mix(c, vec3(.020, .010, .010) + c * .07 + warm * vein * (.30 * exp(d * 9.) + .30 * dmg * exp(d * 5.)), burnt);
  float pulse = .80 + .20 * vn(vec2(uT * .8, p.y * 4. + ax * 3.));
  c += (warm * rim * (.80 + .35 * dmg) + vec3(1., .75, .4) * rim * rim * .55 + warm * glow * (.17 + .22 * dmg)) * pulse * (.75 + .35 * uX.y + .4 * uX.x);
  c += hot * O * (.08 + .13 * lum) + RED * I * .10;
  c += warm * .10 * smoothstep(.62, 1.05, p.y) * (.7 + .6 * uL.z + uX.w);
  c *= mix(.42, 1., C) * (1. + uX.w * .08);
  float more = uL.z * .42 + dmg * .30 + uX.w * .5 + uL.y * .15, low = .35 + .65 * smoothstep(-.1, .9, p.y);
  c += (ember(p, 17., 0., more) * .7 + ember(p, 10.5, 1., more) * .85 + ember(p, 6., 2., more - .06)) * low * mix(.22, 1., C) * mix(vec3(1.), uAc * 1.3, .2);
  return c;
}`
});
