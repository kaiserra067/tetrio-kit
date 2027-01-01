// A duck family out on the lake at dusk
TSkinLive.add({
  id: 'ordekler', name: 'Duck family', group: 'Cute', color: '#ffc58a', warp: [0.35, 0.8, 0.4],
  desc: 'A duck family paddles over a lake at dusk. Attacks make them flap and send ripples out, damage ruffles the water red, combos light the lanterns.',
  glsl: `
float fl(float d) { return smoothstep(.0022, -.0022, d); }
float el(vec2 v, vec2 r) { return (length(v / r) - 1.) * min(r.x, r.y); }
// closed eye: a happy arch
float arc(vec2 z, float r, float w) { return max(abs(length(z) - r) - w, z.y); }
float smn(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// a duck: z in body units, swims to +x, water line at y 0; ty: 0 mother, 1 duckling, 2 father
vec4 duck(vec2 z, float sz, float ty, float ph, float er, float fp) {
  if (abs(z.x) > 1.8 || z.y < -2.6) return vec4(0.);
  vec3 bc = ty < .5 ? vec3(.98, .93, .88) : ty < 1.5 ? vec3(1., .86, .45) : vec3(.88, .82, .84), sh = ty < .5 ? vec3(.66, .58, .76) : ty < 1.5 ? vec3(.86, .52, .32) : vec3(.50, .44, .58);
  float ch = ty > .5 && ty < 1.5 ? 1. : 0., nod = .05 * sin(uT * .9 + ph) + er * .16; vec2 H = vec2(.60 - ch * .10, -1.34 + nod + ch * .10), h = rot(.06 * sin(uT * .7 + ph) - er * .12) * (z - H); float R = .60 + .08 * ch;
  // body with a turned up tail, neck and head in one soft shape
  float bd = smn(el(z - vec2(-.05, -.32), vec2(1.04, .62)), el(rot(.75) * (z - vec2(-1.02, -.72)), vec2(.36, .17)), .45), hd = length(h * vec2(.97, 1.)) - R, d = smn(bd, hd, .42);
  vec4 o = vec4(0.); float a = fl(d * sz);
  // bill, behind the cheek
  vec2 b = h - vec2(R + .10, .13); float op = .05 + .05 * max(sin(uT * 1.3 + ph * 2.), 0.) + fp * .06, bi = min(el(rot(.12) * (b + vec2(0., op * .5)), vec2(.27, .105)), el(rot(-.10) * (b - vec2(-.05, .055 + op * .6)), vec2(.19, .075)));
  o = mix(o, vec4(mix(vec3(1., .62, .26), vec3(.90, .40, .22), smoothstep(-.06, .12, b.y)), 1.), fl(bi * sz));
  if (a > 0.) {
    float lt = mix(smoothstep(.25, -1.05, z.y), smoothstep(.62, -.55, h.y), smoothstep(.12, -.12, hd)); vec3 k = mix(sh, bc, .30 + .70 * lt); k += vec3(1., .72, .50) * .16 * smoothstep(-.14, .0, d) * step(z.y, -.4);
    if (ty > 1.5) { float g = fl((hd - .03) * sz); k = mix(k, mix(vec3(.13, .40, .38), vec3(.36, .74, .60), smoothstep(.3, -.6, h.y)), g); k = mix(k, vec3(.98, .95, .92), fl((abs(hd - .05) - .035) * sz) * smoothstep(-.02, .03, z.y - H.y)); k = mix(k, vec3(.62, .38, .34), .55 * smoothstep(.3, .9, z.x) * smoothstep(-.80, -.6, z.y)); }
    // wing, lifted when it flaps
    vec2 w = rot(-.12 + fp * (.75 + .35 * sin(uT * 5. + ph))) * (z - vec2(.18, -.52)) + vec2(.42, -.02); float wg = el(w, vec2(.60, .30 + .05 * w.x)); k = mix(k, k * .74, smoothstep(.10, .0, wg) * .7 * step(0., wg)); k = mix(k, mix(bc, sh, .18 + .55 * smoothstep(-.25, .28, w.y)), fl(wg * sz));
    k = mix(k, sh, .55 * smoothstep(.030, .0, abs(w.y - .02 - .16 * sin(w.x * 5. + .8))) * fl((wg + .07) * sz) * smoothstep(.3, -.2, w.x));
    // eye, cheek
    vec2 e = h - vec2(.24, -.04); float bl = smoothstep(.985, .995, sin(uT * .67 + ph * 3.)); vec2 y = e; float er2 = .150 + .030 * ch;
    k = mix(k, vec3(1., .42, .46), (.52 + .3 * er) * exp(-sq(length((h - vec2(.16, .25)) * vec2(1., 1.35)) / .15)));
    k = mix(k, vec3(.075, .05, .11), fl(el(y, vec2(er2, er2 * 1.18)) * sz) * (1. - bl)); k = mix(k, vec3(.16, .08, .16), fl(arc(y - vec2(0., .07), .125, .026) * sz) * bl); k = mix(k, vec3(1.), (1. - bl) * (fl((length(e - vec2(.045, -.065)) - .060) * sz) + .8 * fl((length(e - vec2(-.055, .065)) - .028) * sz)));
    k = mix(k, sh * .6, fl((max(abs(e.y + .21 - e.x * .45) - .028, abs(e.x) - .16)) * sz) * smoothstep(.1, .5, er)); 
    o = mix(o, vec4(k, 1.), a);
  }
  if (ch > .5) { vec2 f = h + vec2(.06, R + .04); f.x += f.y * f.y * 2.2; o = mix(o, vec4(bc, 1.), fl((el(f, vec2(.045, .16))) * sz) * (1. - a)); }
  return o;
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), sg = p.x < 0. ? -1. : 1., hz = .52, D = p.y - hz, r0 = length(q);
  vec3 glow = mix(mix(uAc, vec3(1., .52, .48), .45), vec3(1., .26, .22), er * .7), dusk = mix(vec3(.20, .15, .36), vec3(.34, .10, .20), er * .5); vec2 s = p; float rf = 0., z0 = 0., wv = 0.;
  float ro = outw(length(vec2(p.x, (p.y - .74) * 2.6)));
  if (D > 0.) { z0 = .10 / (D + .05); wv = vn(vec2(p.x * z0 * 7. + t * .10, z0 * 15. - t * .30)) - .5; rf = wv * (.010 + D * .05) * (1. + er * 2.) + ro * .02; s = vec2(p.x + rf, hz - D * .92 + rf * .8); }
  // sky
  float v = s.y / hz; vec3 c = mix(vec3(.050, .055, .155), dusk, smoothstep(0., .75, v)); c = mix(c, glow * .62, smoothstep(.55, 1.05, v) * (.45 + .35 * smoothstep(.1, .8, abs(s.x))));
  { vec2 g = s * 24., id = floor(g); float h = h2(id); if (h > .88) c += vec3(1., .92, .90) * smoothstep(.10, .0, length(fract(g) - .3 - .4 * vec2(fract(h * 71.), fract(h * 37.)))) * (.40 + .2 * sin(t * .8 + h * 90.)) * smoothstep(.75, .2, v); }
  { float cl = smoothstep(.50, .74, fb2(vec2(s.x * 1.5 + t * .008, s.y * 8. + 2.))); c = mix(c, mix(dusk, glow, .25 + .5 * v) * .85, cl * .55); }
  // hills and trees on the far shore
  float h1 = hz - .055 - .10 * smoothstep(.15, .9, abs(s.x)) - .022 * sin(s.x * 5. + 1.), h2y = hz - .014 - .055 * smoothstep(.25, .9, abs(s.x)) - (.020 * vn(vec2(s.x * 11., 4.)) + .016 * vn(vec2(s.x * 34., 9.)) + .006 * vn(vec2(s.x * 90., 2.))) * smoothstep(.12, .4, abs(s.x)) * 1.5;
  c = mix(c, mix(vec3(.22, .15, .33), glow * .42, smoothstep(h1, hz, s.y)), fl(h1 - s.y)); c = mix(c, mix(vec3(.080, .070, .165), vec3(.17, .11, .22), smoothstep(h2y, hz, s.y)), fl(h2y - s.y));
  c += glow * .20 * exp(-abs(D) * 34.) * (.6 + .6 * vn(vec2(p.x * 4. + t * .05, 2.)));
  if (D > 0.) {
    c = c * mix(vec3(.80, .80, .95), vec3(.50, .54, .80), smoothstep(0., .42, D)) + vec3(.012, .022, .050);
    float sp = smoothstep(.16, .42, wv + .30 * (vn(vec2(p.x * z0 * 19. - t * .2, z0 * 38. - t * .5)) - .5)); c += mix(glow, vec3(.55, .60, 1.), smoothstep(.0, .35, D)) * sp * .13 + (mix(uAc, vec3(1.), .4) * ro * .34 + RED * er * sp * .12) * (.4 + sp);
  }
  // paper lanterns drifting on the water
  for (int i = 0; i < 6; i++) {
    float f = float(i), sd = mod(f, 2.) < .5 ? -1. : 1., k = floor(f * .5), y = .572 + .026 * k + .006 * f, sz = .013 + .0055 * k; vec2 o = vec2(sd * (.37 + .155 * k + .022 * f + .02 * sin(t * .06 + f)), y), w = p - o; if (abs(w.x) > .14 || abs(w.y) > .16) continue;
    float on = .55 + .45 * hot + .08 * sin(t * 1.1 + f * 2.); vec2 u = vec2(w.x + (w.y > 0. ? rf * .8 : 0.), abs(w.y)) / sz; float m = fl((max(abs(u.x) - .85 + u.y * .10, u.y - 1.9)) * sz) * (w.y > 0. ? .45 : 1.);
    c += vec3(1., .62, .28) * exp(-length(w * vec2(1., w.y > 0. ? .55 : 1.)) * 26.) * .36 * on; c = mix(c, mix(vec3(1., .86, .56), vec3(.98, .48, .26), smoothstep(.0, 1.7, abs(u.y - .5))) * (.72 + .28 * on), m);
  }
  // the family: a parent and ducklings on each side, far ones first
  for (int i = 0; i < 7; i++) {
    float f = float(i), sd = i == 0 || i == 2 || i == 4 || i == 6 ? -1. : 1.; if (sd * p.x < 0.) continue;
    float x0 = i == 0 ? .44 : i == 1 ? .42 : i == 2 ? .635 : i == 3 ? .655 : i == 4 ? .82 : i == 5 ? .83 : .50, y0 = i < 2 ? .665 : i < 4 ? .755 : i < 6 ? .845 : .885, sz = i < 2 ? .036 : i == 2 ? .098 : i == 3 ? .094 : i < 6 ? .048 : .044, ty = i == 2 ? 0. : i == 3 ? 2. : 1., ph = f * 2.3;
    float bob = .05 * sin(T * 1.1 + ph), dir = i == 3 || i == 5 || i == 1 ? -1. : 1., hop = at * abs(sin(T * 2.6 + ph)) * .20 * (1. - er); vec2 o = vec2(sd * x0 + .018 * sin(T * .16 + ph), y0), w = (p - o) / sz; if (abs(w.x) > 3. || w.y < -2.8 || w.y > 2.6) continue;
    // ripples around it
    vec2 rw = vec2(w.x, w.y * 3.2); float L = length(rw); if (w.y > -.6) { float rg = sin(L * 6.5 - t * 2.2 + ph) * smoothstep(3., 1.1, L) * smoothstep(.7, 1.1, L); c += glow * max(rg, 0.) * .16 * (1. + at); c *= 1. - .34 * smoothstep(1.35, .6, L); }
    bool mi = w.y > .02; vec2 z = w; z.x *= dir; z = rot(.035 * sin(T * .8 + ph)) * z; z.y += bob; 
    if (mi) { z.y = -(z.y - bob) * 1.02 - .02; z.x += (sin(w.y * 13. - t * 1.7 + ph) * .055 + wv * .28 * (1. + er * 2.)) * smoothstep(0., .6, w.y); }
    z.y += hop * (mi ? 1. : 1.);
    vec4 d = duck(z, sz, ty, ph, er, at * (1. - er)); vec3 k = mix(d.rgb, d.rgb * vec3(1.05, .72, .70), er * .5) * (i < 2 ? .82 : .94); if (mi) k = mix(k * vec3(.50, .50, .68), c, .12 + .55 * smoothstep(.0, 2.2, w.y)); c = mix(c, k, d.a * (mi ? .80 : 1.));
    if (abs(w.y) < .12) c += glow * .34 * smoothstep(.055, .0, abs(w.y - .015 * sin(w.x * 9. + t * 2.))) * smoothstep(1.15, .85, abs(w.x));
  }
  // reeds at the edges
  if (ax > .62 && p.y > .44) for (int i = 0; i < 3; i++) {
    float f = float(i), y = 1.02 - p.y, n = 40. - f * 10., x = (p.x - sg * y * y * (.10 + .10 * sin(t * .5 + p.x * 3. + f) + at * .3 - er * .3)) * n + f * 5., k = floor(x), h = h2(vec2(k, f + 3.)), H = (.12 + .36 * h) * smoothstep(.62, .90, abs((k + .5 - f * 5.) / n)); if (y > H) continue;
    float u = y / H, dx = abs(fract(x) - .5 - (h - .5) * .4), w = .10 * (1. - u) + .026, ear = h > .5 ? .13 * sqrt(max(1. - sq((u - .78) / .15), 0.)) : 0.; vec3 k2 = mix(vec3(.070, .095, .135), vec3(.24, .25, .22), u) * (.6 + .2 * f); if (ear > w) k2 = vec3(.36, .19, .14); c = mix(c, k2 + glow * .10 * u, smoothstep(.035, -.02, dx - max(w, ear)));
  }
  // fireflies
  { vec2 g = p * 7. + vec2(sin(t * .13 + p.y * 3.) * .2, T * .04), I = floor(g); float k = h2(I + 5.), on = smoothstep(.24 + hot * .40, .16 + hot * .35, k); if (on > 0.) { vec2 o = .5 + .26 * vec2(sin(t * (.2 + k * .3) + k * 60.), cos(t * (.17 + k * .4) + k * 90.)); float dc = length(fract(g) - o), d = dc / 7.; c += vec3(1., .88, .45) * (exp(-d * 380.) * 1.2 + exp(-d * 55.) * .28 * smoothstep(.23, .02, dc)) * on * (.3 + .7 * smoothstep(.1, .9, .5 + .5 * sin(t * (.5 + k) + k * 140.))); } }
  c += (uAc * outw(r0) * .08 + RED * inw(r0) * .15) * C;
  return c * mix(.32, .95, C);
}`
});
