// The Milky Way over a mirror lake
TSkinLive.add({
  id: 'samanyolu-gol', name: 'Milky lake', group: 'Atmosphere', color: '#8fb8ff', warp: [.2, .6, .3],
  desc: 'The Milky Way arches over a mirror lake beside a glowing tent. Attacks send shooting stars outward, damage ripples the water red, combos wake an aurora.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
float box(vec2 v, vec2 b) { return max(abs(v.x) - b.x, abs(v.y) - b.y); }
vec3 st(vec2 p, float s, float thin, float t) {
  vec2 g = p * s, id = floor(g); float h = h2(id + s); if (h < thin) return vec3(0.);
  float k = fract(h * 91.7), d = length(fract(g) - .2 - .6 * vec2(h2(id + 3.), h2(id + 5.))) / s, z = .0014 + .0013 * k * k * k;
  return mix(vec3(1., .82, .66), vec3(.72, .84, 1.), fract(h * 37.)) * (smoothstep(z, z * .3, d) * (.35 + .65 * k) + .16 * k * k * exp(-d * 260.)) * (.85 + .15 * sin(t * (.6 + k) + h * 90.));
}
// a shooting star from o along d: age a, light in x
float shoot(vec2 p, vec2 o, vec2 d, float a, float len) {
  if (a < 0. || a > 1.6) return 0.; vec2 v = p - o - d * a * .42; float l = -dot(v, d); if (l < -.01 || l > len) return 0.;
  float w = abs(v.x * d.y - v.y * d.x); return (exp(-sq(w / .0019)) + .16 * exp(-w * 130.)) * smoothstep(-.004, .003, l) * sq(1. - l / len) * smoothstep(0., .25, a) * smoothstep(1.6, .7, a);
}
float pine(vec2 v, float H, float n) {
  float u = v.y / H; if (u > 1. || u < -.1) return 1.;
  float d = 1. - u, ti = fract(d * n + .15 * abs(v.x) / H * n); return min(abs(v.x) - H * .23 * d * (.42 + .58 * ti) * smoothstep(1.02, .88, d), max(abs(v.x) - H * .014, u - .5));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, px = 1.1 / uR.y, er = min(uL.x, 1.), hot = min(1., uL.z * .8 + uX.w), r0 = length(q), wo = outw(r0), wi = inw(r0), hz = .640, D = p.y - hz, wt = step(0., D);
  vec2 s = p; float rp = 0.;
  if (D > 0.) { float z = 1. / (D + .05); rp = (vn(vec2(p.x * z * .8, z * 2.6 + t * .22)) - .5) * (.010 + .05 * D) * (1. + er * 1.6) + (wi + wo) * .010 * sin(r0 * 90. - t * 5.); s = vec2(p.x + rp * .6, hz - D * 1.45 - rp); }
  float v = clamp(s.y / hz, 0., 1.);
  vec3 air = mix(mix(vec3(.10, .24, .34), uAc * .36, .4), vec3(.46, .06, .06), er * .8);
  vec3 c = mix(vec3(.016, .028, .078), vec3(.045, .088, .180), smoothstep(0., .7, v)) + air * (sq(sq(v)) * .75 + .06 * v);
  // the arch of the galaxy, low and bright at both sides
  vec2 a = s - vec2(.03, .86); float R = length(a), an = atan(a.x, -a.y), d = (R - .735) / .118 + .22 * sin(an * 2.3 + 1.); float band = max(exp(-d * d * .8) - .04, 0.);
  if (band > 0.) {
    vec2 u = vec2(an * 3.6 + 20., R * 5.4); float n = vn(u * 1.25) * .72 + .13, n2 = fb2(u * 3.3 + n * 1.5), core = exp(-sq((an + .92) / .42));
    float lane = smoothstep(.40, .66, n2 * .55 + n * .55 + .10 * core) * exp(-sq(d * 1.25 + .12));
    vec3 mw = mix(vec3(.34, .42, .72), mix(vec3(.95, .72, .60), vec3(.80, .52, .72), n2), clamp(core * .75 + .25 * exp(-d * d * 3.), 0., 1.));
    c += mw * band * (.24 + 1.15 * n * n) * (.95 + .85 * core + .15 * hot) * (1. - lane * .86);
    c += vec3(.75, .24, .40) * .34 * smoothstep(.62, .80, n2) * smoothstep(.45, .7, n) * band * (1. - lane);
    c += st(s, 78., .86 - .30 * band * (1. - lane), t) * .8 * band;
  }
  c += st(s, 29., .70, t) * smoothstep(1., .75, v);
  // aurora of a combo
  if (hot > .02) { float ay = .40 + .05 * sin(s.x * 4. + t * .10) + .03 * sin(s.x * 11. - t * .13), h = ay - s.y; if (h > -.03) c += mix(vec3(.16, .85, .55), vec3(.42, .30, .95), smoothstep(0., .28, h)) * smoothstep(-.03, .015, h) * exp(-max(h, 0.) * 7.) * (.35 + .65 * n1(s.x * 17. + t * .25, 5.)) * hot * .42 * smoothstep(.15, .5, abs(p.x)); }
  // shooting stars: one now and then, a shower from an attack
  if (s.y < .5) { float k = floor(t / 7.), h = h2(vec2(k, 5.)), sd = h < .5 ? -1. : 1.; c += vec3(.9, .95, 1.) * shoot(s, vec2(sd * (.34 + .3 * fract(h * 9.)), .06 + .16 * fract(h * 23.)), normalize(vec2(sd, .42)), mod(t, 7.) - 1. - h * 3., .24) * .9; }
  if (s.y < .5 && (uL.y > .01 || uX.w > .01)) for (int i = 0; i < 6; i++) { float f = float(i), g = floor(f * .5), sd = mod(f, 2.) * 2. - 1.; vec4 e = g < 1.5 ? uO0 : uO1; float h = fract(e.z * 5.3 + f * .37); c += mix(vec3(1.), uAc, .3) * shoot(s, vec2(sd * (.26 + .22 * h), .05 + .13 * g + .08 * fract(h * 7.)), normalize(vec2(sd, .30 + .25 * h)), e.x - g * .13, .32) * min(1., e.y * 1.5); }
  // mountains, then the wooded shore, all doubled by the lake
  float ax = abs(s.x), m1 = 1. - abs(2. * n1(s.x * 3.1 + 5.3, 2.) - 1.), h1 = hz - .020 - smoothstep(.05, .75, ax) * (.050 + .125 * m1) - .035 * n1(s.x * 13., 3.) * (.3 + m1) - .008 * n1(s.x * 55., 4.), y1 = s.y - h1;
  if (y1 > -px && s.y < hz) { float fc = n1(s.x * 26. + y1 * 40., 6.); vec3 k = mix(vec3(.030, .050, .095) + vec3(.060, .080, .13) * fc * exp(-y1 * 14.), air * .62, smoothstep(.0, .16, y1) * .75); c = mix(c, k, smoothstep(-px, px, y1)); }
  float h2y = hz - .012 - .030 * smoothstep(.15, .9, ax) * n1(s.x * 5., 8.), y2 = h2y - s.y, tr = smoothstep(px, -px, y2);
  if (y2 > 0. && y2 < .085) for (int j = 0; j < 2; j++) { if (tr > .99) break; float x = s.x * 30. + float(j) * .5, id = floor(x), hh = h2(vec2(id, 40. + float(j))); tr = max(tr, smoothstep(px, -px, pine(vec2((x - id - .5 - (hh - .5) * .3) / 30., y2 + .004), (.030 + .050 * hh) * smoothstep(.05, .6, ax), 6.))); }
  c = mix(c, vec3(.010, .018, .032) + air * .05, tr);
  if (D > 0.) { // water: a little darker, with a line of light at the far shore
    c = c * mix(.88, .62, smoothstep(0., .36, D)) + air * (.10 * exp(-D * 60.) + .03) + vec3(.004, .010, .020);
    c += (uAc * wo * .14 + RED * (wi * .34 + er * .06)) * (.4 + 18. * abs(rp)) * C;
  } else c += air * .16 * exp(D * 45.) * (1. + .5 * n1(p.x * 6. + t * .05, 11.));
  // near shore at both corners
  float sh = 1.02 - .165 * smoothstep(.40, .92, p.x + .02 * n1(p.x * 14., 1.)) - .115 * smoothstep(.50, .95, -p.x) - .008 * n1(p.x * 60., 9.), ys = p.y - sh, gl = 1. + .06 * sin(t * 1.3) + .05 * sin(t * 2.1) + .35 * uX.x + .3 * hot;
  vec3 warm = mix(vec3(1., .60, .24), vec3(1., .22, .12), er * .6); vec2 o = vec2(.655, 1.02 - .165 * .56 + .010), e = p - o;
  // tent light on the water, then the tent itself
  if (p.x > .2) c += warm * exp(-length((p - o - vec2(-.10, -.02)) * vec2(1.6, 3.))* 7.) * .16 * gl * (1. + 14. * abs(rp));
  float gr = 0.; if (ys > -.05) { float b = n1(p.x * 150. + 3. * sin(p.x * 40.) + t * .15, 3.); gr = smoothstep(-px, px, ys + .030 * b * b * smoothstep(.4, .6, abs(p.x))); }
  c = mix(c, vec3(.010, .016, .022) + (p.x > 0. ? warm * .34 * exp(-length(e * vec2(1., 2.4)) * 11.) * gl * (.45 + 1.1 * vn(vec2(p.x * 95. + p.y * 30., p.y * 70.))) : vec3(0.)), gr);
  if (abs(e.x) < .2 && abs(e.y + .05) < .11) {
    float u = -e.y / .105, x = e.x + .018 * u, w = .098 * (1. - .82 * u - .16 * u * (1. - u)), td = max(abs(x) - w, max(-u, u - 1.) * .1);
    float seam = smoothstep(.0030, .0012, abs(x + .022 - .024 * u)), dr = abs(x + .022 - .024 * u) - .034 * (1. - u * 1.25);
    vec3 k = warm * (.30 + .85 * exp(-length((vec2(x + .01, e.y + .030)) * vec2(1., 1.2)) * 17.)) * gl * (.85 + .15 * smoothstep(-.1, .1, x)); k = mix(k, vec3(1., .80, .48) * .98 * gl, smoothstep(px, -px, dr) * smoothstep(1.2, .2, u) * .75); k *= 1. - .6 * seam; k *= 1. - .35 * smoothstep(-.012, 0., td);
    // somebody sitting inside
    vec2 z = vec2(x + .024, e.y); float man = min(length(z + vec2(0., .040)) - .0085, max(length((z + vec2(0., .010)) * vec2(1., .72)) - .0165, z.y)); k = mix(k, vec3(.10, .035, .02), smoothstep(px, -px, man) * .85);
    c += warm * exp(-max(td, 0.) * 26.) * .20 * gl; c = mix(c, k, smoothstep(px, -px, td));
  }
  // tall pines frame the left, one stands behind the tent
  if (ax > .60 && p.y > .36) for (int i = 0; i < 5; i++) { float f = float(i), X = i < 3 ? -.86 + f * .085 : .80 + (f - 3.) * .075, H = i == 0 ? .56 : i == 1 ? .40 : i == 2 ? .23 : i == 3 ? .36 : .50; vec2 z = vec2(p.x - X, (i < 3 ? .935 + f * .02 : .90) - p.y); if (abs(z.x) > .14 || z.y > H) continue; z.x -= .006 * sin(t * .4 + f) * sq(max(z.y, 0.) / H);
    c = mix(c, vec3(.008, .014, .022) + (i > 2 ? warm * .10 * exp(-length(p - o) * 9.) : vec3(0.)), smoothstep(px, -px, pine(z, H, 9. + f))); }
  // a jetty with a lantern
  if (p.x < -.32 && p.y > .7) { vec2 z = p - vec2(-.56, .855); float pl = max(abs(z.x + z.y * .9) - .115 , abs(z.y) - .0045); vec2 y = vec2(mod(z.x + .115, .056) - .028, z.y - .022); pl = min(pl, max(max(abs(y.x) - .0032, abs(y.y) - .026), abs(z.x) - .115)); c = mix(c, vec3(.026, .026, .034), smoothstep(px, -px, pl));
    vec2 l = z - vec2(.100, -.028); c = mix(c, vec3(.02), smoothstep(px, -px, box(l + vec2(.0, -.012), vec2(.0016, .015)))); float ll = length(l * vec2(1.2, .9)); c += warm * (smoothstep(.0085, .005, ll) * 1.1 + .34 * exp(-ll * 26.)) * gl; c += warm * exp(-sq((z.x - .100 + rp * 3.) / .008)) * smoothstep(.10, .015, z.y) * step(.012, z.y) * .45; }
  c += (uAc * wo * .06 + RED * wi * .10) * C;
  return c * mix(.32, 1., C);
}`
});
