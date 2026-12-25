// Live background "Broken signal": the player's picture on an old screen, smooth and never flickering.
TSkinLive.add({
  id: 'resim-glitch', name: 'Broken signal', group: 'Your picture', image: true, color: '#59f0ff', warp: [.4, .5, .6],
  desc: 'Your own background picture on an unsteady screen. Attacks push the colours outward, damage tears the sides into bands.',
  glsl: `
float band(float y, float n, float sd, float v) { float x = y * n, i = floor(x); return vn(vec2(i * 1.7 + sd, uT * v + i * 5.3 + sd)) * 2. - 1.; }
vec3 scene(vec2 p, vec2 q, float C) {
  float ax = abs(p.x), r = length(q), I = inw(r), O = outw(r), dmg = min(1.1, uL.x), side = smoothstep(.26, .80, ax), sd = p.x < 0. ? 0. : 40.;
  // one slow soft roll and a few bands that slide a little
  float roll = fract(p.y - uT * .055), ro = exp(-sq((roll - .5) / .035));
  float b1 = band(p.y, 13., sd, .22), b2 = band(p.y + .031, 37., sd + 9., .31), b3 = band(p.y, 90., sd + 20., .5);
  float idle = smoothstep(.55, .90, abs(b1)) * b1 * .010 + ro * .007 * sin(p.y * 160. + uT);
  float tear = (smoothstep(.10, .60, abs(b1)) * b1 * .75 + smoothstep(.25, .7, abs(b2)) * b2 * .55 + b3 * .10) * (dmg * side * .20 + I * .16 + uX.y * side * .022);
  float dx = idle * mix(.3, 1., C) + tear;
  // colour offset, grows outward from the centre
  vec2 dir = q / max(r, .12), sp = dir * (.0022 + .004 * r * r + O * .030 + uL.y * .008 * side + uX.w * .006 + uL.z * .003) + vec2(.0012 + ro * .003 + abs(tear) * .14, 0.);
  vec2 u = q * (.965 - O * .012) + vec2(dx, .5);
  vec3 c = vec3(pic(u - sp).r, pic(u).g, pic(u + sp).b); float lum = dot(c, vec3(.3, .55, .15));
  // scan lines, sized to the screen so they never crawl
  float sl = .5 + .5 * sin(gl_FragCoord.y * 6.2832 / max(3., floor(uR.y / 180.)));
  c *= .90 - .13 * sl + ro * .16;
  vec3 cy = mix(vec3(.25, .95, 1.), uAc, .6);
  c += cy * ro * .030 + cy * O * (.06 + .14 * lum) + cy * uX.x * .05 * smoothstep(.2, .8, abs(b2)) * C;
  // torn bands turn red, with a bright edge where they come apart
  float tn = clamp(abs(tear) * 13., 0., 1.), fy = fract(p.y * 13.), ed = exp(-min(fy, 1. - fy) * 16.) * smoothstep(.45, .8, abs(b1));
  c = mix(c, vec3(lum * .86 + .07, lum * .11, lum * .16 + .012), clamp(tn * .72 + dmg * side * .32 + uX.y * side * .25, 0., .9));
  c += RED * (tn * ed * .30 + I * .10);
  // fine blocks of lost signal inside the bands
  float bk = h2(floor(vec2(p.x * 46. + b1 * 9., p.y * 37.)) + floor(b2 * 6.)); c = mix(c, c * .25 + vec3(.30, .01, .03) * bk, step(.80, bk) * tn * smoothstep(.15, .5, abs(b2)) * .8);
  c *= 1. + uX.w * .2;
  return c * mix(.42, 1., C) * (1. - .34 * smoothstep(.55, 1.08, r));
}`
});
