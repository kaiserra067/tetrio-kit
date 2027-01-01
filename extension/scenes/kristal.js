// A kaleidoscope: space folded into mirrored facets, each bending the light its own way
TSkinLive.add({
  id: 'kristal', name: 'Kaleidoscope', group: 'Arcade', color: '#b06bff', warp: [0.8, 5, 0.5],
  desc: 'Crystal facets mirror each other around the board. Attacks turn the kaleidoscope a step, damage splits the crystal and an all clear makes it bloom.',
  glsl: `
// rgb of one crystal layer; a: how solid the facet is
vec4 gem(vec2 q, float turn, float seed, float w, float heat) {
  float r = length(q), a = atan(q.y, q.x) + turn; a = abs(mod(a, 1.0471976) - .5235988);
  vec2 z = r * vec2(cos(a), sin(a)) * 1.55; float d = z.y / 1.55, id = 1., k = .33, dm = 1.;
  z = z - vec2(.62 + .05 * sin(w * .06 + seed), .10);
  for (int i = 0; i < 5; i++) {
    float fi = float(i); z = rot(.78 + fi * .55 + seed + .22 * sin(w * (.050 + .013 * fi) + fi * 1.9 + seed * 3.)) * z;
    d = min(d, abs(z.x) / 1.55 * dm); id = id * 2. + step(0., z.x); z.x = abs(z.x) - k; k *= .60;
  }
  float h = h2(vec2(id, seed * 7. + 2.)), h1 = h2(vec2(id, seed * 5. + 60.)); vec2 n = vec2(h, h1) - .5;
  // light bent through the facet, a little differently for each colour
  float ph = dot(z, n * 3.) + h * .9 + r * .7 - w * .025; vec3 sp = .5 + .5 * cos(6.2832 * (ph + vec3(0., .06, .12)) + vec3(.2, 2.1, 4.2));
  vec3 pal = mix(uAc, vec3(.15, .85, 1.), smoothstep(.35, .95, sp.g)); pal = mix(pal, vec3(1., .30, .62), smoothstep(.6, 1., sp.r) * .8); pal = mix(pal, vec3(1., .82, .5), heat * .55 * h1);
  float gl = pow(max(.5 + .5 * sin(ph * 5. + h1 * 6.28 + w * .12), 0.), 5.), sh = (.05 + .45 * h * h) * (.35 + 1.3 * (.5 + .5 * sin(dot(z, n.yx) * 9. + h * 9.))) + .85 * gl;
  float px = .0016; vec3 ed = vec3(exp(-abs(d - .0022) / px), exp(-abs(d - .0008) / px), exp(-d / px));
  vec3 c = pal * sh * (.40 + .60 * smoothstep(.0, .05, d)) + (ed * .55 + pal * exp(-d * 95.) * .28) * (.35 + .65 * h1 + gl * .5);
  return vec4(c, .30 + .70 * step(.38, h1));
}
vec3 scene(vec2 p, vec2 q, float C) {
  float t = uT, w = t + uW, li = min(uL.x, 1.2), heat = uL.z, r = length(q), wi = inw(r), wo = outw(r);
  // damage: a crack runs in from both sides and the halves move apart
  float jag = (vn(vec2(q.x * 9., 3.)) - .5) * .20 + (vn(vec2(q.x * 31., 8.)) - .5) * .06, cr = q.y - jag, open = min(li, 1.1) * .075 * smoothstep(.30, .75, abs(q.x)), dc = abs(cr) - open;
  vec2 g = q; g.y -= sign(cr) * open; g += vec2(sign(q.x) * li * .012, 0.);
  float bl = uX.w; g *= 1. - bl * .10 * smoothstep(1.1, .2, r) + uL.y * .03;
  float turn = w * .030 + .05 * sin(t * .07);
  vec4 b = gem(g * .62, -turn * .8 + 1., 1.7, w, heat), a = gem(g, turn, .4, w, heat);
  vec3 c = mix(b.rgb * .42, a.rgb, a.a * .85) * (.92 + heat * .25 + uL.y * .18 + bl * .16);
  // depth: the rim is brighter than the middle, with soft shafts between the mirrors
  float an = abs(mod(atan(q.y, q.x) + turn, 1.0471976) - .5235988); c *= .45 + .75 * smoothstep(.30, .85, r); c += uAc * exp(-an * 7.) * .10 * smoothstep(.3, .9, r) * (1. + uX.x * 1.2);
  vec3 lum = vec3(dot(c, vec3(.35, .45, .2)));
  c = mix(c, lum * vec3(1.6, .30, .28) + c * .15, min(li, 1.) * .72);
  c += (mix(uAc, vec3(1.), .5) * .25 + a.rgb * .85) * wo * .45 + (RED * .12 + a.rgb * RED * .7) * wi;
  c += (a.rgb * .30 + uAc * .10) * bl * (.5 + .5 * cos(an * 12.)) * smoothstep(.2, .6, r);
  if (open > .0005) { c = mix(c, vec3(.03, .0, .004), smoothstep(.002, -.002, dc)); c += (RED * exp(-abs(dc) * 42.) * .75 + vec3(1., .55, .4) * exp(-abs(dc) * 330.) * .9) * smoothstep(0., .02, open); }
  return c * mix(.10, 1., C);
}`
});
