// Pandas having a night snack in the bamboo grove
TSkinLive.add({
  id: 'pandalar', name: 'Panda grove', group: 'Cute', color: '#a8e8a0', warp: [0.3, 0.8, 0.3],
  desc: 'Round pandas munch bamboo in the moonlight. Attacks make them bounce and the grove sway, damage makes them duck and sulk, combos wake the fireflies.',
  glsl: `
float fl(float d) { return smoothstep(.0022, -.0022, d); }
float el(vec2 v, vec2 r) { return (length(v / r) - 1.) * min(r.x, r.y); }
// closed eye: a happy arch
float arc(vec2 z, float r, float w) { return max(abs(length(z) - r) - w, z.y); }
float smn(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// one row of bamboo: stalks with joints, leaves at the joints; a = cover
vec4 bamboo(vec2 p, float n, float sd, vec3 lo, vec3 hi, float sw, float w0) {
  float u = 1. - p.y, bend = sw * u * u, x = (p.x - bend) * n + sd, k = floor(x), h = h2(vec2(k, sd)), dx = (fract(x) - .5 - (h - .5) * .5) / n - (h - .5) * .10 * (p.y - .5);
  float wd = w0 * (.75 + .5 * h), y = p.y * (5. + 2. * h) + h * 9., j = fract(y), jt = min(j, 1. - j), a = 0.; vec3 c = lo;
  if (h > .22 && abs(k + .5 - sd) / n > .24) {
    float e = dx / wd; a = fl(abs(dx) - wd * (1. + .16 * smoothstep(.06, .0, jt)));
    c = mix(lo, hi, smoothstep(1., -.8, e) * (.55 + .45 * j)) * (1. - .55 * smoothstep(.035, .015, jt)) + hi * .35 * smoothstep(.07, .045, abs(jt - .055));
    // two leaves at some joints
    float jn = floor(y + .5), hj = h2(vec2(k * 3. + sd, jn)); if (hj > .45) {
      float s = hj > .72 ? 1. : -1., yy = (y - jn) / (5. + 2. * h); vec2 v = vec2(dx * s - wd, yy); 
      for (int i = 0; i < 2; i++) { vec2 z = rot(i == 0 ? .45 : -.15) * v; float L = (i == 0 ? .070 : .052) * min(1., .35 + w0 * 40.), g = clamp(z.x / L, 0., 1.), t = abs(z.y - .10 * z.x) - .0095 * min(1., .35 + w0 * 40.) * sin(3.1416 * sqrt(g)) * step(0., z.x) * step(z.x, L); float m = fl(t + .001) * step(.0005, g) * step(g, .999); c = mix(c, mix(lo, hi, .35 + .65 * g), m); a = max(a, m); }
    }
  }
  return vec4(c, a);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, T = uT + uW, er = min(uL.x, 1.), at = min(uL.y, 1.), hot = min(1., uL.z + uX.w), ax = abs(p.x), sg = p.x < 0. ? -1. : 1., r0 = length(q), gu = outw(r0), gx = outw(ax + .1);
  vec3 mc = mix(vec3(.96, .97, .84), vec3(1., .52, .44), er * .7), air = mix(vec3(.16, .32, .33), vec3(.34, .17, .20), er * .6);
  vec2 M = p - vec2(.36, .17); float mr = length(M);
  vec3 c = mix(vec3(.028, .060, .110), air, smoothstep(-.1, .80, p.y)) + mc * (exp(-mr * 3.2) * .20 + exp(-max(mr - .085, 0.) * 16.) * .22);
  c = mix(c, mc * (.88 - .12 * smoothstep(.4, .6, vn(M * 26.))), fl(mr - .085));
  float gy = .86 - .055 * smoothstep(.15, .85, ax) - .008 * sin(p.x * 11.), sw = .03 * sin(t * .35 + p.y) + sg * (gx * .08 + at * .035) - sg * er * .07;
  // grove, far to near, with mist between
  if (p.y < gy + .01) {
    vec4 b = bamboo(p, 17., 3., air * .62, air * .95 + mc * .05, sw * .5, .0052); c = mix(c, b.rgb, b.a * .75);
    c = mix(c, air * 1.05, .30 * smoothstep(.25, .85, p.y));
    b = bamboo(p, 9.5, 11., vec3(.035, .115, .095), vec3(.20, .42, .24), sw * .8, .0095); c = mix(c, b.rgb * mix(vec3(1.), vec3(1.15, .7, .6), er), b.a);
    c += air * .35 * exp(-sq((p.y - .80) * 8.)) * (.5 + .8 * vn(vec2(p.x * 3. - t * .04, p.y * 8.)));
    b = bamboo(p, 4.6, 5., vec3(.030, .110, .070), vec3(.36, .62, .26), sw, .0165); c = mix(c, b.rgb * mix(vec3(1.), vec3(1.15, .7, .6), er), b.a * smoothstep(.40, .55, ax));
  }
  // mossy ground with blades of grass
  { float bl = vn(vec2(p.x * 95., 1.)) * .020 * smoothstep(.2, .5, ax), D = p.y - gy + bl; if (D > -.002) { vec3 g = mix(vec3(.15, .30, .17), vec3(.030, .075, .075), smoothstep(0., .13, D)) * (.8 + .4 * vn(p * vec2(40., 90.))) + mc * .13 * smoothstep(.014, 0., D);
    vec2 u = p * vec2(17., 21.), id = floor(u), v = fract(u) - .5; float h = h2(id); if (h > .74 && D > .02) { v += (vec2(fract(h * 71.), fract(h * 37.)) - .5) * .3; float a = atan(v.y, v.x), L = length(v); g = mix(g, mix(vec3(.80, .84, .95), vec3(.95, .70, .80), step(.87, h)) * .72, smoothstep(.05, -.02, L - .13 - .05 * cos(a * 5. + h * 9.))); g = mix(g, vec3(1., .85, .45) * .85, smoothstep(.08, .04, L)); } c = mix(c, g * mix(vec3(1.), vec3(1.2, .65, .6), er), fl(-D)); } }
  // pandas
  for (int i = 0; i < 4; i++) {
    float f = float(i), s = mod(f, 2.) < .5 ? -1. : 1., big = step(f, 1.5), sz = big > .5 ? .098 : .058, ph = f * 1.9, hop = abs(sin(T * 2.2 + ph)) * at * .055 * (1. - er);
    vec2 o = vec2(s * (big > .5 ? .655 : .445 + .01 * f), big > .5 ? .905 : .925), z = (p - o) / sz; z.x *= s; // both sides look inwards
    if (abs(z.x) > 2. || z.y > .6 || z.y < -4.) continue;
    c *= 1. - .5 * smoothstep(1.5, .5, length(vec2(z.x * .95, z.y * 3.4)));
    z.y += hop / sz; float br = .025 * sin(t * 1.1 + ph), duck = er * .30; z.y = z.y / (1. + br - duck * .5); z.x /= 1. - br + duck * .25;
    if (z.y > .35) continue;
    float chew = .5 + .5 * sin(t * 4.2 + ph), eat = smoothstep(-.3, .3, sin(t * .37 + ph)) * (1. - er), tilt = .07 * sin(t * .6 + ph) + er * .06;
    vec3 wh = vec3(.96, .95, .93), bk = vec3(.125, .120, .175); float lt = smoothstep(1.3, -1.2, z.x * s * -1. + z.y + 1.4);
    // body, belly, feet
    float d = el(z - vec2(0., -.72), vec2(.98, .82)); vec3 k = mix(wh, vec3(.60, .64, .78), smoothstep(-1.3, .1, z.y)); k = mix(k, bk, fl((abs(z.y + 1.22 + .10 * z.x * z.x) - .27) * sz));
    c = mix(c, k * .88, fl(d * sz));
    vec2 v = vec2(abs(z.x) - .60, z.y + .24); d = el(v, vec2(.36, .34)); c = mix(c, bk * (1.15 + .8 * smoothstep(-.1, .5, length(v + vec2(.12, .16)))), fl(d * sz));
    float pad = min(el(v - vec2(0., .06), vec2(.17, .13)), min(length(v - vec2(0., -.17)) - .058, length(vec2(abs(v.x) - .15, v.y + .10)) - .055)); c = mix(c, vec3(.95, .62, .66) * .82, fl(pad * sz));
    // head
    vec2 h = rot(tilt) * (z - vec2(.02, -2.02 + duck * .7)), e = vec2(abs(h.x), h.y);
    d = length(e - vec2(.78, -.62 + er * .10)) - .31; c = mix(c, mix(bk, vec3(.42, .28, .36), smoothstep(.20, .14, length(e - vec2(.76, -.58 + er * .10)))), fl(d * sz));
    float ck = .05 * chew * eat; d = smn(el(h, vec2(1.02, .84)), el(e - vec2(.52, .24), vec2(.52 + ck, .46)), .3);
    if (d * sz < .004) {
      k = mix(wh, vec3(.66, .69, .84), smoothstep(-.25, 1., h.y * .8 + .25 * length(h))) + mc * .10 * smoothstep(-.16, .0, d) * smoothstep(.2, -.6, h.y);
      k = mix(k, vec3(1., .56, .62), .62 * exp(-sq(length((e - vec2(.70, .33)) * vec2(1., 1.35)) / .17)));
      vec2 pt = rot(.55) * (e - vec2(.41, .02)); k = mix(k, bk * 1.25, fl(el(pt, vec2(.27, .335)) * sz));
      float bli = max(smoothstep(.985, .995, sin(t * .7 + f * 2.3)), 0.); vec2 y = e - vec2(.385, .0), g = h - vec2(sign(h.x) * .385, 0.);
      vec2 yy = y;
      k = mix(k, vec3(.025, .02, .04), fl((length(yy) - .195) * sz) * (1. - bli)); k = mix(k, wh, fl(arc(y - vec2(0., .06), .12, .026) * sz) * bli); k = mix(k, vec3(.42, .26, .16), smoothstep(.17, .08, length(yy - vec2(0., .07))) * .55 * (1. - bli));
      k = mix(k, vec3(1.), (fl((length(g - vec2(.055, -.065)) - .070) * sz) + fl((length(g - vec2(-.07, .075)) - .034) * sz) * .85) * (1. - bli));
      if (er > .02) k = mix(k, wh * .95, smoothstep(.0, .05, -(y.y + .13 + (y.x) * .55)) * fl((length(y) - .22) * sz) * smoothstep(0., .4, er)); // sulky lids
      k = mix(k, bk * .7, fl(el(h - vec2(0., .21), vec2(.115, .075)) * sz)); k = mix(k, vec3(1.), .5 * smoothstep(.04, .015, length(h - vec2(-.03, .185))));
      vec2 m = vec2(abs(h.x) - .085, h.y - .315); float mo = abs(length(m) - .085) - .020; mo = max(mo, er > .3 ? m.y - .02 : -m.y);
      if (er > .3) mo = abs(length(h - vec2(0., .47)) - .11) - .022, mo = max(mo, h.y - .43);
      k = mix(k, bk * .8, fl(mo * sz)); float om = el(h - vec2(0., .42), vec2(.075, .025 + .055 * chew)); k = mix(k, vec3(.62, .20, .26), fl(om * sz) * eat);
      c = mix(c, k * .90, fl(d * sz));
    }
    // a bamboo stick, held in both paws and lifted to the mouth
    vec2 st = rot(-.95 + .10 * eat) * (z - mix(vec2(.42, -1.02), vec2(.34, -1.20), eat) - vec2(.0, .02 * chew * eat)); float ss = max(abs(st.x) - .070, abs(st.y + .10) - .60);
    vec3 gr = mix(vec3(.38, .66, .28), vec3(.62, .86, .42), smoothstep(.07, -.05, st.x)) * (1. - .45 * smoothstep(.035, .012, abs(fract(st.y * 2.4 + .2) - .5)));
    c = mix(c, gr * .92, fl(ss * sz));
    vec2 lf = rot(.7) * (st - vec2(.05, .42)); lf.x -= .30; c = mix(c, vec3(.42, .74, .34), fl(max(abs(lf.y) - .10 * (1. - sq(lf.x / .32)), abs(lf.x) - .32) * sz));
    // arms
    vec2 a1 = z - mix(vec2(.52, -.98), vec2(.42, -1.24), eat), a2 = z - mix(vec2(-.10, -.92), vec2(-.02, -1.05), eat);
    d = min(el(rot(.5) * a1, vec2(.40, .23)), el(rot(-.35) * (a2 + vec2(.28, .0)), vec2(.46, .22))); c = mix(c, bk * (1.05 + .9 * smoothstep(-.10, .0, d)), fl(d * sz));
  }
  // fireflies
  for (int i = 0; i < 2; i++) {
    float f = float(i), s = 6.5 + f * 3.5; vec2 g = p * s + f * 13. + vec2(sin(t * .13 + p.y * 3.) * .2, T * .05), I = floor(g); float k = h2(I + f * 7.), on = smoothstep(.26 + hot * .45, .18 + hot * .40, k); if (on <= 0.) continue;
    vec2 o = .5 + .26 * vec2(sin(t * (.21 + k * .3) + k * 60.), cos(t * (.17 + k * .4) + k * 90.)); float dc = length(fract(g) - o), d = dc / s;
    c += mix(uAc, vec3(1., .92, .5), .5) * (exp(-d * 380.) * 1.3 + exp(-d * 55.) * .30 * smoothstep(.23, .02, dc)) * on * (.3 + .7 * smoothstep(.1, .9, .5 + .5 * sin(t * (.5 + k) + k * 140.))) * smoothstep(.12, .3, p.y);
  }
  // leaves on an all clear
  if (uX.w > .01) { float k = floor(p.x * 7.), hk = h2(vec2(k, 6.)); vec2 g = vec2(p.x * 7., p.y * 6. - T * (.35 + .3 * hk) + hk * 11.), id = floor(g); float h = h2(id + 2.); vec2 z = rot(t * .5 + h * 30.) * (fract(g) - .5 - .24 * vec2(sin(t * .8 + h * 40.), 0.)); c = mix(c, vec3(.55, .85, .42), smoothstep(.02, -.02, abs(z.y) - .055 * (1. - sq(z.x / .20))) * step(abs(z.x), .20) * smoothstep(h, h + .1, uX.w * .6)); }
  c += (uAc * gu * .10 + RED * inw(r0) * .15) * C;
  return c * mix(.30, .92, C);
}`
});
