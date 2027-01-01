// Grid flowing to a horizon with a low sun (Dizgi "Izgara")
TSkinLive.add({
  id: 'ufuk', warp: [1.4,3.2,0],
  glsl: `
const float hz = .52;
float n1(float x, float s) { float i = floor(x), f = x - i; return mix(h2(vec2(i, s)), h2(vec2(i + 1., s)), f * f * (3. - 2. * f)); }
float roll(float D, vec4 e) { float x = e.x / .85, f = .50 * x * x; return env(e, 1.1) * exp(-sq((D - f) / (.012 + (.05 + .05 * e.y) * x))) * step(x, 1.4); }
float run(float D, vec4 e) { float x = 1. - e.x / .55, f = .50 * x * x; return x < 0. ? 0. : e.y * smoothstep(0., .08, e.x) * exp(-sq((D - f) / (.008 + (.03 + .05 * e.y) * x))); }
float flare(vec4 e) { float a = e.x - .42; return a < 0. ? 0. : e.y * smoothstep(0., .14, a) * exp(-a / .55); }
vec3 scene(vec2 p, vec2 q, float C) {
  float px = 1.2 / uR.y, t = uT, heat = min(1., uL.z + uX.w), li = min(uL.x, 1.2), er = min(li, 1.), D = p.y - hz, H = abs(D), fl = flare(uO0) + flare(uO1), sd = smoothstep(.12, .85, abs(p.x));
  vec3 ac = mix(uAc, RED, er * .75), hot = mix(ac, vec3(1., .86, .66), .45), c;
  vec2 S = vec2(-.575, hz - .115); float hr = D < 0. ? H : H * 1.25, g = exp(-hr * 5.5);
  // the sky: night above, the glow of the sun along the horizon
  vec3 sky = mix(vec3(.020, .024, .070), mix(vec3(.105, .060, .190), ac * .42, .30), smoothstep(.52, .06, hr));
  sky += ac * (g * (.24 + .10 * heat) + exp(-hr * 24.) * (.20 + .2 * heat + fl * .35));
  if (D < 0.) {
    c = sky; vec2 o = p - S; float r = length(o);
    c += ac * (exp(-max(r - .15, 0.) * 6.5) * .34 + exp(-r * 2.1) * .10);
    vec2 v = p * 24., id = floor(v); float h = h2(id);
    if (h > .80) c += mix(vec3(.75, .85, 1.), hot, h2(id + 8.)) * smoothstep(.085, 0., length(fract(v) - .25 - .5 * vec2(h2(id + 3.), h2(id + 5.)))) * (.40 + .2 * sin(t * .8 + h * 90.)) * smoothstep(.40, .05, p.y);
    float cl = fb2(vec2(p.x * 1.5 - t * .006, p.y * 13. + p.x)), cm = smoothstep(.46, .74, cl) * smoothstep(.02, .16, p.y) * smoothstep(0., .05, H);
    float m = smoothstep(px, -px, r - .15); c = mix(c, mix(mix(ac, vec3(1., .20, .36), .35) * .86, vec3(1., .82, .52), smoothstep(.12, -.15, o.y)) * .92, m);
    c = mix(c, mix(vec3(.085, .050, .140), ac * .62, smoothstep(.35, .0, H) * (.4 + .6 * exp(-r * 2.5))), cm * (.62 + .2 * m));
    // damage: red haze; attacks: soft pillars of light where they reach the horizon
    c += RED * li * sd * (.03 + .20 * pow(p.y / hz, 3.)) * (.55 + .7 * cl);
    if (fl > .01) { float b = n1(p.x * 17., 3.); c += mix(uAc, vec3(1.), .35) * fl * b * b * b * smoothstep(.15, .6, abs(p.x)) * exp(-H * (8. - 4. * min(fl, 1.))) * 1.1; }
    // two ranges on the horizon
    float s = smoothstep(.12, .9, abs(p.x)) * (p.x < 0. ? .55 : 1.), a = 1. - abs(2. * n1(p.x * 4.3 + 2.2, 1.) - 1.), y1 = H - s * (.045 + .150 * a) - .022 * s * n1(p.x * 21., 2.), y2 = H - s * (.018 + .070 * n1(p.x * 7. + 4., 5.)) - .010 * n1(p.x * 37., 6.);
    if (y1 < px) { float f = n1(p.x * 30. - y1 * 46., 7.); c = mix(c, mix(vec3(.075, .048, .130) + ac * .22 * f * smoothstep(-.10, 0., y1), sky * .9, smoothstep(.10, 0., H) * .75) + ac * .30 * exp(y1 * 130.), smoothstep(px, -px, y1)); }
    c = mix(c, vec3(.022, .018, .048) + ac * .16 * exp(y2 * 170.), smoothstep(px, -px, y2));
  } else {
    // a polished floor that mirrors the sky, with lines of light
    float ri = roll(D, uI0) + roll(D, uI1), ro = run(D, uO0) + run(D, uO1);
    float z = .16 / (D + .004) * (1. - ri * .16), gx = p.x * z * 5., gy = z * 2.6 + (t + uW) * .30;
    float ax = .5 - abs(fract(gx) - .5), ay = .5 - abs(fract(gy) - .5), wx = clamp(z * .010, .012, .5), wy = clamp(z * z * .018, .016, .5);
    float ln = max(smoothstep(wx, 0., ax) , smoothstep(wy, 0., ay)), halo = exp(-ax * 11. / (1. + z * .3)) + exp(-ay * 9. / (1. + z * z * .3)), near = smoothstep(.004, .075, D), fa = smoothstep(0., .22, D);
    c = sky * vec3(.42, .42, .50) * smoothstep(.62, .0, D) + vec3(.012, .013, .030);
    c += hot * exp(-sq((p.x - S.x * (1. + D * .5)) / (.055 + D * .34))) * exp(-D * 4.2) * .55 * (.75 + .25 * sin(gy * 6.283));
    c += ac * (ln * (.42 + heat * .30 + li * .18) + halo * .075 * (1. + heat)) * fa * mix(.55, 1.15, sd);
    c += RED * ri * (.13 + ln * .8 * near) + mix(uAc, vec3(1.), .5) * ro * (.08 + ln * .9 * near + halo * .10);
  }
  c += hot * exp(-H * 210.) * (.30 + fl * .4);
  return c * mix(.42, 1., C);
}`
});
