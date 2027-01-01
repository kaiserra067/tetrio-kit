// Sleeping clouds with tiny faces
TSkinLive.add({
  id: 'pofuduk', name: 'Fluffy clouds', group: 'Cute', color: '#ffb3d9', warp: [0.4, 0.8, 0.3],
  desc: 'Plump sleeping clouds drift through the dusk. Attacks puff them outward, damage makes them pout and blush, combos bring little hearts.',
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
vec3 stars(vec2 p, float t) {
  vec2 g = p * 26., id = floor(g); float h = h2(id);
  if (h < .86) return vec3(0.);
  return mix(vec3(1., .85, .95), vec3(.8, .9, 1.), h2(id + 9.)) * smoothstep(.11, .0, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 5.)))) * (.40 + .25 * sin(t * .9 + h * 90.));
}
float bank(float x, float s) { float a = fract(x * s) - .5, b = fract(x * s * .73 + .37) - .5; return max(sqrt(.262 - a * a), sqrt(.255 - b * b) * .92) / s; }
float heart(vec2 z) { return length(vec2(z.x, z.y + .62 * sqrt(abs(z.x) + .004))) - .5; }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), sd = p.x < 0. ? -1. : 1.;
  vec3 c = mix(vec3(.050, .040, .135), vec3(.36, .17, .30), smoothstep(.05, .95, p.y));
  c += vec3(.30, .13, .10) * exp(-sq((p.y - .88) * 3.4)) * .7 + stars(p, t) * smoothstep(.75, .3, p.y);
  c += vec3(.20, .10, .22) * smoothstep(.45, .85, vn(vec2(p.x * 2. + t * .008, p.y * 5.)) * .8 + .1) * .5;
  c += (vec3(1., .72, .86) * outw(length(q)) + RED * .7 * inw(length(q))) * .16 * C;
  // far bank of clouds
  float b0 = .90 - .28 * smoothstep(.1, 1., ax) - bank(p.x + t * .004, 5.) * .95;
  c = mix(c, mix(vec3(.30, .18, .38), vec3(.20, .11, .27), smoothstep(b0, b0 + .22, p.y)), fl(b0 - p.y) * .85);
  for (int i = 0; i < 6; i++) {
    float f = float(i), s = mod(f, 2.) < .5 ? -1. : 1., k = floor(f * .5), h = h2(vec2(f, 7.));
    float sz = (k < .5 ? .115 : k < 1.5 ? .150 : .125) * (1. + at * .12 + .025 * sin(t * .7 + f * 2.));
    vec2 o = vec2(s * (.62 + .10 * sin(f * 2.4) + .055 * sin(t * .06 + f * 1.7) + at * .055), .17 + k * .25 + .012 * sin(t * .5 + f * 2.));
    vec2 z = (p - o) / sz; if (abs(z.x) > 1.9 || abs(z.y) > 1.3) continue;
    float d = length(z * vec2(.92, 1.)) - .72;
    d = min(d, length(z - vec2(-.78, .20)) - .50); d = min(d, length(z - vec2(.80, .17)) - .53); d = min(d, length(z - vec2(.36, -.42)) - .50); d = min(d, length(z - vec2(-.42, -.32)) - .46);
    float fy = z.y - .62; d = max(d, fy * .9);
    c += vec3(.5, .3, .5) * exp(-max(d, 0.) * 7.) * .07 * smoothstep(-.02, .02, d); if (d * sz > .003) continue;
    vec3 body = mix(vec3(.86, .70, .90), vec3(.70, .74, .98), h) * mix(.96, .56, smoothstep(-.8, .7, z.y));
    body = mix(body, vec3(.95, .42, .46) * mix(.95, .6, smoothstep(-.8, .7, z.y)), er * .55) + .10 * smoothstep(-.25, -.02, d) * smoothstep(.3, -.6, z.y);
    vec2 fc = face((z - vec2(0., -.02)) * 1.45, er, 1.);
    body = mix(body, vec3(1., .42, .52), fc.y * (.45 + .45 * er)); body = mix(body, vec3(.22, .12, .27), fc.x * .9);
    c = mix(c, body * .82, fl(d * sz));
  }
  // near bank
  float b1 = 1.02 - .20 * smoothstep(.15, 1., ax) - bank(p.x - t * .007 + 3., 3.6) * .70;
  c = mix(c, mix(vec3(.52, .32, .52), vec3(.27, .15, .33), smoothstep(b1, b1 + .16, p.y)) + RED * er * .08, fl(b1 - p.y));
  // hearts
  vec2 g = vec2(p.x, p.y + T * .035) * 9.; g.x += sin(t * .4 + p.y * 5.) * .15; vec2 id = floor(g); float hh = h2(id);
  float on = smoothstep(hh, hh + .15, hot * .62) * smoothstep(.34, .5, ax);
  if (on > 0.) { vec2 z = (fract(g) - .5) * rot((hh - .5) * .8) * (3.4 + h2(id + 4.) * 2.); c = mix(c, vec3(1., .50, .66), smoothstep(.05, -.05, heart(z - vec2(0., .2))) * on * .85); }
  return c * mix(.40, 1., C);
}`
});
