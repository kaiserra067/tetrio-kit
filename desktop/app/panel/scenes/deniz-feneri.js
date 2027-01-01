// A lighthouse on a cliff over the evening sea
TSkinLive.add({
  id: 'deniz-feneri', name: 'Lighthouse dusk', group: 'Atmosphere', color: '#ff9a62', warp: [.3, 1, .9],
  desc: 'A lighthouse turns its slow beam over a dusk sea, a small boat rides the swell. Attacks brighten the beam and light the waves, damage brings a red storm.',
  glsl: `
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
float box(vec2 v, vec2 b) { return max(abs(v.x) - b.x, abs(v.y) - b.y); }
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, px = 1.1 / uR.y, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z * .7 + uX.w), r0 = length(q), wo = outw(r0), wi = inw(r0), hz = .635;
  vec3 sun = mix(mix(uAc, vec3(1., .60, .34), .5), vec3(1., .13, .08), er * .8), lamp = mix(vec3(1., .88, .62), vec3(1., .45, .30), er * .6), c;
  vec2 L = vec2(-.625, .212), S = vec2(.60, hz + .005);
  float D = p.y - hz;
  if (D < 0.) {
    float v = clamp(p.y / hz, 0., 1.), sx = exp(-sq((p.x - S.x) * 1.15));
    c = mix(vec3(.030, .040, .115), vec3(.17, .115, .25), smoothstep(0., .62, v)); c = mix(c, mix(vec3(.36, .17, .27), sun * .85, .25 + .65 * sx), smoothstep(.42, 1.05, v));
    c += sun * exp(-length((p - S) * vec2(1., 1.7)) * 4.6) * (.38 + .15 * hot);
    vec2 g = p * 23., id = floor(g); float h = h2(id); if (h > .84) c += vec3(.85, .9, 1.) * smoothstep(.09, 0., length(fract(g) - .25 - .5 * vec2(h2(id + 3.), h2(id + 5.)))) * (.45 + .2 * sin(t * .7 + h * 90.)) * smoothstep(.36, .05, p.y);
    // clouds, lit from below by the sun that has just gone
    float w = 1.9 + 1.5 * v; vec2 u = vec2(p.x * w + t * .007, p.y * 8.5 - p.x * .5); float n = fb(u), n2 = fb2(u + vec2((S.x - p.x) * .16, .26));
    float d = smoothstep(.45, .66, n + .07 * sin(p.y * 17. + 2.)) * smoothstep(1.02, .82, v), rim = clamp((n - n2 * .97) * 4.2 + .30, 0., 1.);
    vec3 cb = mix(vec3(.105, .075, .165), vec3(.21, .10, .17), v), cr = mix(vec3(.55, .30, .42), sun * 1.05, smoothstep(.25, .85, v) * (.35 + .65 * sx));
    c = mix(c, mix(cb, cr, rim * rim * (.35 + .65 * v)), d * .88);
    c = mix(c, vec3(.36, .035, .045) * (.35 + n), er * .42 * smoothstep(.2, .8, abs(p.x)));
    // a far coast with a few lights
    float co = hz - .030 * smoothstep(.25, .95, p.x) * (.5 + n1(p.x * 9., 2.)) - .006 * n1(p.x * 40., 4.) * smoothstep(.2, .4, p.x);
    c = mix(c, mix(vec3(.13, .07, .13), sun * .35, .3), smoothstep(-px, px, p.y - co) * step(.2, p.x));
    float k = floor(p.x * 44.); if (p.x > .32 && h2(vec2(k, 6.)) > .55) c += lamp * .8 * exp(-length(vec2(p.x - (k + .5) / 44., p.y - hz + .006 + .008 * h2(vec2(k, 8.)))) * 420.);
  } else {
    // the sea in perspective
    float z = 1. / (D + .035), sw = 1. + er * .9 + wi, x = p.x * z; vec2 u = vec2(x * .62, z * 1.55 + T * .22);
    float a = vn(u + vec2(t * .05, 0.)), b = vn(vec2(x * 1.7 - t * .10, z * 3.6 + T * .34)), e = D > .03 ? vn(vec2(x * 4.6 + t * .1, z * 8.5 + T * .5)) : .5, w = a * .46 + b * .34 + e * .20;
    float fa = exp(-D * 7.), cre = smoothstep(.50, .74, w + (sw - 1.) * .05);
    c = mix(vec3(.024, .044, .086), mix(vec3(.17, .10, .18), sun * .45, .40 * exp(-sq((p.x - S.x) * 1.3))), fa * .85 + .15 * cre);
    float path = exp(-sq((p.x - S.x + (a - .5) * .10) / (.075 + D * .55)));
    c += sun * path * cre * (.85 * exp(-D * 3.2) + .12) * (.5 + .9 * e) + mix(vec3(.16, .15, .28), sun * .4, .4) * cre * .34 * (.4 + fa);
    c += vec3(.55, .55, .65) * smoothstep(.74 - er * .08, .86, w) * smoothstep(.03, .2, D) * (.16 + .30 * er);
    c = mix(c, c * vec3(1.6, .5, .5) + RED * .05, er * .6 * smoothstep(.2, .8, abs(p.x)));
    c += lamp * exp(-sq((p.x - L.x - .16) / (.10 + D * .5))) * cre * (.10 + at * .14) + (lamp * wo * .75 + RED * wi * .6) * cre * C;
  }
  // the beam: two arms on a slowly turning lamp, never pointing at the player
  vec2 v = p - L; float pw = (.34 + at * .20 + hot * .12) * (D > 0. ? .35 : 1.);
  for (int i = 0; i < 2; i++) {
    float a = T * .24 + .5 + float(i) * 3.14159, ca = cos(a), sa = sin(a); vec2 d = normalize(vec2(ca, .17 * sa + .02)); float l = dot(v, d);
    if (l > 0.) { float wd = .010 + l * (.075 + .030 * sa), pr = abs(v.x * d.y - v.y * d.x) / wd; if (pr < 2.6) c += lamp * (exp(-pr * pr) * .8 + .2 * exp(-pr * pr * 7.)) * pw * exp(-l * 1.25) * smoothstep(.0, .75, abs(ca)) * smoothstep(.0, .03, l); }
  }
  c += lamp * (exp(-length(v) * 11.) * .26 + exp(-length(v) * 42.) * .5) * (1. + at * .4);
  // a small sailing boat
  float bob = .004 * sin(t * .8), tl = .045 * sin(t * .62 + 1.) * (1. + er * 1.4); vec2 b = p - vec2(.585 + .015 * sin(t * .05), .712 + bob);
  if (abs(b.x) < .13 && b.y < .12 && b.y > -.2) {
    if (b.y > .012) { float rf = exp(-sq((b.x + (vn(vec2(p.x * 20., p.y * 90. - t)) - .5) * .05) / .042)) * smoothstep(.12, .012, b.y); c = mix(c, vec3(.02, .02, .045), rf * .65); c += lamp * exp(-sq((b.x + .045 + (vn(vec2(1., p.y * 110. - t * 1.2)) - .5) * .022) / .007)) * smoothstep(.10, .01, b.y) * .55; }
    b = rot(tl) * b; float hw = .066 - .55 * max(b.y, 0.) - .010 * step(b.x, 0.), sh = -.004 - .16 * b.x * step(0., b.x) - 1.2 * b.x * b.x;
    float hull = max(abs(b.x) - hw - .010 * smoothstep(.02, -.01, b.y), max(sh - b.y, b.y - .017));
    float my = -b.y - .018, s1 = max(max(.006 - b.x + my * .02, b.x - .004 - .056 * (1. - my / .135) * (1. + .5 * my / .135)), max(-my, my - .135)), s2 = max(max(b.x + .003, -b.x - .003 - .042 * (1. - my / .112)), max(-my, my - .112));
    vec3 sc = mix(vec3(.30, .20, .27), sun * .95, .30 + .55 * smoothstep(-.03, .05, b.x)) * (.85 + .15 * sin(my * 160.));
    c = mix(c, sc, smoothstep(px, -px, s1)); c = mix(c, sc * .75, smoothstep(px, -px, s2));
    c = mix(c, vec3(.035, .025, .045), smoothstep(px, -px, box(b + vec2(-.001, .085), vec2(.0022, .076))));
    c = mix(c, mix(vec3(.030, .022, .040), sun * .5, smoothstep(.02, .07, b.x) * .6), smoothstep(px, -px, hull)); c += lamp * (exp(-length(b - vec2(-.045, -.020)) * 85.) + .16 * exp(-length(b - vec2(-.045, -.020)) * 30.)) * .9;
  }
  // the cliff
  if (p.x < -.20 && p.y > .48) {
    float ro = fb2(p * vec2(9., 13.) + 3.); vec2 k2 = vec2(p.x * 9. + p.y * 5. + ro * 1.1, p.y * 21. - p.x * 5. + ro * 2.6), k3 = fract(k2), k4 = floor(k2); float r2 = vn(p * vec2(38., 60.)), top = .512 + .018 * n1(p.x * 9., 7.) + .9 * sq(max(p.x + .52, 0.)), dn = max(p.y - .50, 0.);
    float ed = -.462 + .20 * smoothstep(0., .40, dn) + (ro - .5) * .060 * smoothstep(0., .06, dn) + (r2 - .5) * .010, wl = .872 - .14 * (p.x + .35) + .010 * n1(p.x * 26., 3.) + .004 * sin(t * .7 + p.x * 11.), d = min(min(p.y - top, ed - p.x), wl - p.y);
    // surf along the foot
    float un = p.y - wl; if (un > -.02) { float sf = vn(vec2(p.x * 34. + t * .2, un * 60. - t * .35)); c += vec3(.62, .54, .62) * sf * smoothstep(.055, .0, abs(un - .006)) * smoothstep(-.245, -.30, p.x) * (.42 + er * .5); c *= 1. - .35 * smoothstep(.14, .03, un) * smoothstep(-.24, -.34, p.x) * (1. - sf); }
    if (d > -px) {
      k3 = min(k3, 1. - k3); float r1 = h2(k4 + 7.), fc = (.22 + .60 * r1 + .22 * smoothstep(.6, -.4, k2.y - k4.y - k2.x + k4.x)) * (.66 + .34 * smoothstep(.0, .05 + .12 * r1, min(k3.x, k3.y))), rl = exp(-(ed - p.x) * 5.5);
      vec3 k = vec3(.075, .060, .105) * (.30 + fc * .9 + .25 * r2) * (1. - .45 * smoothstep(.62, .92, p.y)) + mix(vec3(.16, .11, .19), sun * .62, .65) * rl * fc * fc * .85 + sun * .22 * exp(-(ed - p.x) * 70.) * fc;
      float gr = smoothstep(.030 + .02 * r2, .0, p.y - top); k = mix(k, vec3(.050, .070, .062) * (.6 + r2) + sun * .10 * r2, gr); k += lamp * .12 * exp(-length((p - vec2(L.x + .02, top)) * vec2(1., 2.2)) * 11.);
      c = mix(c, k, smoothstep(-px, px, d));
    }
  }
  // the tower and the keeper's house
  vec2 w = p - vec2(L.x, .520);
  if (abs(w.x + .06) < .17 && w.y > -.40 && w.y < .02) {
    float h = -w.y, tw = .036 - .052 * h, lit = smoothstep(-tw, tw, w.x);
    vec3 st = mix(vec3(.82, .76, .78), vec3(.62, .13, .11), smoothstep(-.004, .004, abs(mod(h + .025, .125) - .0625) - .031)) * mix(.20, .72, lit * lit) * mix(vec3(.72, .72, 1.), mix(vec3(1.), sun, .5) * 1.15, lit);
    c = mix(c, st, smoothstep(px, -px, max(abs(w.x) - tw, max(-h - .01, h - .262))));
    c = mix(c, lamp * .85, smoothstep(px, -px, min(box(w + vec2(-.004, .085), vec2(.0045, .009)), box(w + vec2(-.002, .185), vec2(.004, .008)))));
    c = mix(c, vec3(.045, .035, .055) + sun * .22 * lit, smoothstep(px, -px, min(box(w + vec2(0., .266), vec2(.034, .0045)), max(box(w + vec2(0., .279), vec2(.033, .010)), .0016 - min(abs(w.y + .288), abs(mod(w.x + .005, .010) - .005))))));
    float gl = box(w + vec2(0., .303), vec2(.0195, .022)); c = mix(c, lamp * (1.02 - .3 * abs(w.x) / .02), smoothstep(px, -px, gl) * (1. - .7 * smoothstep(.0022, .0010, abs(abs(w.x) - .0085))));
    float dm = max(length(vec2(w.x, (w.y + .322) * 1.0)) - .0245, w.y + .322); dm = min(dm, box(w + vec2(0., .355), vec2(.0016, .014))); c = mix(c, vec3(.34, .07, .07) * (.35 + .9 * lit), smoothstep(px, -px, dm));
    vec2 k = w + vec2(.105, -.010); float bd = box(k + vec2(0., .025), vec2(.046, .027)), rf = max(abs(k.x) - .056 + (-.050 - k.y) * -.8 * -1., max(-(k.y + .082), k.y + .050));
    c = mix(c, vec3(.30, .26, .33) * (.35 + .5 * smoothstep(-.05, .05, k.x)), smoothstep(px, -px, bd)); c = mix(c, vec3(.17, .065, .075) * (.6 + .8 * smoothstep(-.05, .05, k.x)), smoothstep(px, -px, rf));
    c = mix(c, lamp * vec3(1., .85, .6), smoothstep(px, -px, box(vec2(abs(k.x) - .021, k.y + .028), vec2(.0075, .009)))); c += lamp * .10 * exp(-length(k + vec2(0., .026)) * 22.);
  }
  // paper lanterns of an all clear
  if (uX.w > .01) { vec2 g = vec2(p.x + .012 * sin(t * .5 + p.y * 8.), p.y + t * .022) * 6.5, id = floor(g); float h = h2(id + 7.); if (h > .45) { vec2 z = fract(g) - .3 - .4 * vec2(h2(id + 1.), h2(id + 2.)); c += (vec3(1., .62, .26) * smoothstep(.085, .05, length(z * vec2(1.25, 1.) + vec2(z.y * z.x * 2., 0.))) + vec3(1., .5, .2) * .22 * exp(-length(z) * 9.) * smoothstep(.4, .2, length(z))) * uX.w * smoothstep(.36, .5, abs(p.x)) * smoothstep(.48, .36, p.y); } }
  c += RED * wi * .10 * C;
  return c * mix(.32, 1., C);
}`
});
