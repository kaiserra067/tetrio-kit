// Lollipops and gumdrops
TSkinLive.add({
  id: 'sekerleme', name: 'Candy land', group: 'Cute', color: '#ff9ad5', warp: [0.4, 1.6, 0.3],
  desc: 'Lollipops and gumdrop hills in the moonlight. Attacks spin the lollipops, damage rains red candies, combos sparkle.',
  glsl: `
float fl(float d) { return smoothstep(.002, -.002, d); }
vec3 stars(vec2 p, float t) {
  vec2 g = p * 26., id = floor(g); float h = h2(id);
  if (h < .86) return vec3(0.);
  return mix(vec3(1., .85, .95), vec3(.8, .9, 1.), h2(id + 9.)) * smoothstep(.11, .0, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 5.)))) * (.40 + .25 * sin(t * .9 + h * 90.));
}
float bank(float x, float s) { float a = fract(x * s) - .5, b = fract(x * s * .73 + .37) - .5; return max(sqrt(.262 - a * a), sqrt(.255 - b * b) * .92) / s; }
vec3 candy(float k) { return .5 + .5 * cos(6.28318 * (k * .8 + vec3(.0, .36, .62))) * vec3(.9, .55, .6) + vec3(.12, .06, .12); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), r0 = length(q);
  vec3 c = mix(vec3(.060, .030, .130), vec3(.33, .15, .34), smoothstep(0., .9, p.y)) + stars(p, t) * smoothstep(.7, .2, p.y) * (1. + hot);
  // cotton candy
  float b0 = .10 + .06 * smoothstep(.2, .9, ax) + bank(p.x + t * .005, 4.) * .60; c = mix(c, mix(vec3(.44, .25, .46), vec3(.30, .24, .48), .5 + .5 * sin(p.x * 5.)) * (.55 + 1.6 * p.y), fl(p.y - b0) * .8);
  c += (vec3(1., .75, .9) * outw(r0) + RED * inw(r0)) * .15 * C;
  // far gumdrops
  float b1 = .86 - .20 * smoothstep(.1, 1., ax) - bank(p.x + 1.3, 5.) * .9; c = mix(c, mix(vec3(.34, .20, .44), vec3(.17, .09, .25), smoothstep(b1, b1 + .2, p.y)), fl(b1 - p.y));
  // lollipops
  for (int i = 0; i < 6; i++) {
    float f = float(i), s = mod(f, 2.) < .5 ? -1. : 1., k = floor(f * .5), R = k < .5 ? .070 : k < 1.5 ? .110 : .080, h = h2(vec2(f, 5.));
    vec2 o = vec2(s * (k < .5 ? .47 : k < 1.5 ? .64 : .81), (k < .5 ? .62 : k < 1.5 ? .40 : .57) + (h - .5) * .10), v = p - o; v.x += (v.y - .4) * .03 * sin(t * .5 + f * 2.);
    if (abs(v.x) > .16 || v.y < -.16) continue;
    c = mix(c, vec3(.88, .80, .88) * (.72 - 14. * abs(v.x + .002)), fl(max(abs(v.x) - .0065, -v.y)) );
    float r = length(v), a = atan(v.y, v.x), sp = sin(a * 3. + r / R * 6.5 - s * T * .30); vec3 k1 = candy(h + f * .17), b = mix(vec3(.96, .88, .92), k1, smoothstep(-.25, .25, sp)); b = mix(b, b * vec3(1., .55, .55), er * .5);
    b *= .60 + .30 * smoothstep(R, -R, v.x + v.y); b *= 1. - .35 * smoothstep(R * .82, R, r); b += .45 * smoothstep(.35, .10, length((v / R + vec2(.42, .50)) * rot(.7) * vec2(.6, 1.6)));
    c += k1 * exp(-max(r - R, 0.) * 26.) * (.07 + .12 * at) * step(R, r); c = mix(c, b, fl(r - R));
    vec2 w = vec2(abs(v.x) - .017, v.y - R - .012); c = mix(c, k1 * .85, fl(max(abs(w.y) - .004 - abs(v.x) * .45, abs(v.x) - .032)));
  }
  // near gumdrops with sugar
  for (int i = 0; i < 2; i++) {
    float f = float(i), s = 4.2 - f * 1.1, x = p.x * s + f * .5 + .2, k = floor(x), hh = h2(vec2(k, f + 3.)), u = fract(x) - .5, X = (k + .3 - f * .5) / s, base = 1.05 + f * .05, H = (.17 + .10 * hh) * smoothstep(-.1, .75, abs(X)) + .05; if (p.y < base - H - .012) continue;
    float v = (base - p.y) / H, d = pow(pow(abs(u) * 2.05, 2.6) + pow(max(v, 0.), 2.6) + .0001, .385) - 1.;
    vec3 g = candy(hh * 1.3 + f * .3) * mix(.30, .74, clamp(v, 0., 1.)); g = mix(g, g * vec3(1.1, .5, .5), er * .5); g += .16 * smoothstep(-.25, 0., d) + .28 * smoothstep(.22, .05, length(vec2(u + .17, (v - .68) * .6)));
    vec2 z = p * 95.; float sg = h2(floor(z)); g += smoothstep(.40, .10, length(fract(z) - .5)) * step(.80, sg) * (.22 + .5 * hot * (.5 + .5 * sin(t * 2. + sg * 90.)));
    c = mix(c, g, fl(d * H * .6));
  }
  // red candies, falling at the sides
  if (er > .02) { float k = floor(p.x * 7.), hk = h2(vec2(k, 4.)); vec2 g = vec2(p.x * 7., p.y * 7. - T * (.9 + .5 * hk) + hk * 19.), id = floor(g); float h = h2(id + 6.), on = smoothstep(h, h + .12, er * .85) * smoothstep(.36, .5, ax);
    vec2 z = (fract(g) - .5) * rot(h * 6. + t * .6); float d = length(z) - .19, w = max(abs(z.y) - (abs(z.x) - .12) * .75, abs(z.x) - .36); vec3 b = mix(vec3(.95, .16, .20), vec3(1., .72, .70), smoothstep(-.2, .2, sin(z.x * 22. + z.y * 14.))) * (.9 - z.y);
    c = mix(c, vec3(.95, .34, .36), smoothstep(.02, -.02, w) * on * .85); c = mix(c, b, smoothstep(.02, -.02, d) * on); }
  // sparkles
  if (hot > .02) { vec2 g = p * 8., id = floor(g), z = fract(g) - .3 - .4 * vec2(h2(id + 1.), h2(id + 2.)); float h = h2(id + 7.); c += vec3(1., .88, .95) * (.012 / (abs(z.x * z.y) * 34. + dot(z, z) * 2.5 + .012)) * smoothstep(.3, .1, length(z)) * step(h, .6) * smoothstep(-.1, 1., sin(t * 1.3 + h * 60.)) * hot * smoothstep(.3, .5, ax); }
  return c * mix(.40, 1., C);
}`
});
