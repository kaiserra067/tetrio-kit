// A moon with a nightcap
TSkinLive.add({
  id: 'uykulu-ay', name: 'Sleepy moon', group: 'Cute', color: '#ffe08a', warp: [0.3, 0.6, 0.3],
  desc: 'A crescent moon naps in its nightcap among hanging stars. Attacks swing the stars, damage makes the moon grumpy and red.',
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
float star(vec2 z, float r) { float a = atan(z.x, -z.y), k = 6.28318 / 5.; a = abs(mod(a + k * .5, k) - k * .5); vec2 w = length(z) * vec2(cos(a), sin(a)); return dot(w - vec2(r, 0.), vec2(.588, .809)) * .9; }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), r0 = length(q);
  vec3 mc = mix(vec3(1., .86, .56), vec3(1., .40, .32), er * .8);
  vec3 c = mix(vec3(.028, .036, .120), vec3(.17, .15, .36), smoothstep(0., .95, p.y)) + stars(p, t) * (1. + hot);
  c += vec3(.10, .09, .20) * smoothstep(.45, .85, vn(vec2(p.x * 2.2 + t * .008, p.y * 4.2)) * .72 + .14 + .10 * sin(p.x * 7. + p.y * 5.));
  c += (vec3(.8, .75, 1.) * outw(r0) + RED * inw(r0)) * .13 * C;
  // the moon
  vec2 m = (p - vec2(-.57, .47 + .010 * sin(t * .45))) * rot(.05 * sin(t * .3) + er * .06 * sin(t * 2.)); float r = length(m);
  c += mc * (exp(-r * 5.) * .30 + exp(-r * 1.8) * .07);
  if (r < .46) {
    float d = max(r - .205, .172 - length(m - vec2(.135, -.035)));
    vec3 b = mc * (.66 + .30 * smoothstep(.10, -.25, m.x + m.y * .4)) - .10 * smoothstep(-.03, 0., d);
    vec2 fc = face((m - vec2(-.112, .045)) * rot(.12) * 12.5, er, 1. - er * .0); b = mix(b, vec3(1., .45, .40), fc.y * (.5 + .3 * er)); b = mix(b, vec3(.32, .17, .22), fc.x * .9);
    c = mix(c, b, fl(d));
    // nightcap
    vec2 k = (m - vec2(-.075, -.150)) * rot(.42); float h = -k.y / .20, hc = clamp(h, 0., 1.), cx = .13 * hc * hc + .010 * sin(t * .7) * hc, wd = .098 * (1. - hc) + .012;
    float dc = max(abs(k.x - cx) - wd, max(-h, h - 1.) * .2); vec3 cp = mix(vec3(.45, .50, .92), vec3(.88, .80, .98), smoothstep(-.15, .15, sin(h * 21. + k.x * 12.))) * (.62 + .3 * smoothstep(.09, -.09, k.x - cx));
    c = mix(c, cp, fl(dc)); c = mix(c, vec3(.92, .88, .96) * (.80 - 2.5 * k.y), fl(length(vec2(max(abs(k.x) - .095, 0.), k.y)) - .021)); c = mix(c, vec3(.96, .90, .98) * .88, fl(length(k - vec2(.13 + .010 * sin(t * .7), -.205)) - .027));
  }
  // stars on strings
  for (int i = 0; i < 9; i++) {
    float f = float(i), h = h2(vec2(f, 4.)), x = f < 1.5 ? -.86 + f * .10 : f < 3.5 ? -.65 + f * .105 : .38 + (f - 4.) * .118, L = f < 3.5 ? .10 + .07 * h + .05 * mod(f, 2.) : .20 + .40 * h2(vec2(f, 11.)) + .10 * mod(f, 2.), s = x < 0. ? -1. : 1.; if (abs(p.x - x) > .30 || p.y > L + .20) continue;
    float a = .045 * sin(t * (.55 + .2 * h) + f * 2.) + at * (.13 * sin(t * 2.1 + f * 1.3) + .10 * s); vec2 z = (p - vec2(x, -.02)) * rot(a);
    if (abs(z.x) > .13) continue; float R = .036 + .016 * h2(vec2(f, 6.)), tw = 1. + hot * .45 * sin(t * 2.4 + f * 2.2);
    c = mix(c, vec3(.55, .52, .75), smoothstep(.0022, .0006, abs(z.x)) * step(z.y, L) * .55);
    vec2 v = z - vec2(0., L + R * .8); float d = star(v, R) - .006; if (abs(z.x) > .13) continue; vec3 k = mix(mix(vec3(1., .84, .48), vec3(1., .66, .78), step(.45, h)), vec3(.62, .84, 1.), step(.75, h)); k = mix(k, vec3(1., .42, .36), er * .5);
    c += k * exp(-length(v) * 22.) * .24 * tw; vec3 b = k * (.78 + .16 * hot * sin(t * 2.4 + f * 2.2) - v.y * 3.); vec2 fc = face(v / R * 1.9 - vec2(0., .02), er, 1.); b = mix(b, vec3(1., .4, .45), fc.y * .4); b = mix(b, vec3(.30, .16, .25), fc.x * .8); c = mix(c, b, fl(d));
  }
  // clouds to sleep on
  for (int i = 0; i < 2; i++) { float f = float(i), b = .93 + f * .09 - .17 * smoothstep(.12, 1., ax) - bank(p.x + t * (.004 - f * .009) + f * 2.3, 4.6 - f) * .75;
    c = mix(c, mix(mix(vec3(.30, .28, .56), vec3(.46, .40, .70), f), vec3(.16, .14, .33), smoothstep(b, b + .17, p.y)) + mc * .10 * exp(-r * 3.), fl(b - p.y)); }
  return c * mix(.42, 1., C);
}`
});
