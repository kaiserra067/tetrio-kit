// Cloud deck over the sea; damage is lightning
TSkinLive.add({
  id: 'firtina', warp: [0.4,1.4,1],
  glsl: `
float bolt(vec2 p, vec4 e, float side, float sd, out float glow) {
  float x0 = side * (.42 + .40 * fract(e.z * 7.3 + sd)), y = p.y;
  float x = x0 + (vn(vec2(y * 7., e.z * 91. + sd)) - .5) * .26 + (vn(vec2(y * 27., e.z * 57. + sd)) - .5) * .06 + (vn(vec2(y * 90., sd)) - .5) * .014;
  float d = abs(p.x - x), v = smoothstep(.10, .22, y) * (1. - smoothstep(.70, .715, y)), k = env(e, .34);
  // side branch
  float y1 = .30 + .2 * fract(e.z * 3.7 + sd), bx = x - side * (y - y1) * .75 + (vn(vec2(y * 31., 9. + sd)) - .5) * .05;
  float b = step(y1, y) * (1. - smoothstep(y1 + .06, y1 + .22, y)) * .0022 / (abs(p.x - bx) + .0012);
  glow = env(e, .6) * exp(-sq((p.x - x0) * 2.7)) ;
  return k * (v * .0026 * (.5 + e.y) / (d + .0014) + b * .7);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float hz = .715, t = uT, g0, g1, g2, heat = uL.z;
  float B = bolt(p, uI0, uI0.w, 0., g0) + bolt(p, uI1, uI1.w, 0., g1);
  float big = smoothstep(.5, .9, uI0.y); if (big > 0.) { B += bolt(p, uI0, -uI0.w, 3.7, g2) * big; g0 += g2 * big; }
  float G = g0 + g1;
  vec3 warm = vec3(1., .46, .20), ice = vec3(.72, .80, 1.), c;
  float y = p.y;
  if (y < hz) {
    // clouds on a ceiling plane that runs away to the horizon
    float z = .36 / (hz + .20 - y); vec2 w = vec2(p.x * z * 3.6, z * 3.6 + (t + uW) * .035);
    float R = length(vec2(p.x * z * 1.5, z * 1.2)), wo = outw1(R * .55, uO0) + outw1(R * .55, uO1);
    vec2 wq = w + (vec2(vn(w * 1.3 + t * .02), vn(w * 1.3 + 7.3)) - .5) * 1.1;
    float d = fb(wq * 1.25), e = fb2(wq * 1.25 + vec2(-.10, -.22)) ;
    float lit = clamp((d - e) * 1.9 + .42, 0., 1.), body = smoothstep(.25, .70, d), far = smoothstep(.1, hz, y);
    c = mix(vec3(.016, .021, .042), mix(vec3(.17, .21, .32), uAc * .52, .40), body * lit);
    c += mix(uAc, ice, .4) * pow(lit, 3.) * body * .20;
    c = mix(c, mix(vec3(.07, .09, .15), uAc * .30, .5), pow(far, 9.) * .85);
    c += warm * (pow(far, 14.) * .16 + pow(far, 6.) * heat * .42 + pow(far, 2.) * lit * body * heat * .26);
    c += ice * G * (lit * body * .85 + .06) * mix(.5, 1., 1. - far);
    c += mix(uAc, ice, .55) * wo * (.08 + body * lit * 1.1);
    c += RED * uL.x * pow(far, 4.) * .32 * smoothstep(.1, .7, abs(p.x));
  } else {
    float D = y - hz, z = .08 / (D + .012), s = fb2(vec2(p.x * z * 6., z * 9. - t * .5)), sp = smoothstep(.52, .85, s);
    c = mix(vec3(.030, .042, .072), vec3(.006, .009, .018), smoothstep(0., .22, D)) + uAc * sp * .09 * exp(-D * 5.);
    c += (warm * heat * .45 + RED * uL.x * .30) * exp(-D * 9.) * (.25 + sp) + ice * G * (.05 + sp * .6) * exp(-D * 4.);
    float R = outw1(1.1 - D * 3.2, uO0) + outw1(1.1 - D * 3.2, uO1); c += uAc * R * (.06 + sp * .5);
  }
  c += ice * min(B, 1.4) + uAc * min(B, 1.) * .3;
  // rain
  for (int i = 0; i < 2; i++) {
    float fi = float(i); vec2 g = vec2(p.x * (46. + fi * 30.) + y * (7. + fi * 4.), y * (2.4 + fi) + (t + uW) * (3.1 - fi * .6));
    vec2 id = floor(g), f = fract(g); float h = h2(id + fi * 19.);
    c += ice * step(.72 - uL.x * .2, h) * exp(-sq((f.x - .5) * 7.)) * smoothstep(0., .5, f.y) * smoothstep(1., .8, f.y) * (.045 + G * .16 + uL.x * .04);
  }
  return c * mix(.55, 1., C);
}`
});
