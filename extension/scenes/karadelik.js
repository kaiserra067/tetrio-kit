// Accretion disk bent around a dark centre, which is where the board stands
TSkinLive.add({
  id: 'karadelik', warp: [0.8,2.6,1.6],
  glsl: `
// noise that repeats every n cells in x, for use around a circle
float pn(vec2 p, float n) { vec2 i = floor(p), f = fract(p), w = f * f * (3. - 2. * f); float a = mod(i.x, n), b = mod(i.x + 1., n); return mix(mix(h2(vec2(a, i.y)), h2(vec2(b, i.y)), w.x), mix(h2(vec2(a, i.y + 1.)), h2(vec2(b, i.y + 1.)), w.x), w.y); }
float gas(float a, float r, float w) { float s = a / 6.2831853 + .5, l = log(r + .05); return pn(vec2(s * 9. + l * 3.4 - w * .10, r * 9.), 9.) * .45 + pn(vec2(s * 26. + l * 9. - w * .29, r * 30.), 26.) * .33 + pn(vec2(s * 14. + l * 5. - w * .156, r * 74.), 14.) * .30; }
vec3 scene(vec2 p, vec2 q, float C) {
  float heat = uL.z, li = min(uL.x, 1.2), w = uT + uW, r = length(q), wi = inw(r), wo = outw(r);
  q *= 1. + wi * .10 - wo * .07; q = rot(.30) * q; r = length(q);
  float RS = .285, ang = atan(q.y, q.x);
  vec3 hot = mix(vec3(1., .90, .74), vec3(.72, .86, 1.), heat * .8), mid = mix(uAc, RED, min(li, 1.) * .75), deep = mix(uAc * vec3(.55, .16, .12), RED * .5, min(li, 1.));
  // stars, pushed away from the hole
  vec2 b = q * (1. - .085 / max(r * r, .085)) * 17. + 40.; vec2 id = floor(b); float h = h2(id);
  vec3 c = vec3(.010, .010, .020) + deep * fb2(q * 2.3 + 4.) * fb2(q * 3.7 - uT * .01) * .22;
  if (h > .84) c += mix(vec3(1.), uAc, h2(id + 8.) * .5) * (1. - smoothstep(0., .075, length(fract(b) - vec2(h2(id + 3.), h2(id + 5.)) * .7 - .15))) * (.45 + .25 * sin(uT + h * 70.));
  c *= smoothstep(RS, RS + .10, r);
  // light from the far side of the disk, bent over and under the hole
  float hr = r - RS, halo = smoothstep(0., .018, hr) * exp(-hr * 11.), gh = gas(ang, r * .8, w);
  float dop = 1. - .55 * q.x / max(r, .1);
  c += mix(mid, hot, exp(-hr * 26.)) * halo * (.22 + gh * 1.15) * dop * (.85 + heat * .5 + li * .3) + hot * exp(-sq((r - RS - .008) / .005)) * .75 * dop;
  // the disk itself, seen almost edge-on
  vec2 e = vec2(q.x, q.y / .20); float re = length(e), front = smoothstep(-.012, .012, q.y);
  float vis = max(front, smoothstep(RS - .004, RS + .012, r));
  if (re > .30 && re < 1.35) {
    float g = gas(atan(e.y, e.x), re, w * 1.35), x = (re - .33) / .9;
    float dens = smoothstep(.31, .39, re) * exp(-x * 2.7) * smoothstep(1.32, .9, re) * (.12 + pow(g, 2.) * 2.1);
    float wv = outw1(re * .9, uO0) + outw1(re * .9, uO1), fall = inw1(re, uI0) + inw1(re, uI1);
    vec3 dc = mix(mix(hot, mid, smoothstep(.0, .22, x)), deep, smoothstep(.25, .95, x));
    vec3 dk = dc * dens * (1. - .62 * q.x / re) * (1.25 + heat * .7 + li * .5) + hot * wv * (.10 + g * 1.1) + RED * fall * (.10 + g * 1.4);
    c = mix(c, c * (1. - min(dens * 1.6, .85)), vis) + dk * vis * mix(.45, 1., C);
  }
  c += mix(uAc, hot, .5) * wo * .16 + RED * wi * .26;
  c += mid * exp(-abs(q.y) * 13.) * exp(-abs(q.x) * 1.4) * .06 * C;
  return c * mix(.62, 1., C);
}`
});
