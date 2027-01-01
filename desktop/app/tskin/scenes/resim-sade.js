// Live background "Just your picture": the player's picture or video without any distortion.
TSkinLive.add({
  id: 'resim-sade', name: 'Just your picture', group: 'Your picture', image: true, color: '#cfe0ff', warp: [0, 0, 0],
  desc: 'Your picture or video as it is. Damage glows red at the sides, attacks send a soft light outward.',
  glsl: `
vec3 scene(vec2 p, vec2 q, float C) {
  float r = length(q), I = inw(r), O = outw(r);
  vec3 c = pic(p), light = mix(vec3(1.), uAc, .6);
  float lum = dot(c, vec3(.3, .55, .15));
  c *= 1. + uX.x * .03 + uX.w * .08 + uL.z * .05;
  // attacks: a soft light outward
  c = c * (1. + O * .14 * (1. - .85 * lum)) + light * O * .05;
  // damage: red from the sides
  float side = smoothstep(.34, .92, abs(p.x)), red = clamp(uL.x * side * .60 + I * .16 + uX.y * side * .25, 0., .72);
  c = mix(c, vec3(lum * .72 + .12, lum * .11, lum * .10), red) + RED * I * .10;
  return c * mix(.55, 1., C) * (1. - .12 * smoothstep(.6, 1.1, r));
}`
});
