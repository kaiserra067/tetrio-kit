// Live background "Rain on glass": the player's picture behind a wet window; every drop refracts it.
TSkinLive.add({
  id: 'resim-yagmur', name: 'Rain on glass', group: 'Your picture', image: true, color: '#b9d4ff', warp: [.5, .2, 1.1],
  desc: 'Your own background picture behind a rainy window. Attacks wipe the glass from the centre outward, damage brings heavy red rain.',
  glsl: `
// a drop sliding down in every cell, with its trail: slope in xy, cover in z, cleared glass in w
vec4 slide(vec2 p, vec2 n, float v, float sd, float thin) {
  vec2 g = p * n; float col = floor(g.x), hc = h2(vec2(col, sd)); g.y = g.y - uT * v * (.6 + .8 * hc) - uW * .35 * (.6 + .8 * hc) + hc * 17.;
  vec2 id = vec2(col, floor(g.y)); float h = h2(id + sd), k = h2(id + sd + 31.); if (h < thin) return vec4(0.);
  vec2 f = vec2(fract(g.x) - .5, fract(g.y));
  float gone = smoothstep(thin, thin + .1, h), y0 = .80 + .10 * sin(uT * .33 + k * 40.), wob = (k - .5) * .42 + .07 * sin(f.y * 9. + k * 20.) + .03 * sin(f.y * 23. + h * 9.);
  float asp = n.x / n.y; vec2 d = vec2(f.x - wob, (f.y - y0) * asp); float R = (.13 + .13 * k) * gone; d.y *= d.y < 0. ? .62 : 1.; // a tail above
  float r = length(d), m = smoothstep(R, R * .82, r);
  // beads left in the trail
  float up = step(f.y, y0) * smoothstep(.02, .30, f.y), by = f.y * asp * 2.6 + k * 5.; vec2 b = vec2(f.x - wob + (h2(vec2(floor(by), k)) - .5) * .10, (fract(by) - .5) / 2.6); float br = R * .52 * smoothstep(0., .9, f.y) * (.4 + .6 * h2(vec2(floor(by), h)));
  float bm = smoothstep(br, br * .7, length(b)) * up;
  float tr = smoothstep(R * .85, R * .35, abs(f.x - wob)) * up;
  return vec4(m > bm ? d / max(R, .01) : b / max(br, .01), max(m, bm), tr);
}
// small resting drops that grow and dry
vec3 rest(vec2 p, float s, float sd, float thin) {
  vec2 g = p * s, id = floor(g), f = fract(g) - .5; float h = h2(id + sd), k = h2(id + sd + 13.), t = uT * (.05 + .05 * k) + h * 9., n = fract(t); h = h2(id + sd + floor(t) * 3.);
  f -= (vec2(h, k) - .5) * .5; f.y *= .88; float R = (.08 + .17 * k * k) * smoothstep(0., .12, n) * smoothstep(1., .6, n) * smoothstep(thin, thin + .10, h), r = length(f);
  return vec3(f / max(R, .01), smoothstep(R, R * .78, r) * step(.02, R));
}
// where the glass has just been wiped, and the bow of water pushed ahead of it
vec2 wipe(float r, vec4 e) { float R = .16 + 1.15 * (1. - exp(-e.x * 1.9)), a = min(1., e.y * 1.7) * smoothstep(0., .08, e.x); return vec2(smoothstep(R + .01, R - .05, r) * a * exp(-sq(e.x / 2.3)), exp(-sq((r - R - .015) / (.016 + .02 * e.y))) * a * exp(-e.x / .8)); }
vec3 scene(vec2 p, vec2 q, float C) {
  float an = atan(q.y, abs(q.x)), r = length(q * vec2(1., 1.08)) + .010 * sin(an * 19.) + .006 * sin(an * 47.), dmg = min(1., uL.x);
  vec2 w0 = wipe(r, uO0), w1 = wipe(r, uO1); float clean = max(w0.x, w1.x), bow = max(w0.y, w1.y), wet = 1. - clean;
  float hv = dmg * .30 + uX.y * .12 + uL.z * .06;
  vec4 a = slide(p, vec2(6.5, 1.75), .15, 3., .42 - hv), b = slide(p + vec2(.37, .2), vec2(11.5, 2.8), .20, 47., .50 - hv), c0 = vec4(0.);
  if (hv > .10) c0 = slide(p + vec2(.11, .6), vec2(18., 3.6), .50, 81., 1. - hv * 1.5);
  vec3 s1 = rest(p, 17., 5., .45 - hv * .4), s2 = rest(p + .31, 34., 8., .55 - hv * .3);
  float m = 0.; vec2 n = vec2(0.);
  n = mix(n, s2.xy, s2.z); m = max(m, s2.z * .8); n = mix(n, s1.xy, s1.z); m = max(m, s1.z);
  float tr = max(max(a.w, b.w), c0.w) * (1. - m); m *= 1. - .85 * max(a.w, b.w) * step(max(a.z, b.z), .1);
  n = mix(n, c0.xy, c0.z); m = max(m, c0.z); n = mix(n, b.xy, b.z); m = max(m, b.z); n = mix(n, a.xy, a.z); m = max(m, a.z);
  m *= wet * mix(.55, 1., C);
  // each drop shows the picture upside down and wider, like a lens
  float l2 = min(1., dot(n, n)); vec2 lens = -n * (.055 + .075 * l2) * m + q / max(r, .1) * bow * -.045;
  vec2 u = q * .97 + vec2(0., .5);
  vec3 c = pic(u + lens); float lum = dot(c, vec3(.3, .55, .15));
  // breath on the glass between the drops, very light so the picture stays sharp
  float mist = (1. - m) * (1. - tr) * wet * (.55 + .45 * vn(p * 3. + uT * .02)) * smoothstep(.1, 1., p.y + abs(p.x) * .5);
  vec3 fogc = mix(vec3(.30, .36, .44), vec3(.42, .05, .05), min(1., dmg + uX.y * .4));
  c = mix(c * vec3(.80, .84, .90), fogc * (.35 + .7 * lum), mist * .24);
  c *= 1. + clean * .07 - m * .10;
  // rim shadow and a small highlight make the drops round
  float hi = smoothstep(.36, .12, length(n - vec2(-.35, -.42))), rim = smoothstep(.55, 1., l2);
  c *= 1. - m * rim * .55 * smoothstep(-.6, .5, -n.y);
  c += mix(vec3(.85, .93, 1.), uAc, .4) * m * (hi * .42 + rim * smoothstep(.1, .9, n.y) * .22) * (.45 + .8 * lum);
  float side = smoothstep(.30, .92, abs(p.x));
  vec3 bl = vec3(lum * .78 + .10, lum * .13 + .006, lum * .12 + .006);
  c = mix(c, bl, clamp(dmg * (.37 * side + m * .70) + inw(length(q)) * .45 + uX.y * side * .22, 0., .9)) + RED * m * hi * dmg * .3;
  c += mix(vec3(.8, .92, 1.), uAc, .5) * bow * (.12 + .10 * lum) * (.6 + .4 * vn(vec2(an * 30., r * 40.)));
  c *= 1. + uX.x * .14 + uX.w * .22;
  return c * mix(.42, 1., C) * (1. - .28 * smoothstep(.55, 1.08, length(q)));
}`
});
