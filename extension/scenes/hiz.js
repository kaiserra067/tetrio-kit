// A motorway at night in one long exposure: white trails towards us, red trails away
TSkinLive.add({
  id: 'hiz', name: 'Night drive', group: 'City and tech', color: '#ff7a3c', warp: [2.2, 2.6, -0.45],
  desc: 'Light trails on a wet night highway. Combos speed it up, attacks overtake everyone, damage lights every brake light.',
  glsl: `
const float HY = .385;
float bend(float d) { return (.10 * sin(uT * .06) + .05 * sin(uT * .023 + 1.)) * exp(-max(d, 0.) * 7.); }
// brake lights of a car at distance z, lane x
vec3 car(vec2 p, float x, float z, float on, vec3 k) {
  float s = 1. / z; vec2 v = vec2(p.x - x * s - bend(s), p.y - HY - s * .72) / s; if (abs(v.x) > 1.3 || abs(v.y) > 1.1) return vec3(0.);
  if (v.y < -.35 || abs(v.x) > .75) return vec3(0.); vec2 l = vec2(abs(v.x) - .105, v.y); float a = max(abs(l.x) - .040, 0.), b = max(abs(l.y) - .014, 0.), d = length(vec2(a, b));
  float refl = exp(-abs(l.x) * 16.) * smoothstep(.2, .34, v.y) * exp(-max(v.y - .28, 0.) * 3.6);
  return mix(k, vec3(1., .13, .07), min(on * 1.5, 1.)) * (exp(-d * 60.) * (.55 + on * 1.4) + exp(-d * 9.) * (.04 + on * .42) + refl * (.03 + on * .30)) + vec3(1., .6, .4) * exp(-d * 130.) * on;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t * 1.0 + uW, li = min(uL.x, 1.2), heat = uL.z, d = p.y - HY, sd, px = p.x - bend(d); sd = px > 0. ? 1. : -1.;
  vec3 warm = vec3(1., .80, .55), c;
  if (d < 0.) {
    // sky glow, stars and two rows of hills with house lights
    c = mix(vec3(.21, .095, .17), vec3(.020, .024, .078), smoothstep(0., .36, -d)) + mix(uAc, RED, min(li, 1.) * .8) * exp(d * 10.) * (.34 + .07 * heat + li * .10 + uX.w * .30);
    float cl = fb2(vec2(p.x * 1.6 + t * .008, d * 9.)); c = mix(c, c * .55 + mix(uAc, vec3(.55, .20, .40), .6) * .20 * exp(d * 5.), smoothstep(.45, .80, cl) * .8);
    vec2 g = p * 30., id = floor(g); float h = h2(id);
    if (h > .86) c += vec3(.7, .8, 1.) * smoothstep(.07, .0, length(fract(g) - .3 - .4 * vec2(h2(id + 3.), h2(id + 5.)))) * (.3 + .2 * sin(t + h * 60.)) * smoothstep(.05, .2, -d);
    if (d > -.36) for (int i = 0; i < 1; i++) {
      float fi = float(i), x = p.x * (2.2 + fi * 1.6) + 9. * fi + bend(0.) * (1. + fi), hh = (.05 + .19 * smoothstep(.15, .9, abs(p.x))) * (1. - fi * .45) * (.45 + vn(vec2(x, 2.)) * .8 + vn(vec2(x * 4., 5.)) * .22);
      if (-d < hh) { c = mix(vec3(.026, .020, .044), vec3(.010, .010, .022), fi) + uAc * .06 * exp(-(hh + d) * 60.) * (1. - fi * .5);
        vec2 k = vec2(p.x * 70. + fi * 9., p.y * 90.), ki = floor(k); if (h2(ki + fi) > .955 && -d < hh * .8) c += mix(warm, vec3(.7, .85, 1.), step(.7, h2(ki + 9.))) * smoothstep(.45, .1, length(fract(k) - .5)) * .55; }
    }
    // the city far ahead: taller towards the sides, two rows of towers with lit windows
    if (d > -.30) for (int i = 0; i < 2; i++) {
      float f = float(i), s = 25. - f * 8., x = p.x * s + f * 5.3 + bend(0.) * s, k = floor(x), hb = h2(vec2(k, 40. + f)), hh = (.030 + .120 * hb * hb) * (1. - f * .22) * (.42 + 1.5 * smoothstep(.22, .62, abs(k + .5 - f * 5.3) / s)); if (-d > hh) continue;
      float gp = smoothstep(.0, .05, .5 - abs(fract(x) - .5) - .03); if (gp <= 0.) continue; vec2 wv2 = vec2(fract(x) * 4., (hh + d) * (78. - f * 14.)), wi = floor(wv2), wf = abs(fract(wv2) - .5); float lh = h2(wi + k * 7. + f * 31.), on = smoothstep(.70, .74, lh) * (.35 + 2.6 * (lh - .7)) * smoothstep(.34, .20, wf.x) * smoothstep(.36, .20, wf.y);
      c = mix(c, mix(vec3(.085, .046, .086), vec3(.024, .020, .046), f) * (.65 + .9 * smoothstep(.14, 0., -d)) + uAc * .10 * smoothstep(.006, .0, hh + d), gp); c += mix(warm, vec3(.55, .75, 1.), step(.72, hb)) * on * (.34 + .26 * f) * (1. + uX.x * .5);
    }
  } else {
    float g = max(d, .004), z = 1. / g, X = px * z, far = exp(-z * .05), rx = abs(X);
    float zf = z * .8 + w * 1.32, wet = vn(vec2(X * 5., zf * .35)) * .6 + vn(vec2(X * 19., zf * 1.2)) * .4 * far;
    c = vec3(.016, .018, .030) * (.6 + .8 * wet) + mix(mix(uAc, vec3(1., .5, .6), .25), RED, min(li, 1.) * .8) * exp(-d * 9.) * (.10 + .20 * wet * wet + .05 * heat);
    c += mix(warm, uAc, .5) * exp(-d * 24.) * smoothstep(.2, .6, abs(p.x)) * .11;
    // verge, rail and lane marks
    float px1 = .0022 * z; c = mix(c, (vec3(.016, .026, .034) + mix(warm, uAc, .4) * .05 * exp(-(rx - 1.6) * 1.1)) * (.45 + 1.1 * vn(vec2(X * 9., zf * 6.)) * far), smoothstep(1.62, 1.66, rx));
    c += warm * .20 * smoothstep(.022 + px1, .012, abs(rx - 1.56)) * far;
    float dash = smoothstep(.0, .06, .38 - abs(fract(zf * .42) - .5)) ;
    c += vec3(.30, .32, .36) * smoothstep(.016 + px1, .008, abs(rx - 1.16)) * dash * far * .8;
    c += vec3(.35, .28, .16) * smoothstep(.016 + px1, .008, abs(rx - .32)) * far * .4;
    // pools of light under the lamps
    float lp = abs(fract(z / 2.112 + fract(w * .78) + .25) - .5) * 2.; c += warm * exp(-sq((rx - 1.35) * 1.7)) * smoothstep(.75, 0., lp) * .17 * exp(-z * .06) * (.6 + wet * .8);
  }
  // light trails, each a line through the vanishing point, with its reflection on the wet road
  float wj = d > .003 ? (vn(vec2(p.x * 9., p.y * 150.)) - .5) * .02 : 0.;
  if (d > .003 && abs(px) < 2.6 * d + .06) for (int i = 0; i < 6; i++) {
    float fi = float(i), hgt = i < 3 ? .34 + .03 * fi : .22, X0 = i == 0 ? .56 : i == 1 ? .72 : i == 2 ? .98 : i == 3 ? 1.07 : i == 4 ? 1.27 : 1.43;
    float dg = d / (1. - hgt), z = 1. / dg, e = abs(p.x - bend(dg) - sd * X0 * dg), d2 = d / (1. + hgt), e2 = abs(p.x - bend(d2) - sd * X0 * d2 + wj), wd = .0018 + .012 * dg; if (e > wd * 16. && e2 > .05 + .17 * d2) continue;
    float u = z * .55 + sd * w * (1.10 + .16 * mod(fi, 3.)) ;
    float n = vn(vec2(u, fi * 7. + sd * 3. + 20.)), a = mix(smoothstep(.30 - heat * .2, .72, n) + .10, .5, smoothstep(7., 20., z));
    vec3 tc = sd > 0. ? vec3(1., .13, .06) : mix(vec3(1., .86, .66), vec3(.72, .86, 1.), step(3., fi));
    c += tc * a * (exp(-sq(e / wd)) * 1.05 + exp(-e / (wd * 4.2)) * .24) * (.66 + .5 * heat + uL.y * .3) * smoothstep(.0, .03, d) * mix(1., .55, step(3., fi));
    c += tc * a * exp(-e2 / (.010 + .035 * d2)) * .15 * smoothstep(.0, .1, d);
  }
  // a low rail at each side: the plane x = 1.62, from the ground up to .3
  { float zr = 1.62 / max(abs(px), .02), y = 1. - d * zr; if (d > 0. && zr < 14. && y > 0. && y < .34) {
    float zz = zr * .8 + w * 1.32, post = smoothstep(.10, .06, abs(fract(zz * .9) - .5)), bar = smoothstep(.15, .17, y), rib = .5 + .5 * cos((y - .25) * 70.);
    vec3 m = mix(vec3(.05, .055, .07), px > 0. ? vec3(.34, .05, .035) : vec3(.22, .19, .15), .5) * (.35 + .8 * rib) * (.5 + .8 * vn(vec2(zr * .55 + sd * w * 1.1, 60. + sd)) + li * .5);
    c = mix(c, m * exp(-zr * .13), max(bar, post * .7)); c += uAc * bar * smoothstep(.035, .015, abs(fract(zz * .9) - .5)) * smoothstep(.04, .015, abs(y - .25)) * exp(-zr * .16) * .8; } }
  // lamps on posts
  for (int i = 0; i < 6; i++) {
    float z = 3.2 * (float(i) + 1.25 - fract(w * .78)) * .66, s = 1. / z, x = abs(p.x - bend(s)), k = smoothstep(.62, .95, z); if (abs(x - 1.62 * s) > .75 * s + .02) continue;
    vec2 a = vec2(1.78 * s, HY + s * .9), l = vec2(1.50 * s, HY - 1.05 * s), v = vec2(x, p.y);
    float post = smoothstep(.016 * s + .001, .012 * s, abs(x - a.x)) * step(l.y - .02 * s, v.y) * step(v.y, a.y), arm = smoothstep(.014 * s + .001, .010 * s, abs(v.y - l.y + .03 * s)) * step(l.x - .1 * s, x) * step(x, a.x);
    c = mix(c, vec3(.004, .005, .009), max(post, arm) * k);
    float dl = length((v - l) * vec2(.75, 1.4)); c += mix(warm, uAc, .25) * (exp(-dl / (.030 * s + .001)) * 1.1 + exp(-dl / (.16 * s)) * .30) * k * exp(-z * .05) * (1. + uX.w * 1.6 + uX.x * .5);
  }
  // cars ahead: small lights, all braking on damage
  float on = min(li, 1.1) + uX.y * .35;
  for (int i = 0; i < 4; i++) { float fi = float(i), z = 2.05 + fi * 1.35 + .35 * sin(t * (.13 + .04 * fi) + fi * 2.) - .3 * li; c += car(p, sd * (mod(fi, 2.) < .5 ? 1.36 : .92), z, on, sd > 0. ? vec3(1., .13, .07) : vec3(1., .84, .6)); }
  // attacks: a pair of bright lights races past to the horizon
  for (int i = 0; i < 2; i++) {
    vec4 e = i == 0 ? uO0 : uO1; if (e.y < .01 || e.x > 2.5 || d < .003) continue;
    float dg = d / .7, z = 1. / dg, zh = 1.0 + e.x * 7. + e.x * e.x * 9., tail = smoothstep(zh + .2, zh - .1, z) * exp(-max(zh - z, 0.) * (.34 - .16 * e.y));
    float x = p.x - bend(dg), e1 = min(abs(x - sd * 1.14 * dg), abs(x - sd * 1.32 * dg)), wd = .002 + (.012 + .012 * e.y) * dg;
    c += mix(vec3(.45, .75, 1.), vec3(1.), exp(-e1 / wd) * .7) * (exp(-sq(e1 / wd)) * 1.5 + exp(-e1 / (wd * 5.)) * .40) * tail * env(e, 1.1) * step(0., e.x);
  }
  c += uAc * outw(length(q)) * .05 + RED * (inw(length(q)) * .14 + li * .045 * exp(-abs(d) * 4.) * C) + warm * uX.x * exp(-abs(d) * 22.) * .22;
  return c * mix(.38, 1., C);
}`
});
