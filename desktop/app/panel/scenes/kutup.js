// Curtains of light over snowy ridges and a lake
TSkinLive.add({
  id: 'kutup', warp: [0.5,2,1],
  glsl: `
float ln1(float x) { float i = floor(x); return mix(h2(vec2(i, 5.)), h2(vec2(i + 1., 5.)), x - i); }
// a row of peaks: x = room under the slope (below 0: sky), y = distance from the ridge line of the winning peak (lit side > 0), z = depth under its top
vec3 peaks(vec2 p, float sc, float seed, float lift) {
  float x = p.x * sc + seed * 7.3, i0 = floor(x), front = 9.; vec3 o = vec3(-9., 0., 0.);
  for (int k = -1; k <= 1; k++) {
    float id = i0 + float(k), h = h2(vec2(id, seed)), xc = id + .5 + (h2(vec2(id, seed + 3.)) - .5) * .7;
    float top = (.50 + .70 * h) * lift, dx = x - xc, y = top * (1. - abs(dx) / 1.14) - p.y;
    if (y > 0. && (o.x < 0. || top < front)) { o = vec3(y, dx, top - p.y); front = top; } // the lower peak stands in front
  }
  return o;
}
float met(vec2 p, vec4 e, float k) {
  float sd = mod(k, 2.) < 1. ? e.w : -e.w, h = fract(e.z * 5.3 + k * .37), a = e.x * (1.25 + h * .5) - k * .09;
  vec2 d = normalize(vec2(-sd * .45, .8)), o = vec2(sd * (.62 + h * .42), -.12 - h * .1), v = p - o; float l = dot(v, d), w = abs(dot(v, vec2(-d.y, d.x)));
  float tail = smoothstep(a - .42, a, l) * (1. - smoothstep(a, a + .010, l));
  return a < 0. ? 0. : tail * exp(-w * (260. - 110. * e.y)) * step(k, e.y * 4. + .4) * exp(-e.x * 1.1);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float ly = .80, t = uT, heat = uL.z, li = min(uL.x, 1.2), D = p.y - ly, mir = 1.; vec2 s = p;
  if (D > 0.) { float rp = (vn(vec2(p.x * 7., p.y * 90. - t * .7)) - .5); s = vec2(p.x + rp * (.006 + D * .06), ly - D * 1.9 + rp * .02); mir = .50 * exp(-D * 2.); }
  vec3 vio = vec3(.50, .22, 1.), gold = vec3(1., .72, .25);
  vec3 c = mix(vec3(.008, .012, .034), vec3(.016, .048, .072), smoothstep(0., .75, s.y));
  // mountains, higher at the sides, then a line of firs on the shore
  vec3 sky = mix(mix(uAc, gold, heat * .4), RED, min(li, 1.) * .8);
  bool open = true; float base = ly - s.y, x0 = s.x * 34., id0 = floor(x0), ft = (.022 + .075 * h2(vec2(id0, 77.))) * smoothstep(.12, .75, abs(s.x)) + .010, fy = base / ft;
  bool fir = fy < 1. && abs(fract(x0) - .5) < (1. - fy) * .52 * (.62 + .38 * fract(fy * 5.)) + .02; if (fir) open = false;
  if (!fir && base < 1.24 * mix(.20, .44, smoothstep(.05, .85, abs(s.x))) + .02) { float jag = vn(vec2(s.x * 60., s.y * 60.)) - .5, jg2 = vn(vec2(s.x * 19. + 5., s.y * 23.)) - .5;
  for (int i = 0; i < 2; i++) {
    float fi = float(i), lift = mix(.20, .44, smoothstep(.05, .85, abs(s.x))) * (1. - fi * .40);
    vec3 m = peaks(vec2(s.x, base + jag * .012 + jg2 * .014), 3.4 + fi * 1.7, 2. + fi * 5., lift); if (m.x < 0.) continue; open = false;
    float rid = m.y + (ln1(m.z * 16. + s.y) - .5) * (.06 + m.z * 1.9) + jag * .06, lit = smoothstep(-.02, .03, rid), sn = smoothstep(.02, -.02, m.z - lift * .40 + sin(m.y * 34.) * .018 * (1. - lit * .3) + (jg2 * .07 + jag * .06)) * (1. - fi * .35);
    float rock = .7 + .6 * vn(vec2(s.x * 46. + s.y * 30., s.y * 70.));
    vec3 rk = mix(vec3(.012, .022, .036), vec3(.028, .048, .068), lit) * rock * (1. - fi * .45) + sky * lit * .020;
    vec3 sw = mix(vec3(.040, .070, .115), vec3(.17, .23, .29), lit) + sky * mix(.03, .20, lit) * (1. + uL.y * .5 + li * .4);
    c = mix(rk, sw * (1. - fi * .3), sn) + sky * exp(-base * 11.) * .05;
  } }
  if (open) { // the sky, only where no mountain hides it
  // stars
  vec2 g = s * 34., id = floor(g); float h = h2(id);
  if (h > .87) c += vec3(.8, .9, 1.) * (1. - smoothstep(0., .07, length(fract(g) - vec2(h2(id + 3.), h2(id + 5.)) * .7 - .15))) * (.35 + .3 * sin(t * 1.3 + h * 90.));
  float r0 = length(vec2(p.x, .1)), wo = outw(r0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i), u = s.x * (1.25 + fi * .35) + fi * 5.1, wx = vn(vec2(u * 1.3 + (t + uW) * .045, fi * 9. + t * .03));
    float yb = .36 + fi * .085 + (wx - .5) * .26 + (vn(vec2(u * 4.3 - t * .05, fi * 4. + 2.)) - .5) * .085 + li * .05, up = yb - s.y, x2 = u + (wx - .5) * 1.6; if (up < -.050 - fi * .02) continue;
    float tall = 5.4 - fi * .5 - heat * 1.6 - uL.y * 1.1, vis = smoothstep(.12, .75, vn(vec2(u * .9 - t * .02, 20. + fi))) * exp(-max(up, 0.) * tall); if (vis < .012) continue;
    float ray = .28 + .72 * vn(vec2(x2 * 13. - t * .16, fi * 3. + t * .12)) * (.5 + vn(vec2(x2 * 44. + t * .2, fi)));
    float a = smoothstep(-.050 - fi * .02, .030, up) * ray * vis * (1.05 - fi * .20);
    vec3 col = mix(uAc, vio, smoothstep(.03, .34, up)); col = mix(col, gold, heat * .55 * (1. - smoothstep(0., .13, up)));
    col = mix(col, mix(RED, vec3(1., .1, .45), smoothstep(.02, .3, up)), min(li, 1.) * .9);
    c += col * a * (.68 + heat * .35 + li * .35 + wo * 1.8);
  }
  c += mix(uAc, RED, min(li, 1.)) * exp(-sq((s.y - .52) * 4.)) * (.035 + li * .07);
  if (li > .01 && p.y < ly) c += vec3(1., .55, .35) * (met(s, uI0, 0.) + met(s, uI0, 1.) + met(s, uI0, 2.) + met(s, uI0, 3.) + met(s, uI1, 0.) + met(s, uI1, 1.));
  }
  if (fir) c = vec3(.004, .010, .014) + sky * .012;
  if (D > 0.) c = c * mir + sky * (.010 + .10 * outw(.25 + D * 3.) * (.5 + vn(vec2(p.x * 5., p.y * 80.))));
  return c * mix(.55, 1., C);
}`
});
