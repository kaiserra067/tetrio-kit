// A landscape of equaliser bars on the floor and the ceiling; each reaction moves its own bars
TSkinLive.add({
  id: 'dalga', name: 'Equaliser', group: 'Arcade', color: '#ff4fa3', warp: [1.4, 0.8, 0.8],
  desc: 'Rows of light bars move like music. Damage slams the outer bars up in red, attacks send a wave to the horizon and dropped pieces tap the front row.',
  glsl: `
float roww(float z, vec4 e) { return env(e, .72) * smoothstep(0., .35, e.x) * exp(-sq((z - .9 - e.x * 3.2) / (.30 + .35 * e.y))); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW, li = min(uL.x, 1.2), heat = uL.z, F = .50, up = q.y > 0. ? 0. : 1., y = abs(q.y + .012 * sin(t * .1));
  vec3 cool = vec3(.10, .72, 1.), hi = mix(uAc, vec3(1., .85, .6), heat * .4);
  vec3 c = vec3(.007, .008, .020) + (mix(uAc, RED, min(li, 1.) * .8) * .16 + cool * .05) * exp(-y * 9.) * (.8 + heat * .6 + uX.w) * smoothstep(1.1, .3, abs(q.x));
  float mn = up > .5 ? .62 : 1.; 
  for (int i = 0; i < 13; i++) {
    float fi = float(i), z = .96 + .30 * fi, zb = z + .21;
    if (y > F / z + .001) break;
    float X = q.x * z / F, u = X / .165, col = floor(u), f = fract(u), ac = abs(col + .5) * .165;
    float h1 = h2(vec2(col + 60., fi + up * 20.)), side = smoothstep(.45, 1.55, ac);
    float n = vn(vec2(col * .42 + up * 30., fi * .55 - w * .55)), bt = .5 + .5 * sin(w * (1.3 + 1.7 * h1) + h1 * 40.);
    float hh = (.05 + side * (.16 + 1.0 * n * n + .16 * bt)) * (.72 + heat * .45);
    float bass = smoothstep(1.05, 1.45, ac) * li, ride = (roww(z, uO0) + roww(z, uO1)) * smoothstep(.25, .7, ac) * mix(.16, 1., smoothstep(1., 2.1, z)), mid = uX.x * exp(-sq((ac - .75) * 5.)), tap = uX.z * exp(-fi * 1.1) * (.5 + .5 * side);
    hh += bass * (.30 + .30 * h1) * (.8 + .2 * bt) + ride * (.25 + .14 * h1) + mid * .30 + tap * .18 + uX.w * side * (.15 + .15 * sin(fi * .8 - t * 3. + ac * 4.));
    hh = min(hh * mn, .93);
    float yf = F / z, yt = F * (1. - hh) / z, ye = F * (1. - hh) / zb; if (y < ye) continue;
    vec3 cc = mix(cool, hi, smoothstep(.10, .75, hh)); cc = mix(cc, mix(cool, vec3(.75, 1., 1.), .45), min(ride * 1.5, .90)); cc = mix(cc, RED * 1.1, min(bass * 1.3 + uX.y * .7 * smoothstep(.9, 1.4, ac), .92)); cc = mix(cc, vec3(.6, 1., .9), min(mid + tap, .7)); cc *= 1. + uX.w * .3;
    float fog = exp(-(z - .9) * .42), e = min(f, 1. - f); vec3 s;
    if (y > yt) {
      if (e < .06) continue; // the gap between two bars
      float v = (y - yt) * z / F, seg = fract(v * 17.), sm = smoothstep(.0, .16, seg) * smoothstep(1., .84, seg), ew = smoothstep(.06, .13, e); sm = mix(sm, .7, smoothstep(2., 4., z));
      s = cc * sm * ew * (.10 + 1.15 * exp(-v * 4.5)) * (.55 + ride * 1.5 + bass * .7 + heat * .35 + tap + mid) + cc * .05;
      s += mix(cc, vec3(1.), .55) * smoothstep(.022, .0, v) * .75 * ew;
    } else {
      float zt = F * (1. - hh) / max(y, .001), u2 = q.x * zt / F / .165, f2 = u2 - col;
      if (f2 < .06 || f2 > .94) { if (f2 < -.02 || f2 > 1.02) continue; s = cc * .03; }
      else s = cc * (.20 + .25 * smoothstep(z, zb, zt)) * (.8 + ride * 1.2 + bass * .6) + mix(cc, vec3(1.), .5) * smoothstep(.10, .06, min(f2, 1. - f2)) * .16;
    }
    c = mix(c, s, fog); c += cc * .02 * fog; break;
  }
  // a dust of light between floor and ceiling
  vec2 g = q * 23. + vec2(sign(q.x) * -w * .12, sin(t * .1)), id = floor(g); float hs = h2(id);
  if (hs > .90) c += mix(cool, uAc, h2(id + 2.)) * smoothstep(.09, .0, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 6.)))) * (.35 + .3 * sin(t * 1.3 + hs * 90.)) * C;
  c += hi * outw(length(q)) * .05 + RED * inw(length(q)) * .15;
  return c * mix(.30, 1., C);
}`
});
