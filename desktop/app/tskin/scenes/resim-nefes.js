// Live background "Breathing picture": the player's picture with slow zoom, drifting light and dust.
TSkinLive.add({
  id: 'resim-nefes', name: 'Breathing picture', group: 'Your picture', image: true, color: '#ffd9a8', warp: [.6, .8, .4],
  desc: 'Your own background picture, slowly breathing in drifting light and dust. Attacks sweep light over it, damage glows red at the sides.',
  glsl: `
vec3 dust(vec2 p, float s, float fi, float more) {
  vec2 g = vec2(p.x * s + uT * .03 * (1. + fi) + sin(uT * .11 + fi) * .4, p.y * s + uT * .045 + uW * .1), id = floor(g), f = fract(g) - .5; float h = h2(id + fi * 23.), k = h2(id + fi * 5. + 9.);
  f -= .3 * vec2(sin(uT * .31 + h * 50.), cos(uT * .23 + k * 50.)); float r = length(f), z = .02 + .045 * k * k + .01 * fi;
  return vec3(1., .90, .74) * smoothstep(.62 - more, 1., h) * smoothstep(z, z * .25, r) * (.55 + .45 * sin(uT * (.5 + k) + h * 60.));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float r = length(q), I = inw(r), O = outw(r), br = .5 + .5 * sin(uT * .13);
  // slow zoom and pan; hits push the picture a little
  vec2 u = q * (.935 - .035 * br - .022 * min(1., uL.x) + .012 * uX.x) + vec2(sin(uT * .071) * .020, cos(uT * .053) * .012);
  u += q / max(r, .05) * (O * -.018 + I * .012);
  vec3 c = pic(u + vec2(0., .5));
  float lum = dot(c, vec3(.3, .55, .15));
  // light that wanders over the picture, stronger where it is already bright
  float a = q.x * .86 + q.y * .5, sh = vn(vec2(a * 2.6 - uT * .035, uT * .05)) * .6 + vn(vec2(a * 6.5 + uT * .04, 3. - uT * .04)) * .4;
  sh = smoothstep(.42, .80, sh) * smoothstep(1.05, -.1, p.y);
  vec3 warm = mix(vec3(1., .88, .70), uAc, .4);
  c *= .80 + .08 * br + sh * .50 * (1. - .72 * lum);
  c += warm * sh * (.045 + .06 * lum);
  // the light sweep of an attack
  c = c * (1. + O * .26 * (1. - .85 * lum)) + warm * O * (.05 + .04 * lum);
  c *= 1. + uX.x * .18 + uX.w * .25;
  // damage: red from the sides
  float side = smoothstep(.34, .92, abs(p.x) + .06 * sin(p.y * 5. + uT * .6)), red = clamp(uL.x * side * .85 + I * .65 + uX.y * side * .28, 0., .92);
  c = mix(c, vec3(lum * .72 + .10, lum * .11, lum * .10), red) + RED * I * .16;
  c *= mix(.42, 1., C) * (1. - .30 * smoothstep(.55, 1.08, r));
  float more = uL.z * .25 + uX.w * .4 + uL.y * .15;
  vec3 d = dust(p, 24., 0., more) * .45 + dust(p, 13., 1., more) * .7 + dust(p + O * .02, 6., 2., more) * .55;
  return c + d * mix(warm, vec3(1., .3, .2), red) * (.35 + .9 * sh + O) * mix(.35, 1., C);
}`
});
