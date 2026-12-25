// Bubble tea with smiling pearls
TSkinLive.add({
  id: 'boba', name: 'Boba tea', group: 'Cute', color: '#ffc38a', warp: [0.4, 1.0, 0.5],
  desc: 'Smiling pearls float up through milk tea. Attacks bounce them outward, damage tints the tea red, line clears pop the bubbles.',
  glsl: `
float fl(float d) { return smoothstep(.002, -.002, d); }
float arc(vec2 z, float r, float w, float s) { return smoothstep(w, w * .35, abs(length(z) - r)) * smoothstep(-.03, .03, z.y * s); }
// x: eyes and mouth, y: blush. z: the face in units of its size, y down; er: grumpy, sl: eyes closed
vec2 face(vec2 z, float er, float sl) {
  vec2 e = vec2(abs(z.x) - .36, z.y);
  float ey = mix(smoothstep(.13, .08, length(e * vec2(1.15, .85))), arc(e, .12, .06, 1.), sl);
  float mo = mix(arc(z - vec2(0., .13), .11, .055, 1.), arc(z - vec2(0., .34), .11, .055, -1.), er);
  float br = smoothstep(.05, .02, abs(e.y + .24 - e.x * .5)) * smoothstep(.17, .13, abs(e.x)) * er;
  return vec2(max(max(ey, mo), br), exp(-sq(length((vec2(abs(z.x) - .62, z.y - .22)) * vec2(1., 1.5)) / .19)));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(uL.z + uX.w, 1.), ax = abs(p.x), sd = p.x < 0. ? -1. : 1., r = length(q), gu = outw(r), pr = inw(r);
  vec3 tea = mix(vec3(.46, .26, .16), vec3(.52, .10, .09), er * .8);
  float n = fb(vec2(p.x * 2.2 + t * .02, p.y * 2.6 - t * .015) + .7 * vn(p * 3. + t * .03));
  vec3 c = tea * mix(1.05, .42, smoothstep(.05, 1., p.y)) + (vec3(.42, .30, .24) + RED * er * .08) * smoothstep(.45, .85, n) * mix(.60, .25, p.y);
  c += vec3(.5, .33, .22) * gu * .28 * C + RED * pr * .22 * C;
  // striped straw
  vec2 st = (p - vec2(.70, .4)) * rot(.16); float sw = abs(st.x) - .038, ln = st.x / .038;
  c = mix(c, mix(vec3(.93, .55, .66), vec3(.95, .87, .84), smoothstep(-.12, .12, sin((st.y + st.x * .6) * 42.))) * (.36 + .22 * (1. - ln * ln)), fl(sw) * smoothstep(.86, .62, st.y + .4) * .85);
  // pearls, far and near
  for (int i = 0; i < 2; i++) {
    float f = float(i), s = 6.2 - f * 2.3; vec2 w = vec2(p.x - sd * (gu * .07 + at * .075), p.y); vec2 g = vec2(w.x * s + f * .5, 0.); float k = floor(g.x), hk = h2(vec2(k, f + 2.));
    g.y = w.y * s + T * (.10 + .07 * hk + f * .04) + hk * 13.; vec2 id = floor(g); float h = h2(id + f * 31.);
    float cx = abs((k + .5 - f * .5) / s); if (h < .40 || cx < .36) continue;
    float R = .30 + .11 * h2(id + 5.); vec2 z = (fract(g) - .5 - vec2((h - .65) * .20 , .05 * sin(t * .9 + h * 40.))) / R; float d = length(z * vec2(1. + at * .06, 1. - at * .05)) - 1.;
    float l = length(z + vec2(.32, .42)); vec3 b = mix(vec3(.30, .15, .115), vec3(.10, .045, .045), smoothstep(.0, 1.25, l)) + RED * er * .07;
    b += vec3(.62, .36, .24) * smoothstep(.70, 1., length(z)) * smoothstep(-.3, .9, z.y) * .60;
    b += vec3(1., .93, .86) * (smoothstep(.24, .12, length((z + vec2(.40, .56)) * rot(.6) * vec2(.75, 1.4))) * .75 + smoothstep(.09, .05, length(z + vec2(.68, .22))) * .55);
    vec2 fc = face((z - vec2(0., .08)) * 1.25, er, step(.72, h2(id + 8.))); b = mix(b, vec3(1., .42, .42), fc.y * .55); b = mix(b, vec3(1., .88, .78), fc.x * .92);
    c = mix(c, mix(tea * .6, b, .55 + f * .45), fl(d * R / s)); c += tea * exp(-max(d, 0.) * 6.) * .10 * step(0., d);
  }
  // bubbles, popping on a line clear
  vec2 g = vec2(p.x * 13., 0.); float k = floor(g.x), hk = h2(vec2(k, 12.)); g.y = p.y * 13. + T * (.35 + .35 * hk) + hk * 17.; vec2 id = floor(g); float h = h2(id + 3.);
  if (h > .62 - hot * .25) { float o = .12 + .15 * h2(id + 6.), R = o * (1. + uX.x * .55); vec2 z = fract(g) - .5; float d = length(z), pop = 1. - uX.x * .55;
    c += vec3(1., .84, .70) * (smoothstep(.05, .0, abs(d - R)) * .34 * pop + smoothstep(.06, .02, length(z + R * .42)) * .55 * pop + uX.x * smoothstep(.03, .0, abs(d - R)) * step(.4, fract(atan(z.y, z.x) * 1.27)) * .5) * smoothstep(.28, .5, ax); }
  // milk foam
  float y = .085 + .035 * smoothstep(.2, .9, ax) + .012 * sin(p.x * 7. + t * .4) + .008 * sin(p.x * 17. - t * .3), fo = p.y - y;
  c = mix(c, mix(vec3(.92, .80, .70), vec3(.95, .58, .54), er * .6) * (.52 + .22 * smoothstep(-.10, 0., fo) + .10 * vn(p * 38.)), fl(fo) * .9); c += vec3(.5, .36, .27) * exp(-max(fo, 0.) * 16.) * .28;
  return c * mix(.34, .95, C);
}`
});
