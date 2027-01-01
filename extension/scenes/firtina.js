// Cloud deck over a heavy sea; damage is lightning
TSkinLive.add({
  id: 'firtina', warp: [0.4,1.4,1],
  glsl: `
// lightning swells and fades instead of flashing: slow start, long glow
float swell(vec4 e, float d) { return e.y * smoothstep(0., .26, e.x) * exp(-e.x / d); }
float bolt(vec2 p, vec4 e, float side, float sd, out float glow) {
  glow = 0.; float k = swell(e, .55); if (k < .004) return 0.;
  float x0 = side * (.46 + .34 * fract(e.z * 7.3 + sd)), y = p.y; glow = swell(e, .8) * exp(-sq((p.x - x0) * 3.1));
  if (abs(p.x - x0) > .32) return 0.;
  float x = x0 + (vn(vec2(y * 7., e.z * 91. + sd)) - .5) * .26 + (vn(vec2(y * 27., e.z * 57. + sd)) - .5) * .06, d = abs(p.x - x), v = smoothstep(.12, .30, y) * (1. - smoothstep(.70, .715, y));
  float y1 = .32 + .2 * fract(e.z * 3.7 + sd), bx = x - side * (y - y1) * .75 + (vn(vec2(y * 31., 9. + sd)) - .5) * .05, b = step(y1, y) * (1. - smoothstep(y1 + .06, y1 + .22, y));
  return k * (v * (smoothstep(.0040, .0008, d) * .75 + .0030 / (d + .006)) + b * (smoothstep(.0030, .0006, abs(p.x - bx)) * .4 + .0012 / (abs(p.x - bx) + .005)));
}
// heaped cloud: round lumps on round lumps
float heap(vec2 p, float w) {
  float a = vn(p), b = 1. - abs(2. * vn(p * 2.1 + a * .7 + w) - 1.), c = 1. - abs(2. * vn(p * 4.9 + b * .35 - w) - 1.);
  return a * .52 + b * .32 + c * .16;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float hz = .70, t = uT, w = uT + uW, g0, g1, g2, heat = uL.z, li = min(uL.x, 1.2), ax = abs(p.x), y = p.y;
  float B = bolt(p, uI0, uI0.w, 0., g0) + bolt(p, uI1, uI1.w, 0., g1); float big = smoothstep(.5, .9, uI0.y); if (big > 0.) { B += bolt(p, uI0, -uI0.w, 3.7, g2) * big * .7; g0 += g2 * big * .7; }
  float G = min(g0 + g1, 1.2);
  vec3 warm = mix(vec3(1., .56, .34), RED, min(li, 1.) * .45), ice = vec3(.72, .80, 1.), blue = mix(uAc, vec3(.45, .62, .86), .55), c;
  if (y < hz) {
    // a ceiling of heaped cloud that runs away to a strip of light on the horizon
    float far = y / hz, z = .34 / (hz + .13 - y), gap = exp(-sq((y - hz + .012) * 19.)), sd = smoothstep(.05, .8, ax);
    vec2 u = vec2(p.x * z * 2.7 + w * .016, z * 3.3 + w * .030); float n = heap(u, t * .010), m = heap(u + vec2(p.x * .05, .22), t * .010);
    float wo = outw1(length(vec2(p.x, (y - hz) * .8)), uO0) + outw1(length(vec2(p.x, (y - hz) * .8)), uO1);
    n = mix(n, .5, .55 * smoothstep(.70, .98, far)); m = mix(m, .5, .55 * smoothstep(.70, .98, far)); float body = smoothstep(.30, .62, n), lit = smoothstep(-.10, .16, n - m), edge = lit * lit * body, thin = 1. - body;
    c = mix(vec3(.014, .019, .038), blue * .30, thin * .55 + .15 * far);
    c += mix(blue, ice, .25) * edge * (.13 + .22 * far) + mix(warm, blue, .55) * edge * far * far * (.10 + heat * .35);
    c = mix(c, blue * .24, smoothstep(.62, 1., far) * .75) + mix(blue, warm, .38 + .3 * heat) * gap * .22 * (.6 + .4 * vn(vec2(p.x * 3. + w * .02, 1.)));
    c += ice * G * (.05 + thin * .22 + .62 * edge) + mix(uAc, ice, .55) * wo * (.05 + .75 * edge + .25 * thin);
    // curtains of rain hanging from the deck far away
    float ra = smoothstep(.40, .80, vn(vec2(p.x * 3.1 + y * .8 + w * .03, 3.))) * smoothstep(.36, .60, y); c = mix(c, blue * .13 + RED * li * .04, ra * .62);
    c += RED * li * (gap * .30 + edge * .10) * smoothstep(.1, .7, ax); c *= .72 + .45 * sd;
  } else {
    // a heavy sea: ridges of water in perspective, lit from the horizon
    float D = y - hz, z = .13 / (D + .022), near = smoothstep(0., .22, D), sd = smoothstep(.05, .8, ax); vec2 u = vec2(p.x * z * 3.6, z * 5.4 + w * .22);
    u.x += .35 * sin(u.y * .9 + t * .1); float a = vn(u + vec2(w * .05, 0.)), b = 1. - abs(2. * vn(u * vec2(1.7, 1.6) + a * 1.1 - vec2(w * .10, 0.)) - 1.), d = 1. - abs(2. * vn(u * vec2(4.4, 3.7) + b * .7 + vec2(w * .21, 0.)) - 1.);
    float h = a * .30 + b * .45 + d * .25 * near, cr = smoothstep(.52, .86, h), fo = smoothstep(.74, .95, h) * smoothstep(.02, .12, D);
    c = mix(vec3(.012, .022, .042), blue * .42, cr * (.45 + .55 * exp(-D * 9.))) + mix(blue, warm, .3 + heat * .3) * exp(-D * 26.) * (.10 + .20 * cr);
    c += mix(blue, ice, .6) * fo * .20 + ice * G * (.04 + .34 * cr) * exp(-D * 2.) + (warm * heat * .16 + RED * li * .20) * cr;
    float R = outw1(1.1 - D * 3.2, uO0) + outw1(1.1 - D * 3.2, uO1); c += mix(uAc, ice, .4) * R * (.05 + .5 * cr); c *= .60 + .55 * sd;
  }
  c += mix(ice, uAc, .2) * min(B, 1.) * .9;
  // rain, three depths, leaning in the wind
  for (int i = 0; i < 3; i++) {
    float f = float(i), s = 78. - f * 24.; vec2 g = vec2(p.x * s + y * s * (.10 + .02 * sin(t * .13)), y * (3.4 - f * .7)); float k = floor(g.x), hh = h2(vec2(k, f)); g.y -= w * (1.5 + .35 * f) * (.8 + .4 * hh) + hh * 9.;
    float h = h2(vec2(k, floor(g.y) + f * 19.)); if (h < .62 - li * .15) continue; vec2 v = fract(g);
    c += ice * smoothstep(.5, .1, abs(v.x - .5) * (1.4 + f * .5)) * smoothstep(.15, .85, v.y) * smoothstep(1., .93, v.y) * (.045 + .020 * f + G * .10 + li * .03);
  }
  return c * mix(.50, 1., C);
}`
});
