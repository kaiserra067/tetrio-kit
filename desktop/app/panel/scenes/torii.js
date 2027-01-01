// Live background "Thousand gates": a slow walk through red gates in fog, under a huge moon.
TSkinLive.add({
  id: 'torii', name: 'Thousand gates', group: 'Japan', color: '#ff5a2a', warp: [1.2, .5, .3],
  desc: 'A path of red gates in the fog under a huge moon. Attacks light the gates one after another into the distance, damage makes the lanterns flare red.',
  glsl: `
float lit1(float z, vec4 e) { return exp(-sq((z - .75 - e.x * 3.9) / .60)); }
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.5 / uR.y, hy = .60, dmg = min(1.1, uL.x), ax = abs(p.x), W = inw(length(q));
  float fog = fb2(vec2(p.x * 2.2 + uT * .022, p.y * 5. - uT * .008)) * .94, fog2 = vn(vec2(p.x * 3.5 - uT * .05, p.y * 9.));
  vec3 fc = mix(vec3(.185, .070, .120), vec3(.36, .030, .034), clamp(dmg * .42 + uX.y * .30, 0., 1.));
  // gates, near to far: what a gate hides is never computed
  float wk = uT * .035 + uW * .05, fr = fract(wk);
  vec3 lc = mix(mix(vec3(1., .50, .20), uAc, .35), vec3(1., .07, .04), min(1., dmg * 1.4 + uX.y * .5));
  vec3 c = vec3(0.); float Tr = 1., am, E0 = env(uO0, 1.25) * .8, E1 = env(uO1, 1.25) * .8;
  for (int i = 0; i < 7; i++) {
    if (Tr < .04) break;
    float n = float(i), z = .98 + (n - fr) * .56, k = .90 / z; if (z < .47) continue;
    vec2 g = (p - vec2(0., hy)) / k; float gx = abs(g.x), e = px / k; if (gx > 1.25) continue;
    float cut = smoothstep(1.25, 1.02, gx); bool wide = gx > .53 || g.y < -.41; float in1 = smoothstep(0., .8, 6. - n + fr) * smoothstep(.47, .75, z), haze = clamp(1.05 - exp(-(z - .55) * .36), 0., 1.);
    float L = uX.w * .35; if (uO0.y + uO1.y > 0.) L += E0 * lit1(z, uO0) + E1 * lit1(z, uO1);
    // fog in front of this gate
    am = clamp(.085 * cut * smoothstep(.35, .75, fog) + .16 * smoothstep(.10, .34, g.y) * fog2 * step(1., n) * cut, 0., 1.); c += Tr * am * fc * (.7 + .9 * fog2); Tr *= 1. - am;
    if (!wide) continue; // inside the gate there is only fog
    // a paper lantern on a pole beside each gate
    vec2 l = vec2(gx - .93, g.y + .10); float el = length(l * vec2(1.35, 1.)), hl = h2(vec2(n + floor(wk), g.x > 0. ? 1. : 2.)), pw = (.75 + .08 * sin(uT * (.8 + hl) + hl * 30.) + dmg * .45 + uX.x * .25) * in1 * (1. - haze * .72);
    c += Tr * lc * pw * cut * (.27 * exp(-el * 12.) + .07 * exp(-el * 4.) * smoothstep(.42, .60, gx)) * (1. + dmg * .15);
    if (abs(l.x) < .10 && abs(l.y) < .46) {
      am = smoothstep(e, -e, el - .072) * in1 * (1. - haze * .6); c += Tr * am * lc * (1.15 - el * 5.) * (.75 + .25 * smoothstep(.15, .30, abs(fract(l.y * 48.) - .5))) * min(1.3, pw + .2); Tr *= 1. - am;
      am = smoothstep(e, -e, max(abs(l.x) - .006, abs(l.y - .19) - .22)) * in1; c += Tr * am * mix(vec3(.02, .01, .014), fc, haze); Tr *= 1. - am;
    }
    float cx = .655 - .03 * g.y, dx = gx - cx, pil = max(abs(dx) - .038, max(-g.y - .69, g.y - .31));
    float by = g.y + .665 + .075 * gx * gx, top = max(abs(by) - .036, gx - .93 + by * .6), cap = max(abs(by + .045) - .014, gx - .97);
    float nu = max(abs(g.y + .47) - .024, gx - .77), tab = max(abs(g.x) - .045, abs(g.y + .565) - .07);
    float d = min(min(pil, tab), min(min(top, cap), nu));
    c += Tr * mix(uAc, vec3(1., .5, .2), .4) * L * .15 * exp(-abs(d) * 13.) * in1 * cut * mix(.3, 1., C);
    float a = smoothstep(e, -e, d) * in1;
    if (a > 0.) {
      float side = pil <= d + .001 ? sqrt(max(0., 1. - sq(dx / .038))) * .6 + .5 * smoothstep(.01, .038, g.x < 0. ? dx * -1. : dx) + .15 : .55 + .5 * smoothstep(.03, -.03, by);
      vec3 gc = vec3(.52, .062, .035) * side * (z < 2.4 ? .80 + .35 * vn(g * vec2(60., 9.)) : .97);
      if (cap <= d + .001 || (pil <= d + .001 && g.y > .20)) gc = vec3(.030, .014, .020) * (1. + side);
      if (tab <= d + .001) gc = vec3(.08, .03, .025);
      gc += lc * .24 * exp(-length(vec2(gx - .93, g.y + .10)) * 5.);
      gc = mix(gc, fc * (.8 + .5 * fog), haze) + mix(uAc, vec3(1., .55, .22), .4) * L * (.22 + .50 * side);
      c += Tr * a * gc; Tr *= 1. - a;
    }
  }
  if (Tr > .02) {
  vec3 k0 = c; c = mix(vec3(.022, .010, .036), fc * 1.25, smoothstep(-.1, hy, p.y));
  vec2 m = p - vec2(.43, .30); float r = length(m);
  vec3 mc = mix(vec3(1., .74, .56), vec3(1., .24, .16), clamp(uX.y * .8 + dmg * .35, 0., 1.));
  float cr = .45; if (r < .27) cr = fb2(m * 9. + 3.) * .94; mc *= (.50 + .42 * smoothstep(.30, .62, cr)) * (1. - .35 * smoothstep(.10, .27, r));
  if (p.y <= hy) {
  c = mix(c, mc * mix(.45, 1.12, C), smoothstep(px, -px, r - .255) * (1. - .34 * smoothstep(.40, .70, fog)) * (1. - .6 * smoothstep(.42, .60, p.y)));
  c += mix(vec3(.50, .19, .14), vec3(.6, .06, .05), dmg * .5) * exp(-max(0., r - .24) * 7.) * .42 * mix(.45, 1., C);
  // cedars, two rows
  if (ax > .10)  for (int i = 0; i < 2; i++) {
    float fi = float(i), sc = 13. - fi * 6., x = p.x * sc + fi * 3.3 + sin(p.y * 9.) * .03, id = floor(x), h = h2(vec2(id, fi + 5.));
    float top = .52 - (.05 + .24 * h * h + .13 * fi * h) * smoothstep(.10, .70, ax), y = (p.y - top) / (hy + .05 - top);
    float w = (.08 + .40 * y) * (.62 + .38 * abs(fract(y * (7. + h * 4.)) - .1)) ;
    float t = step(0., y) * smoothstep(.05, -.03, abs(fract(x) - .5 - (h - .5) * .2) - w);
    c = mix(c, mix(vec3(.012, .007, .017), fc, .62 - fi * .30 + .38 * y), t * smoothstep(hy + .015, hy - .10, p.y) * .92);
  }
  } else { // the ground: worn stone slabs
    float z = .27 / (p.y - hy + .012), walk = uT * .0217 + uW * .031; vec2 g = vec2(p.x * z * 3.4, z * 1.35 + walk * 6.);
    g.x += step(1., mod(g.y, 2.)) * .5; vec2 f = abs(fract(g) - .5); float jo = smoothstep(.50, .44, max(f.x, f.y)), st = h2(floor(g) + 3.);
    float path = smoothstep(.66, .60, ax * z * 1.05);
    vec3 gc = mix(vec3(.020, .012, .020) * (.6 + vn(p * vec2(60., 160.))), (vec3(.075, .045, .060) + .04 * st) * (.35 + .65 * jo), path);
    gc += mc * .16 * exp(-sq((p.x - .44 + (p.y - hy) * .5) / .22)) * (.4 + st) * path;
    c = mix(gc, fc * 1.25, exp(-(p.y - hy) * 7.5));
  }
  c = k0 + Tr * c;
  }
  c += RED * W * .12;
  return c * mix(.40, 1., C) * mix(1., .82, smoothstep(.75, 1., p.y));
}`
});
