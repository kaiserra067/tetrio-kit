// Live background "Picture on water": the player's picture lies on a calm water surface.
TSkinLive.add({
  id: 'resim-su', name: 'Picture on water', group: 'Your picture', image: true, color: '#9fd8ff', warp: [.6, .5, .5],
  desc: 'Your own background picture on calm water. Attacks send rings out from the board, damage hits the water at the sides.',
  glsl: `
// slope of a train of rings around o with front radius R
vec2 rings(vec2 q, vec2 o, float R, float w, float f) { vec2 d = q - o; float r = length(d), x = (r - R) / w; return d / max(r, .02) * cos((r - R) * f) * exp(-x * x) * smoothstep(0., .06, r); }
vec2 drop(vec2 q, float i) {
  float t = uT * .23 + i * .37, n = mod(floor(t), 97.), a = fract(t) * 4.3; vec2 h = vec2(h2(vec2(n, i)), h2(vec2(i + 9., n)));
  return rings(q, vec2((h.x < .5 ? -1. : 1.) * (.42 + .45 * fract(h.x * 2.)), h.y - .5), a * .15, .035 + a * .012, 120.) * exp(-a * 1.1) * .22;
}
vec3 scene(vec2 p, vec2 q, float C) {
  vec2 s = vec2(0.), k;
  // calm swell, only a slope: crossing long waves
  float t = uT * .55 + uW * .5; vec2 w = q + .05 * vec2(sin(q.y * 9. + t * .7), cos(q.x * 8. - t * .6));
  k = vec2(.8, .6); s += k * cos(dot(w, k) * 17. + t * 1.3) * .30;
  k = vec2(-.55, .84); s += k * cos(dot(w, k) * 25. - t * 1.6) * .24;
  k = vec2(.25, -.97); s += k * cos(dot(w, k) * 41. + t * 2.1) * .14;
  s *= .42 * (1. + uL.z * .9 + uX.w * 1.2 + uX.y * .5);
  s += drop(q, 0.) + drop(q, 1.) + drop(q, 2.);
  float ri = env(uI0, 1.25), rj = env(uI1, 1.25), ro = env(uO0, 1.), rp = env(uO1, 1.);
  vec2 A = vec2(uI0.w * .66, uI0.z * .6 - .3), B = vec2(uI1.w * .66, uI1.z * .6 - .3), hit = vec2(0.);
  if (ri > .004) hit += rings(q, A, uI0.x * .55, .05 + .08 * uI0.y, 62.) * ri;
  if (rj > .004) hit += rings(q, B, uI1.x * .55, .05 + .08 * uI1.y, 62.) * rj;
  vec2 go = vec2(0.);
  if (ro > .004) go += rings(q, vec2(0.), .20 + uO0.x * .85, .05 + .08 * uO0.y, 50.) * ro;
  if (rp > .004) go += rings(q, vec2(0.), .20 + uO1.x * .85, .05 + .08 * uO1.y, 50.) * rp;
  vec2 S = s + (hit * 1.5 + go * 1.1) * mix(.35, 1., C) + rings(q, vec2(0.), .5, .3, 30.) * uX.x * .12;
  vec3 c = pic(q * .955 + vec2(0., .5) - S * .0145);
  float lum = dot(c, vec3(.3, .55, .15));
  // sky light on the slopes that face it, and light gathered by the waves
  float sp = dot(S, vec2(-.55, -.83)), gl = smoothstep(.16, .85, sp), dk = smoothstep(.1, .9, -sp);
  float ca = 1. - abs(sin(dot(w, vec2(7., 11.)) + sin(w.x * 19. - t) + t * .6)); ca *= 1. - abs(sin(dot(w, vec2(-12., 6.)) + sin(w.y * 17. + t * .8) - t * .5));
  vec3 li = mix(vec3(.80, .93, 1.), uAc, .5);
  c *= vec3(.80, .86, .91) * (1. - dk * .38) + ca * .13;
  c += li * (gl * (.10 + .34 * lum) );
  float H = clamp(length(hit) * 1.3, 0., 1.), G = clamp(length(go), 0., 1.), side = smoothstep(.36, .92, abs(p.x));
  c = mix(c, vec3(lum * 1.1 + .16, lum * .20 + .01, lum * .17 + .01), clamp(H * .75 + min(1., uL.x) * side * .55 + uX.y * side * .25, 0., .88));
  c += li * G * smoothstep(-.1, .8, dot(go, vec2(-.55, -.83))) * .22 + RED * H * smoothstep(-.1, .8, sp) * .35;
  c *= 1. + uX.w * .2;
  return c * mix(.42, 1., C) * (1. - .28 * smoothstep(.55, 1.08, length(q)));
}`
});
