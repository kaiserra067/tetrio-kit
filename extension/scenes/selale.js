// A dark gorge with a waterfall on each side
TSkinLive.add({
  id: 'selale', name: 'Waterfalls', group: 'Nature', color: '#7fd4ff', warp: [.4, .8, 1.6],
  desc: 'Waterfalls in a dark gorge. Damage makes them surge in red light, attacks part the mist, an all clear brings a rainbow.',
  glsl: `
// falling water: u across (-1..1), y below the lip; returns light, y = mask
vec2 water(float u, float y, float T, float sd, float su) {
  if (y <= 0. || abs(u) > 1.28) return vec2(0.); // no water here
  float Y = sqrt(max(y, 0.) + .02) * 5., e = (vn(vec2(sd * 3., Y * 2.6 - T * 1.3)) - .5) * .34 + (vn(vec2(sd * 7. + u, Y * 7. - T * 2.6)) - .5) * .20;
  float a = vn(vec2(u * 6. + sd * 9., Y * 1.3 - T * 1.25)), b = vn(vec2(u * 17. + sd * 5., Y * 2.2 - T * 2.1)), d = vn(vec2(u * 43., Y * 3.5 - T * 3.3));
  float m = smoothstep(1., .72, abs(u) + e * (1. - su * .5)) * smoothstep(0., .012, y), th = a * .45 + b * .40 + d * .28;
  m *= mix(smoothstep(.22, .52, th + su * .2), 1., smoothstep(.75, .2, abs(u)) * .55);
  return vec2(.12 + 1.5 * th * th + .55 * smoothstep(.62, .95, b + d * .25), m);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, li = min(uL.x, 1.2), er = min(li, 1.), heat = uL.z, sd = p.x < 0. ? -1. : 1., ax = abs(p.x), all = uX.w;
  float L = sd < 0. ? 1. : 0., r = length(q), wv = outw(r), pr = inw(r), clr = min(1., wv * 1.1 + uL.y * .55);
  vec3 wa = mix(uAc, vec3(.85, .96, 1.), .5), lig = mix(wa, vec3(1., .13, .08), er * .88), air = mix(uAc * vec3(.32, .46, .52), vec3(.42, .09, .08), er * .7);
  // the far end of the gorge, moonlit from above
  float n0 = vn(vec2(p.x * 3.6 + t * .02, p.y * 5. - t * .012));
  vec3 c = mix(air * .62, vec3(.006, .016, .028), smoothstep(-.05, .75, p.y + (n0 - .5) * .12));
  c += lig * .16 * exp(-sq(p.x * 2.4 + .3) - p.y * 4.);
  // the wall the big fall comes down hides everything behind it
  float led = vn(vec2(p.y * 5.5, sd * 9.)), e2 = .415 + .075 * led + .022 * vn(vec2(p.y * 24., sd * 2.)) - .03 * p.y, lip = L > .5 ? .150 : .255; bool wall = false;
  if (ax > e2) wall = p.y > lip - .035 + (ax - .58) * -.22 * sd * L + .05 * vn(vec2(p.x * 11., 2.)) * smoothstep(.08, .16, abs(ax - .62));
  float e1 = .21 + .10 * vn(vec2(p.y * 3.1, sd * 4.)) + .035 * vn(vec2(p.y * 15., sd)) - p.y * .06;
  if (ax > e1 && !wall) { float k = fb2(vec2(p.x * 9., p.y * 5.)); c = mix(c, vec3(.010, .026, .036) * (.5 + k) + air * .10 * k, .9); }
  // a thin fall far back
  float hx = L > .5 ? .375 : .345, ly = L > .5 ? .30 : .20; vec2 w = vec2(0.); if (!wall && abs(ax - hx) < .03) w = water((ax - hx) / .020, (p.y - ly) * 1.6, T * .7, sd + 5., er);
  c = mix(c, lig * w.x * .34, w.y * .65 * step(p.y, .9));
  if (wall) {
    float st = vn(vec2(p.x * 15. + .8 * sin(p.y * 13. + p.x * 9.), p.y * 6.)), cr = vn(vec2(p.x * 38. + p.y * 5., p.y * 26.)), hz = vn(vec2(p.x * 6., p.y * 42.));
    float wet = exp(-max(abs(ax - .62) - .085, 0.) * 11.);
    c = vec3(.014, .026, .034) * (.35 + st * 1.1 + cr * .5) + lig * wet * (.035 + .15 * st * st * cr + .07 * smoothstep(.66, .9, hz) * cr);
    c += lig * .10 * exp(-(ax - e2) * 60.) * st;
    vec3 moss = mix(vec3(.030, .085, .055), vec3(.08, .02, .02), er * .6); c += moss * smoothstep(.40, .8, st * .6 + cr * .4) * (.3 + wet) * .5;
  }
  // the big fall, wider in a surge
  float su = min(li, 1.) * .7 + pr * .5, y = p.y - lip - .040 * sq((ax - .62) / .08) + .012 * vn(vec2(p.x * 60., 3.)), bend = (vn(vec2(p.y * 2.5, sd * 6.)) - .5) * .035, hw = .076 + .035 * y + su * .040;
  if (p.y < .88 && abs(ax - .62) < .24) w = water((ax - .62 - bend) / hw, y, T, sd, su); else w = vec2(0.);
  if (w.y > 0.) c = mix(c, lig * w.x * (.70 + su * .20 + heat * .22 + uX.x * .3) * (.70 + .45 * smoothstep(.0, .6, y)), w.y * .94);
  c += lig * exp(-sq((ax - .62) / (hw * 2.6))) * smoothstep(0., .5, y) * (.045 + su * .10);
  // pool
  float D = p.y - .845;
  if (D > 0.) {
    float z = 1. / (D + .05), fo = exp(-abs(ax - .62) * 6.) * exp(-D * 12.), rp = vn(vec2(p.x * z * 1.1, z * 1.6 + T * .55)), r2 = vn(vec2(p.x * z * 2.6 + 4., z * 3.4 + T * .8));
    c = mix(vec3(.004, .016, .026), air * .24, exp(-D * 9.)) + lig * (fo * (.25 + .8 * r2) * (1. + su) + .30 * smoothstep(.58, .9, rp * .6 + r2 * .5) * (.25 + exp(-abs(ax - .62) * 4.)));
    c += lig * wv * rp * rp * .35;
  }
  // spray and mist, pushed aside by an attack
  vec2 b = p - q / max(r, .05) * wv * .10; float n = fb2(vec2(b.x * 2.6 - t * .035, b.y * 3.6 + t * .05)) * .94, n2 = p.y < .16 ? .5 : vn(vec2(b.x * 7. + n * 2., b.y * 9. + T * .22));
  float mist = smoothstep(.36, .92, p.y + (n - .45) * .50) * (.55 + .6 * n2) * smoothstep(1.10, .86, p.y);
  float sp = exp(-sq((ax - .62) * (4.4 - su))) * smoothstep(.40 - su * .2, .86, p.y + (n2 - .5) * .22) * (.35 + .75 * n2);
  c = mix(c, air * (1.15 + n * .7) + lig * .10, clamp(mist * .85 * (1. - clr * .92), 0., 1.));
  c += lig * sp * (.62 + su * .15) * (1. - clr * .55) + lig * wv * n * .10;
  // rainbow in the spray
  float bow = all + heat * .16; if (bow > .01) {
    float h = (length(vec2(p.x, (p.y - 1.) * 1.06)) - .60) / .115; vec3 sq3 = vec3(h - .80, h - .50, h - .20) * 3.1;
    c += exp(-sq3 * sq3) * smoothstep(-.1, .1, h) * smoothstep(1.1, .9, h) * bow * (.42 + .4 * n) * smoothstep(.98, .7, p.y) * mix(.35, 1., C);
  }
  // near cliffs with hanging plants
  if (ax > .42) {
  float e3 = 2.; if (ax > .52) e3 = .835 - .06 * p.y + .06 * vn(vec2(p.y * 6., sd * 3.)) - .05 * smoothstep(.55, .85, vn(vec2(p.y * 17., sd * 8.))) - .13 * smoothstep(.80, 1., p.y) - .09 * smoothstep(.13, .0, p.y);
  float vine = smoothstep(.30, .02, p.y / (.05 + .30 * h2(vec2(floor(p.x * 85.), 4.)) * smoothstep(.45, .8, ax))) * step(.40, h2(vec2(floor(p.x * 85.), 8.)));
  c = mix(c, vec3(.003, .008, .011), max(smoothstep(0., .008, ax - e3), vine * smoothstep(.42, .55, ax) * .9));
  c += lig * .13 * exp(-abs(ax - e3) * 150.) * .5;
  }
  return c * mix(.40, 1., C);
}`
});
