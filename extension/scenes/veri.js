// A corridor whose walls are columns of falling data cells, mirrored in the floor and the ceiling
TSkinLive.add({
  id: 'veri', name: 'Data tunnel', group: 'City and tech', color: '#7f9bff', warp: [1.6, 1.5, 0.3],
  desc: 'Columns of data fall along an endless corridor. Attacks tear a gap that runs outward, damage corrupts whole columns in red.',
  glsl: `
// a glyph: 2 x 3 blocks picked at random and mirrored, so every cell is an abstract sign
float glyph(vec2 f, vec2 id, float seed) {
  vec2 g = (f - vec2(.14, .12)) / vec2(.72, .76); if (g.x < 0. || g.x > 1. || g.y < 0. || g.y > 1.) return 0.;
  float mode = h2(id + seed + 5.); g.x = mode > .35 ? abs(g.x * 2. - 1.) : g.x;
  vec2 k = floor(g * vec2(2., 4.)), b = fract(g * vec2(2., 4.)); float on = step(.46, h2(k + id * 3.1 + seed));
  return on * smoothstep(.0, .14, b.y) * smoothstep(1., .86, b.y);
}
float gap(float x, vec4 e) { float hd = .20 + e.x * .95; return env(e, 1.) * exp(-sq((x - hd) / (.05 + .10 * e.y))); }
vec3 wall(vec2 q, float X, float lay, float w, float li, float heat) {
  float ax = max(abs(q.x), .05), z = X / ax, y = q.y * z, sd = q.x > 0. ? 0. : 40., mir = 1.;
  if (abs(y) > .46) { mir = y > 0. ? .34 * exp(-(y - .46) * 3.2) : .20 * exp((y + .46) * 4.); y = sign(y) * .92 - y; if (abs(y) > .46) return vec3(0.); y += (vn(vec2(z * 14., y * 3. + uT * .3)) - .5) * .02; }
  float g = gap(abs(q.x), uO0) + gap(abs(q.x), uO1), op = g * .34, ay = abs(y) - op;
  float zz = z * 13., col = floor(zz), h = h2(vec2(col + 9., sd + lay * 7.)), h1 = h2(vec2(col, sd + 60. + lay)); if (h < .12) return vec3(0.);
  float bad = smoothstep(.0, .25, li * .75 - h1) , tear = bad * (vn(vec2(floor(y * 24.), uT * 3. + col)) - .5) * .8;
  float lit = 0., K = 17.;
  if (ay < 0.) return mix(uAc, vec3(1.), .5) * g * .25 * exp(ay * 60.) * mir;
  float yy = (sign(y) * ay) * K + 40., row = floor(yy), v = .10 + .16 * h, ph = fract(row / 23. - w * v * .55 + h * 9.);
  float tr = exp(-(1. - ph) * (5.5 - 2.5 * heat)), hd = smoothstep(.955, .985, ph), cyc = floor(uT * .35 + h2(vec2(row, col)) * 9.);
  float far = smoothstep(1.5, 2.5, z), gl = mix(glyph(fract(vec2(zz + tear, yy)), vec2(col + sd, row), cyc), .30, far);
  vec3 cc = mix(mix(uAc, vec3(.25, .90, 1.), h1 * .8), vec3(.95, .98, 1.), hd * .85 + heat * tr * .4);
  cc = mix(cc, RED * 1.15 + vec3(0., .10, .06) * hd, bad);
  float br = tr * 1.05 + hd * .8 + .045 + bad * (.30 + .35 * vn(vec2(row * .7, uT * 5. + col))) + g * .9;
  float edge = exp(-ay * 34.) * min(g * 1.6, 1.);
  vec3 c = cc * gl * br + cc * tr * .10 + mix(uAc, vec3(1.), .6) * edge * (.35 + gl);
  return c * mir * exp(-max(z - .7, 0.) * .62);
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW, li = min(uL.x, 1.2), heat = uL.z, r = length(q);
  q += vec2(.014 * sin(t * .11), .010 * sin(t * .083));
  float ax = abs(q.x);
  vec3 c = vec3(.006, .008, .020) + uAc * .05 * exp(-r * 3.) ;
  // haze at the far end, then two walls, one behind the other
  c += wall(q, .98, 1., w * .8, li, heat) * .55;
  c += wall(q, .60, 0., w, li, heat) * 1.45;
  // the lines where walls meet floor and ceiling, and light rails
  float z = .60 / max(ax, .05), y = abs(q.y * z); vec3 ln = mix(uAc, RED, max(min(li, 1.) * .8, uX.y * .7));
  c += ln * smoothstep(.010 * z, .0, abs(y - .46)) * (.32 + uX.x * .8 + uX.w * .8 + heat * .2) * smoothstep(3.4, 1., z);
  c += ln * exp(-abs(y - .46) * 16.) * (.06 + uX.x * .16 + uX.w * .2);
  // frames of the corridor sliding past
  float fz = z * .9 + mod(w * .10, 1.), fr = abs(fract(fz) - .5);
  c *= 1. - .75 * smoothstep(.055, .035, fr) * step(y, .46); c += ln * smoothstep(.012, .0, abs(fr - .055)) * .16 * step(y, .46);
  c += uAc * outw(r) * .10 + RED * (inw(r) * .22 + li * .03 * C);
  return c * mix(.20, 1., C);
}`
});
