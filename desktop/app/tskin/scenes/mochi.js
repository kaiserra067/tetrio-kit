// Round bunnies on the hills
TSkinLive.add({
  id: 'mochi', name: 'Mochi bunnies', group: 'Cute', color: '#ffc9dc', warp: [0.3, 0.7, 0.2],
  desc: 'Round mochi bunnies hop on the night hills. Attacks make them hop high, damage squashes them, an all clear throws petals.',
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
float hill(float x) { return .885 - .15 * smoothstep(.2, .85, abs(x)) - .016 * sin(x * 9. + 1.); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), r0 = length(q);
  vec3 c = mix(vec3(.028, .050, .120), vec3(.18, .20, .36), smoothstep(0., .85, p.y)) + stars(p, t) * smoothstep(.8, .3, p.y);
  float r = length(p - vec2(.60, .25)), mr = r < .12 ? vn(p * 17.) : 0.; vec3 mc = mix(vec3(1., .93, .86), vec3(1., .55, .50), er * .7);
  c += mc * exp(-r * 4.) * .26; c = mix(c, mc * (.86 - .14 * smoothstep(.35, .65, mr)), fl(r - .115));
  if (p.y < .65) c = mix(c, vec3(.36, .33, .52), smoothstep(.50, .80, fb2(vec2(p.x * 2. + t * .01, p.y * 7. + 3.))) * .5 * smoothstep(.65, .3, p.y));
  c += (vec3(1., .78, .88) * outw(r0) + RED * inw(r0)) * .15 * C;
  float h1 = .76 - .16 * smoothstep(.15, .9, ax) - .035 * sin(p.x * 6. + 2.), h2y = hill(p.x);
  c = mix(c, mix(vec3(.17, .27, .36), vec3(.10, .16, .26), smoothstep(h1, h1 + .2, p.y)), fl(h1 - p.y));
  // small round trees
  { float k = floor(p.x * 7.) + .5, x = k / 7., y = .76 - .16 * smoothstep(.15, .9, abs(x)) - .035 * sin(x * 6. + 2.), hh = h2(vec2(k, 2.)); if (hh > .35 && abs(x) > .3) { float R = .026 + .018 * hh; vec2 v = p - vec2(x, y - R - .014); c = mix(c, vec3(.12, .10, .18), fl(max(abs(v.x) - .004, abs(v.y - R) - .02))); c = mix(c, mix(vec3(.62, .36, .52), vec3(.42, .26, .46), smoothstep(-R, R, v.y + v.x)), fl(length(v) - R)); } }
  if (p.y > h2y - .004) {
    vec3 g = mix(vec3(.25, .40, .42), vec3(.08, .13, .21), smoothstep(h2y, h2y + .24, p.y)) + vec3(.25, .30, .30) * smoothstep(.010, 0., p.y - h2y);
    vec2 u = vec2(p.x, p.y) * 19., id = floor(u), v = fract(u) - .5; float hh = h2(id); if (hh > .72) { float a = atan(v.y, v.x), d = length(v) - .16 - .07 * cos(a * 5. + hh * 9.); g = mix(g, mix(vec3(.95, .62, .76), vec3(.80, .78, 1.), step(.86, hh)) * .75, smoothstep(.06, -.02, d)); g = mix(g, vec3(1., .85, .5) * .85, smoothstep(.09, .05, length(v))); }
    c = mix(c, g, smoothstep(-.002, .002, p.y - h2y));
  }
  // bunnies
  for (int i = 0; i < 6; i++) {
    float f = float(i), s = mod(f, 2.) < .5 ? -1. : 1., k = floor(f * .5), hh = h2(vec2(f, 3.)), sz = k < .5 ? .060 : k < 1.5 ? .080 : .052;
    float x = s * (k < .5 ? .455 : k < 1.5 ? .635 : .80), gy = hill(x) + (k < .5 ? .055 : k < 1.5 ? .030 : .075); if (abs(p.x - x) > sz * 1.75 || p.y > gy + sz * .4 || p.y < gy - .19 - sz * 4.) continue;
    float ph = fract(T * (.36 + .10 * hh) + hh * 7.), u = clamp((ph - .30) / .52, 0., 1.), hop = 4. * u * (1. - u) * (.035 + .15 * at) * (1. - .75 * er);
    float sq1 = (exp(-sq((ph - .24) / .07)) + exp(-sq((ph - .88) / .06))) * .13 + er * .24 - hop * .7;
    c *= 1. - .4 * smoothstep(1.2, .4, length((p - vec2(x, gy)) / (sz * vec2(1.15, .28)))) * (1. - hop * 4.);
    vec2 z = (p - vec2(x, gy - hop)) / sz; if (abs(z.x) > 1.7 || z.y > .3 || z.y < -4.) continue;
    z.y /= 1. - sq1; z.x /= 1. + sq1 * .75; vec2 b = z + vec2(0., .78);
    float d = pow(pow(abs(b.x) * .95, 2.4) + pow(abs(b.y) * 1.18, 2.4) + .0001, .4167) - .95;
    float lag = .10 * sin(t * .8 + f) + er * .35 - hop * 1.5; vec2 e = vec2(abs(b.x) - .36, b.y + .85); e = e * rot(-.20 - lag); float el = length(vec2(e.x, e.y - clamp(e.y, -.85, 0.))) - .21; float dd = min(d, el);
    dd = min(dd, length((vec2(abs(z.x) - .42, z.y + .02)) * vec2(.8, 1.3)) - .20);
    vec3 col = mix(vec3(.98, .90, .93), k < .5 ? vec3(.98, .74, .82) : k < 1.5 ? vec3(.96, .93, .96) : vec3(.80, .90, .78), .85) * mix(.95, .62, smoothstep(-1.1, .9, b.y)); col = mix(col, vec3(1., .55, .56) * .85, er * .32);
    col = mix(col, vec3(1., .58, .68) * .85, smoothstep(.02, -.03, length(vec2(e.x, e.y - clamp(e.y, -.80, -.15))) - .09) * step(.0, d + .03));
    vec2 fc = face((b - vec2(0., -.05)) * 1.12, er, max(er, smoothstep(.97, .99, sin(t * .6 + f * 2.)))); col = mix(col, vec3(1., .45, .55), fc.y * (.5 + .4 * er)); col = mix(col, vec3(.24, .13, .20), fc.x * .95);
    c = mix(c, col * .92, fl(dd * sz));
  }
  // petals
  { float k = floor(p.x * 8.), hk = h2(vec2(k, 6.)); vec2 g = vec2(p.x * 8., p.y * 8. - T * (.35 + .25 * hk) + hk * 11.), id = floor(g); float h = h2(id + 2.), on = smoothstep(h, h + .1, .16 + uX.w * .8 + hot * .2) * smoothstep(.3, .46, ax);
    vec2 z = (fract(g) - .5 - .16 * vec2(sin(t * .9 + h * 40.), 0.)) * rot(t * .5 + h * 30.); c = mix(c, vec3(1., .66, .78) * .92, smoothstep(.02, -.02, length(z * vec2(1., 1.9)) - .15) * on); }
  return c * mix(.42, 1., C);
}`
});
