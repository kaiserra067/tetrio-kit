// A circuit board seen at an angle: a big chip under the game board, traces running out from it
TSkinLive.add({
  id: 'devreler', name: 'Circuit', group: 'City and tech', color: '#ffbe4d', warp: [1.2, 2.2, 0.4],
  desc: 'Pulses run through a dark circuit board. Attacks send bright packets outward, damage overloads the traces until they spark.',
  glsl: `
float box(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
// one wave on a trace: distance s along it, h its random number
float pkt(float s, vec4 e, float h) { float a = .28 + e.x * (.75 + .5 * h); return env(e, .9) * smoothstep(a - .10 - .32 * e.y, a, s) * smoothstep(a + .008, a, s) * step(h, .16 + .34 * e.y); }
float ovl(float s, vec4 e, float h) { float a = 1.25 - e.x * (.8 + .4 * h); return env(e, 1.) * smoothstep(a, a + .05, s) * exp(-max(s - a, 0.) * 2.2); }
float spark(vec2 P, vec4 e) {
  vec2 g = P * 5. + e.z * 17., id = floor(g); float h = h2(id + 3.); if (h > .22 + .4 * e.y || e.x > 1.6) return 0.;
  float a0 = e.x - h * .9; if (a0 < 0.) return 0.;
  vec2 v = fract(g) - .5; float r = length(v), k = floor((atan(v.y, v.x) / 6.2832 + .5) * 13.), n = h2(id + vec2(k, 7.)), u = fract((atan(v.y, v.x) / 6.2832 + .5) * 13.) - .5;
  float hd = .46 * (1. - exp(-a0 * (3. + 4. * n)));
  return e.y * (smoothstep(hd - .16, hd, r) * smoothstep(hd + .01, hd, r) * smoothstep(.34, .0, abs(u) * r * 9.) * step(.3, n) + .010 / (r * r + .02)) * exp(-a0 * 4.5) * smoothstep(.5, .4, r);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, li = min(uL.x, 1.2), heat = uL.z, w = t + uW;
  vec2 s = q + vec2(.010 * sin(t * .13), .006 * sin(t * .17)); float pw = 1. + .75 * s.y;
  vec2 P = rot(-.20 + .015 * sin(t * .09)) * (s / pw * vec2(1., 1.18)), A = abs(P);
  float hz = step(A.y, A.x), al = mix(A.y, A.x, hz), lat = mix(P.x, P.y, hz), sg = hz > .5 ? sign(P.x) : sign(P.y) * 2.;
  float dir = sg * lat > 0. ? 1. : -1., b1 = clamp(al - .47, 0., .085), b2 = clamp(al - .72, 0., .11);
  float l2 = lat - dir * b1 + dir * b2, slope = (al > .47 && al < .555) || (al > .72 && al < .83) ? .707 : 1.;
  float S = .027, L = l2 / S, id = floor(L), f = (fract(L) - .5) * S, d = abs(f) * slope, run = al + (b1 + b2) * .41;
  float h = h2(vec2(id + 50., sg * 9. + 31.)), h3 = h2(vec2(id + 11., sg * 5. + 70.)), en = .46 + .95 * h3;
  float on = step(.16, h) * step(.300, al) * smoothstep(.0, .004, al - abs(lat) + .002);
  float tr = smoothstep(.0052, .0030, d) * on * step(al, en), dv = length(vec2(al - en, f)), via = smoothstep(.0115, .0095, dv) * smoothstep(.0040, .0058, dv) * on;
  // the board: dark solder mask with a slow sheen, copper pour edges
  float sheen = exp(-sq((P.x + P.y * .6 - .25 * sin(t * .07) - .1) * 1.5)), grain = vn(P * 90.);
  vec3 c = mix(vec3(.007, .028, .027), vec3(.018, .078, .068), sheen) * (.8 + .35 * grain);
  float pour = smoothstep(.49, .52, vn(P * 3.1 + 7.)); c *= 1. + pour * .35;
  vec3 gold = mix(uAc, vec3(1., .93, .75), .15 + heat * .35), cop = mix(uAc * vec3(.42, .36, .24), vec3(.75, .10, .05), min(li, 1.) * .35 * C);
  c = mix(c, cop * (.34 + .75 * sheen), max(tr * .85, 0.)); c = mix(c, cop * (.9 + .8 * sheen), via);
  c = mix(c, vec3(.002), smoothstep(.0045, .0035, dv) * on);
  // pulses
  float glow = exp(-d * 330.) + .35 * exp(-d * 95.), lane = on * step(al, en + .004);
  float u = run * 1.7 - w * (.16 + .20 * h) + h * 31., fi = mod(floor(u), 211.), ff = fract(u);
  float pu = step(h2(vec2(fi, id + 90.)), .40 + heat * .34) * exp(-(1. - ff) * 9.) * smoothstep(1., .985, ff);
  float fade = smoothstep(.28, .5, al) * mix(.6, 1., C);
  c += gold * lane * glow * pu * 1.5 * fade;
  float pk = pkt(run, uO0, h3) + pkt(run, uO1, h3), ov = ovl(run, uI0, h3) + ovl(run, uI1, h3);
  c += mix(gold, vec3(1., .97, .88), .25 + .5 * smoothstep(.004, .001, d)) * lane * (glow + .25 * exp(-d * 45.)) * pk * 1.7;
  c += mix(RED, vec3(1., .5, .25), .35 * ov) * lane * glow * ov * 1.7 * smoothstep(.40, .62, al) * (.65 + .35 * vn(vec2(run * 30. - t * 9., id)));
  c += gold * exp(-sq((dv - .014) / .010)) * on * (pu + pk * .8) * .8;
  // small parts standing on the board
  vec2 g = P * vec2(3.0, 3.7) + vec2(.5, .15), ci = floor(g); float hc = h2(ci + 21.); vec2 cc = (ci + .5 - vec2(.5, .15)) / vec2(3.0, 3.7);
  if (hc > .42 && max(abs(cc.x), abs(cc.y) * 1.05) > .47) {
    vec2 v = P - cc, hs = hc > .72 ? vec2(.080, .050) : hc > .57 ? vec2(.045, .060) : vec2(.028, .028);
    float sh = box(v - vec2(.012, .016), hs, .006); c *= 1. - .72 * smoothstep(.030, -.01, sh);
    float py = abs(fract(v.x / .0155) - .5), pin = smoothstep(.30, .22, py) * step(abs(v.x), hs.x - .006) * step(abs(v.y), hs.y + .013) * step(hs.y - .004, abs(v.y));
    if (hc > .57) c = mix(c, vec3(.34, .32, .28) * (.35 + .8 * sheen), pin);
    vec2 v2 = v + vec2(.004, .007); float bd = box(v2, hs, .004), sd = box(v, hs, .004);
    c = mix(c, vec3(.004, .006, .008), smoothstep(.002, -.001, min(sd, bd)));
    vec3 top = hc > .57 ? vec3(.016, .020, .024) * (1. + sheen * 1.8) : mix(vec3(.10, .085, .06), vec3(.16, .15, .13), sheen) * smoothstep(.030, .020, length(v2));
    top += vec3(.10, .12, .13) * smoothstep(.004, .0, abs(bd + .0025)) * (.35 + sheen) * step(v2.x + v2.y, .02);
    c = mix(c, top, smoothstep(.001, -.001, bd));
    float led = length(v2 - hs * vec2(-.72, -.62)); vec3 lc = mix(mix(uAc, vec3(.3, 1., .6), .7), RED, max(uX.y, min(li, 1.)));
    c += lc * (exp(-led * 420.) * 1.3 + exp(-led * 60.) * .22) * (.45 + .3 * sin(t * (.6 + hc) + hc * 40.) + uX.x * .9 + uX.y * .5 + li * .5);
  }
  // the big chip the game board stands on
  float bc = box(P, vec2(.300), .012); c *= 1. - .6 * smoothstep(.05, .0, bc);
  vec3 chip = vec3(.010, .012, .016) * (1. + sheen); chip += uAc * smoothstep(.006, .0, abs(bc + .022)) * (.10 + uX.x * .8 + uX.w * .9 + heat * .25) + uAc * exp(-sq((bc + .022) * 30.)) * (uX.x * .22 + uX.w * .3 + uX.z * .10);
  chip += vec3(.09, .10, .11) * smoothstep(.003, .0, abs(bc + .003));
  c = mix(c, chip, smoothstep(.001, -.001, bc));
  c += uAc * exp(-max(bc, 0.) * 9.) * step(0., bc) * (.018 + uL.y * .06 + uX.w * .12 + heat * .03);
  if (li > .02) c += vec3(1., .62, .34) * (spark(P, uI0) + spark(P, uI1)) * 1.5 * C + RED * (inw(length(q)) * .13 + li * .035 * C);
  return c * mix(.45, 1., C) * mix(.45, 1.15, smoothstep(-.55, .35, q.y));
}`
});
