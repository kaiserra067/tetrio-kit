// Grid flowing to the horizon (Dizgi "Izgara")
TSkinLive.add({
  id: 'ufuk', warp: [1.4,3.2,0],
  glsl: `
const vec3 bg = vec3(.035, .043, .075);

float roll(float D, vec4 e) { float x = e.x / .85, f = .56 * x * x; return env(e, 1.1) * exp(-sq((D - f) / (.012 + (.05 + .05 * e.y) * x))) * step(x, 1.4); }
float run(float D, vec4 e) { float x = 1. - e.x / .55, f = .56 * x * x; return x < 0. ? 0. : e.y * smoothstep(0., .08, e.x) * exp(-sq((D - f) / (.008 + (.03 + .05 * e.y) * x))); }
float flare(vec4 e) { float a = e.x - .42; return a < 0. ? 0. : e.y * smoothstep(0., .14, a) * exp(-a / .55); }
vec3 scene(vec2 p, vec2 q, float C) {
  float hz = .46, y = p.y, t = uT, heat = uL.z, li = min(uL.x, 1.2);
  vec3 mid = bg * 2.5 + uAc * .015, c = mix(bg * .6, mid, y);
  float fl = flare(uO0) + flare(uO1), skyr = li * smoothstep(.1, .8, abs(p.x));
  if (y > hz) {
    float D = y - hz, ri = roll(D, uI0) + roll(D, uI1), ro = run(D, uO0) + run(D, uO1);
    float z = .16 / (D + .004) * (1. - ri * .16), gx = p.x * z * 5., gy = z * 2.6 + (t + uW) * .55;
    float ax = abs(fract(gx) - .5), ay = abs(fract(gy) - .5), wx = clamp(z * .012, .015, .5), wy = clamp(z * z * .022, .02, .5);
    float ln = max(smoothstep(.5 - wx, .5, ax), smoothstep(.5 - wy, .5, ay)), fade = smoothstep(0., .34, D), near = smoothstep(.004, .075, D);
    c += mix(uAc, RED, min(li + ri, 1.) * .8) * ln * fade * (.32 + heat * .4 + li * .25);
    c += RED * ri * (.16 + ln * .9 * near) + mix(uAc, vec3(1.), .5) * ro * (.12 + ln * 1.1 * near);
  } else {
    vec2 g = p * 22., id = floor(g); float h = h2(id);
    if (h > .86) { float d = length(fract(g) - vec2(h2(id + 3.), h2(id + 5.)) * .7 - .15); c += vec3(1. - smoothstep(0., .06, d)) * (.5 + .5 * sin(t + h * 90.)) * .8; }
    // sky answers: red haze on damage, vertical beams once the attack reaches the horizon
    c += RED * skyr * (.05 + .30 * pow(y / hz, 3.)) * (.6 + .6 * vn(vec2(p.x * 3. + t * .1, y * 5.)));
    float b = pow(vn(vec2(p.x * 26., floor(t * 0.) + 3.)), 3.) * smoothstep(.12, .5, abs(p.x));
    c += mix(uAc, vec3(1.), .35) * fl * b * exp(-(hz - y) * (7. - 4. * min(fl, 1.))) * 1.5;
  }
  float l = exp(-abs(y - hz) * 26.) * (.22 + heat * .25 + fl * .55) + exp(-abs(y - hz) * 7.) * (heat * .06 + li * .10);
  return (c + mix(uAc, RED, min(li, 1.) * .7) * l) * mix(.72, 1., C);
}`
});
