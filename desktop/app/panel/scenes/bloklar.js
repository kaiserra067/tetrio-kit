// Huge soft-lit pieces of four cubes tumbling past at both sides
TSkinLive.add({
  id: 'bloklar', name: 'Falling blocks', group: 'Arcade', color: '#9a7dff', warp: [1.2, 5, 0.6],
  desc: 'Giant blocks tumble slowly in the dark. Attacks fling them outward, damage pushes grey rows up from below and a cleared line dissolves a block.',
  glsl: `
// place of cube k (0..3) in piece ty (0..6)
vec2 cell(float ty, float k) {
  if (ty < .5) return vec2(k - 1.5, 0.);
  if (ty < 1.5) return vec2(mod(k, 2.) - .5, floor(k * .5) - .5);
  if (ty < 4.5) return k < 2.5 ? vec2(k - 1., -.25) : vec2(ty < 2.5 ? 0. : ty < 3.5 ? 1. : -1., .75);
  float s = ty < 5.5 ? 1. : -1.; return vec2((k < .5 ? -1. : k > 2.5 ? 1. : 0.) * s, k < 1.5 ? -.5 : .5);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW, li = min(uL.x, 1.2), heat = uL.z, sd = q.x > 0. ? 1. : -1.;
  // room: light falls from the top corners
  float beam = exp(-sq((abs(q.x) - .62 - (q.y + .5) * .10) * 3.2)) * exp(-(q.y + .5) * 1.5);
  vec3 c = vec3(.010, .010, .022) + uAc * (.26 + heat * .10 + uL.y * .10) * beam + uAc * .06 * smoothstep(-.1, .6, q.y) * C;
  c *= .8 + .4 * fb2(q * 2.4 + vec2(t * .02, -t * .015));
  c += mix(uAc, vec3(1.), .4) * outw(length(q)) * .12 + uAc * uX.w * .10 * C;
  vec2 g = q * 19. + vec2(sin(t * .05) * 2., -w * .22); vec2 gi = floor(g); gi.y = mod(gi.y, 311.); float gh = h2(gi);
  if (gh > .88) c += mix(uAc, vec3(1.), .5) * smoothstep(.09, .0, length(fract(g) - .3 - .4 * vec2(h2(gi + 3.), h2(gi + 6.)))) * (.25 + .2 * sin(t + gh * 60.)) * C;
  for (int i = 0; i < 8; i++) {
    float fi = float(i), sg = mod(fi, 2.) < .5 ? -1. : 1.; if (sg != sd) continue;
    float pr = floor(fi * .5), h = fract(fi * .618 + .13), near = pr / 3., S = mix(.040, .150, near * near * .5 + near * .5);
    float R = S * 2.45, fly = uL.y * (.10 + .16 * near);
    float cy = fract(w * (.0045 + .006 * near) * (1. + .3 * h) + h + pr * .29) , y = mix(-.5 - R, .5 + R, cy);
    float x = sg * (mix(.50, .76, near) + (h - .5) * mix(.36, .10, near) + .02 * sin(t * .13 + fi) + fly);
    vec2 v = q - vec2(x, y); if (dot(v, v) > R * R) continue;
    // ray through the turning piece
    float a = w * (.10 + .05 * h) * sg + fi * 2.1, b = .55 * sin(t * .11 + fi * 1.7) + .35, e = .55 * sin(t * .083 + fi) ;
    vec3 ro = vec3(v / S, -6.), rd = normalize(vec3(q * .35, 1.)); ro.xy -= q * .35 * 6.;
    mat2 A = rot(a), B = rot(b), E = rot(e);
    ro.yz = B * ro.yz; rd.yz = B * rd.yz; ro.xz = E * ro.xz; rd.xz = E * rd.xz; ro.xy = A * ro.xy; rd.xy = A * rd.xy;
    vec3 m = 1. / (rd + vec3(1e-4)), hs = vec3(.485); float best = 1e3; vec3 nn = vec3(0.), hp = vec3(0.); float ty = mod(fi * 3. + 2., 7.);
    for (int k = 0; k < 4; k++) {
      vec3 o = ro - vec3(cell(ty, float(k)), 0.), n = m * o, kk = abs(m) * hs, t1 = -n - kk, t2 = -n + kk;
      float tn = max(max(t1.x, t1.y), t1.z), tf = min(min(t2.x, t2.y), t2.z);
      if (tn < tf && tn < best) { best = tn; nn = -sign(rd) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz); hp = o + rd * tn; }
    }
    if (best > 99.) continue;
    // rounded edges: bend the normal towards the nearest edge
    vec3 ab = abs(hp) * (1. - abs(nn)), sgp = sign(hp); vec3 bev = smoothstep(.36, .485, ab); vec3 N = normalize(nn + sgp * bev * .75);
    float rimf = max(bev.x, max(bev.y, bev.z)), inset = smoothstep(.30, .27, max(ab.x, max(ab.y, ab.z)));
    N.xy = N.xy * A; N.xz = N.xz * E; N.yz = N.yz * B;
    // a cleared line, or an all clear, eats the piece away
    float eat = max(near > .3 && near < .9 ? uX.x * 1.25 : 0., uX.w * (.7 + .5 * h)), dn = h2(floor(hp.xy * 7. + 30.) + floor(hp.z * 7.) * 13.), left = dn - eat; if (left < 0.) { c += uAc * .02; continue; }
    vec3 base = mix(uAc, pr < .5 ? vec3(.25, .45, 1.) : pr < 1.5 ? vec3(.10, .75, .85) : pr < 2.5 ? vec3(1., .42, .55) : vec3(.55, .35, 1.), sg > 0. ? .75 : .30);
    if (pr > 2.5) base = sg > 0. ? mix(uAc, vec3(1., .55, .22), .75) : mix(uAc, vec3(.12, .62, .85), .55);
    vec3 L = normalize(vec3(-sd * .25, -.85, -.55)); float df = max(dot(N, L), 0.), rl = pow(1. - max(-N.z, 0.), 2.), under = max(N.y, 0.);
    vec3 s = base * (.085 + .80 * df * df + .14 * df + .10 * max(dot(N, normalize(vec3(sd * .8, .1, -.45))), 0.)) * (1. - .25 * inset) + vec3(1.) * pow(df, 14.) * .22 + mix(base, vec3(1.), .3) * rl * rimf * .20 + base * under * .10;
    s = mix(s, s * vec3(1.2, .45, .45) + RED * under * .35, min(li, 1.) * .7);
    s += mix(uAc, vec3(1.), .5) * smoothstep(.10, .0, left) * min(eat * 3., 1.) * .9;
    c = mix(c, s, mix(.55, 1., near) * smoothstep(0., .15, best));
  }
  // garbage rows pushed up from below
  float up = min(li * .20 + uX.y * .045, .26), cs = .052, yr = (p.y - 1. + up) / cs;
  if (yr > 0. && up > .001) {
    vec2 ci = vec2(floor(p.x / cs), floor(yr)), f = vec2(fract(p.x / cs), fract(yr)) - .5; float hh = h2(ci + 40.);
    float bx = max(abs(f.x), abs(f.y));
    if (hh > .13) { float ed = smoothstep(.34, .46, bx), tl = dot(f, vec2(-.6, -.8)); vec3 s = vec3(.16, .165, .185) * (.75 + .4 * h2(ci + 8.)) * (1. + ed * tl * 2.6) * smoothstep(.5, .47, bx); s += RED * exp(-yr * 1.1) * .30 * min(li * 2., 1.) * (.5 + ed); c = mix(c, s, smoothstep(0., .02, up)); }
    else c *= .35;
  } else c += RED * exp(yr * 1.3) * smoothstep(0., .05, up) * .22;
  c += uAc * uX.z * .12 * exp((p.y - 1.) * 14.) + RED * (inw(length(q)) * .16);
  return c * mix(.35, 1., C);
}`
});
