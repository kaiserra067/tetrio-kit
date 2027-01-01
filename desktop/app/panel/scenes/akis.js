// Ribbons of silk light that wander slowly (Dizgi "Akis")
TSkinLive.add({
  id: 'akis', warp: [1.2,5,1.5],
  glsl: `
vec3 scene(vec2 p, vec2 q, float C) {
  float r0 = length(q), wi = inw(r0), wo = outw(r0), heat = uL.z, t = uT + uW, ax = abs(p.x), li = min(uL.x, 1.2), side = smoothstep(.2, .95, r0);
  vec2 n = q / max(r0, .05); p += n * (wi * .07 - wo * .08);
  vec3 ac = mix(uAc, RED, min(li * side * 1.2, 1.)), deep = mix(vec3(.10, .13, .36), ac, .22), pale = mix(ac, vec3(1., .90, .80), .55);
  // night with a slow breath of colour in it
  float fog = fb2(p * vec2(1.5, 2.3) + vec2(t * .018, -t * .012));
  vec3 c = mix(vec3(.010, .012, .030), vec3(.030, .036, .082), smoothstep(.15, .9, fog)) + ac * .10 * fog * fog * smoothstep(.25, 1., p.y) + deep * .10 * exp(-sq((p.y - .5) * 2.6));
  // far to near: each ribbon is a sheet that turns on itself, so it is broad, then thin, then shows its other face
  for (int i = 0; i < 6; i++) {
    float f = float(i), k = f / 5., x = p.x * (1.25 - k * .35) + f * 1.37, s1 = sin(x * 1.9 + t * (.050 + .012 * k)), s2 = sin(x * 3.7 - t * .037 + f * 2.2);
    float y = p.y - (.17 + k * .66 + .115 * s1 + .045 * s2 + .10 * (p.x) * (mod(f, 2.) - .5));
    float tw = sin(x * 2.6 + t * .043 + s1 * .9 + f * 1.1), w = .016 + (.055 + .060 * k) * abs(tw), v = y / w;
    float glow = exp(-abs(y) * (13. - 5. * k)); vec3 rc = mix(deep, ac, .25 + .75 * k * (.6 + .4 * s2));
    c += rc * glow * (.030 + .045 * k) * (1. + li * side * 1.3 + wo * 3.);
    if (abs(v) > 1.05) continue;
    float e = v * clamp(tw * 4., -1., 1.) * .5 + .5, th = .5 + .5 * sin(e * 26. + s1 * 2.), px = .0022 / w;
    // sheen runs along the folds, the threads only show in it
    float sh = .5 + .5 * sin(x * 4.4 + e * 2.4 + s2 * 1.6 - t * .09), lit = pow(sh, 5.), rim = exp(-(1. - e) / (.05 + .0016 / w)) * smoothstep(0., .02, 1. - e);
    float m = smoothstep(1.02, 1. - px * 1.5, abs(v)) * smoothstep(0., .75, e);
    vec3 s = rc * (.10 + .34 * e * e + .62 * lit * e) * (.82 + .18 * th * lit) + pale * (rim * (.20 + .55 * lit) + lit * lit * .16 * e);
    s *= (.38 + .62 * k) * (.85 + heat * .55 + li * side * .9 + uL.y * .30 + wo * 2.2 + uX.w * .5);
    c = mix(c, c * .45, m * .75) + s * m;
  }
  c += RED * wi * .10 + mix(uAc, vec3(1.), .45) * wo * .04;
  return c * mix(.36, 1., C);
}`
});
