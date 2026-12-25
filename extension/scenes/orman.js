// Fog between tall trunks
TSkinLive.add({
  id: 'orman', name: 'Foggy forest', group: 'Nature', color: '#a8e6c8', warp: [.4, 1.4, 1],
  desc: 'Light shafts in a foggy forest. Damage wakes red eyes between the trunks, attacks push the fog away, line clears let more light in.',
  glsl: `
float eyes(vec2 p, vec4 e, float k) {
  float s = mod(k, 2.) < 1. ? e.w : -e.w; if (p.x * s < .2) return 0.; float h = fract(e.z * 7.7 + k * .618), g = fract(h * 9.3 + .2), a = e.x - k * .06, S = .013 + .013 * g;
  vec2 v = p - vec2(s * (.34 + .50 * h), .40 + .34 * g); if (dot(v, v) > .04) return 0.;
  float op = smoothstep(0., .16, a) * smoothstep(2.6, 1.3, e.x) * smoothstep(k * .11, k * .11 + .12, e.y); if (op <= 0.) return 0.;
  v /= S; v.x = abs(v.x) - 1.35; v = rot(-.38) * v; float d = length(v * vec2(1., 2.3 / max(op, .1)));
  return op * (smoothstep(1., .72, d) * (1. - .75 * smoothstep(.34, .16, abs(v.x))) * 1.3 + .42 * exp(-d * .85));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, ax = abs(p.x), sd = p.x < 0. ? -1. : 1., r = length(q), wv = outw(r), more = min(1.4, uX.x * .9 + heat * .45 + uX.w);
  vec3 lig = mix(mix(uAc, vec3(1., .93, .68), .30 + heat * .35), RED, er * .75), fog = mix(uAc * vec3(.20, .26, .27), vec3(.30, .045, .035), er * .80);
  float clr = min(1., wv * 1.1 + uL.y * .5); vec2 b = p - q / max(r, .05) * wv * .12;
  vec3 c = mix(fog * 1.35, fog * .45, smoothstep(.05, 1., p.y + ax * .10)) + lig * .20 * exp(-sq((p.x + .52) * 2.0) - sq((p.y - .16) * 2.2)) + lig * .12 * exp(-sq((p.x - .62) * 2.4) - sq((p.y - .24) * 2.4));
  // light through the crowns
  float sx = p.x + p.y * .36, sh = vn(vec2(sx * 5.5 + t * .013, t * .05)) * .65 + .5 * vn(vec2(sx * 15. - t * .02, 7. + t * .04)); sh = smoothstep(.50, 1., sh);
  float shaft = 0.; if (sh > 0.) shaft = sh * smoothstep(1.05, .15, p.y) * (.55 + .45 * vn(vec2(p.x * 4. - t * .05, p.y * 5.)));
  for (int i = 1; i < 5; i++) {
    float f = float(i), sc = 14.6 - f * 2.85, x = p.x * sc + f * 5.3 + (vn(vec2(p.y * 3., f * 7.)) - .5) * .12, id = floor(x), h = h2(vec2(id, f + 3.)), k = h2(vec2(id, f + 21.));
    float near = f / 4., gy = .70 + f * .070 + .022 * sin(p.x * (4. + f) + f * 3.) - .05 * smoothstep(.3, .9, ax), y = gy - p.y;
    // the ground of the next row covers this one here
    if (i < 4 && .77 + f * .070 + .022 * sin(p.x * (5. + f) + f * 3. + 3.) - .05 * smoothstep(.3, .9, ax) - p.y < -.03) continue;
    float dx = x - id - .5 - (h - .5) * .46 - (k - .5) * .16 * (p.y - .5), wd = (.075 + .075 * k) * (1. + .35 * smoothstep(.1, 1., p.y)) + .10 * exp(-max(y, 0.) * 26.) ; if (i > 1 && abs(dx) < .36) wd += (vn(vec2(x * 3., p.y * 24.)) - .5) * .022;
    float m = smoothstep(wd, wd - .010 * (1. + f * .3), abs(dx));
    if (i == 4 && ax < .42) m = 0.;
    // dead branches, slanting up
    if (p.y < .62 && abs(dx) < .49) { float by = p.y * (5.5 - f * .5) + abs(dx) * 1.5 * (.6 + .5 * k) + h * 9. + step(0., dx) * .43, bi = floor(by), bl = h2(vec2(bi + id * 7., f + step(0., dx))) ;
    float len = (bl - .35) * .75, bw = .055 * (1. - abs(dx) / max(len, .01)); if (len > .02) m = max(m, smoothstep(bw, bw * .4, abs(fract(by) - .5)) * step(abs(dx), len) * step(p.y, .62) * (i == 4 && ax < .42 ? 0. : 1.)); }
    // crowns and undergrowth
    float cw = (.045 + .13 * smoothstep(.1, .9, ax)) * (.7 + near * .5);
    if (p.y < min(.34, cw + .15)) { float cn = vn(p * vec2(9., 11.) * (1.5 - near * .5) + f * 5.) * .6 + .4 * vn(p * vec2(27., 31.) * (1.4 - near * .5) + vec2(sin(t * .4 + p.y * 9.) * .15, f)); m = max(m, smoothstep(.0, .035, cw + (cn - .5) * .30 - p.y)); }
    if (y < -.03) m = 1.;
    else if (y < min(.17, .078 + near * .10)) { float fx = p.x * (9. - f) + f * 4., fern = .020 + (.030 + .07 * near) * vn(vec2(fx, f)) + .030 * (.5 + near) * vn(vec2(fx * 9. + y * 9., f)) + .012 * vn(vec2(fx * 31., f));
    m = max(m, smoothstep(-fern - .004, -fern + .004, -y)); }
    if (m > .003) { float edge = smoothstep(-wd, wd, -dx * sign(p.x + .3)), bark = vn(vec2(x * 13., p.y * 9. + id * 5.));
    vec3 tr = mix(fog * .62, vec3(.004, .009, .010), sqrt(near)) * (.7 + .5 * bark) + lig * (.030 + .10 * pow(edge, 4.) * bark) * (1. - near * .6) * (1. + more * .8 + wv * 2.5);
    c = mix(c, tr, m); }
    if (i == 1) c += lig * shaft * (.42 + more * .75 + wv * 1.5 + min(uL.y, 1.) * .30);
    if (i == 3) {
      if (li > .01) { float e = 0.; for (int j = 0; j < 8; j++) { e += eyes(p, uI0, float(j)); e += eyes(p, uI1, float(j)); } c += mix(RED, vec3(1., .72, .30), clamp(e - .35, 0., 1.)) * e; }
      c += lig * shaft * (.14 + more * .3);
    }
    // fog in front of each row
    if (i < 4) {
      vec2 w = vec2(b.x * (2. + f * .6) + t * (.022 + f * .010) + f * 9., b.y * (4.5 + f) - t * .008); float n = i < 2 ? vn(w) : fb2(w), den = (.60 - f * .095) * smoothstep(.12, .95, n * .85 + p.y * .55 - .10) * (1. - clr * .95);
      c = mix(c, fog * (1.15 + .9 * n) + lig * shaft * .16 + RED * er * n * .16, den);
      c += lig * wv * n * n * .26;
    }
  }
  // drifting motes in the light
  for (int i = 0; i < 2; i++) {
    float f = float(i), s = 11. + f * 7.; vec2 g = p * s + vec2(t * .07 + sin(t * .19 + p.y * 5.) * .3, t * (.05 + f * .03)) + f * 9., id = floor(g); float h = h2(id + f * 3.); if (h < .70 - more * .3) continue;
    float d = length(fract(g) - .3 - .4 * vec2(h2(id + 2.), h2(id + 6.))); c += lig * exp(-d * d * 420.) * step(.70 - more * .3, h) * (.10 + shaft * .8 + more * .35 + wv) * (.6 + .4 * sin(t * .8 + h * 70.));
  }
  return c * mix(.26, 1., C);
}`
});
