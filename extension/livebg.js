// Live backgrounds: one full-screen WebGL shader per scene, reacting to the match.
// No dependencies. Runs in the settings panel (previews) and in the game page.
//   const bg = TSkinLive.create(canvas, 'akis', { react: true, strength: .7, bright: .8 });
//   bg.frame(performance.now() / 1000); bg.hit('in', .6);
// The scenes themselves are in scenes/<id>.js; load the one you need after this file. Each calls
//   TSkinLive.add({ id, warp: [warmth, attack, damage], glsl, image })
//     warp   how much each speeds up the scene's own motion (added to 1x)
//     glsl   defines vec3 scene(vec2 p, vec2 q, float C)
//     image  true: the scene draws the player's own picture, pic(p) (opts.image: data URL)
//     own    true: a wallpaper file (.rakbg) can bring its own effects, opts.fx = { glsl, color, warp, layers }: its glsl takes
//            the place of the scene's. layers: up to 3 more pictures the size of the first one, lay1(p) .. lay3(p), a vec4 with
//            the color already multiplied by its alpha: c = c * (1. - L.a) + L.rgb
// hit(kind, power): 'in' damage received, 'out' attack sent, 'clear' warmth of a combo, 'line' lines cleared,
//   'all' all clear, 'drop' a piece dropped, 'danger' the stack is high (kept for a moment after each call)
// chain(n, broke): the B2B count on the board. Every 5 add one step of tension (uS), broke: it was just lost. A scene shows it
//   only if its glsl uses uS; `chained` says whether this one does.
// Easy on the eyes: speed 0.2..1 (the scene's own motion), soft 0..1 (reactions rise slower, glare and red are held back),
//   dim 0..1 (darker behind the board), sat 0..1 (colors)
// opts.async: true compiles without blocking the page (150-400 ms the first time); frame() returns
// false and draws nothing until the shader is ready. state(): 'wait', 'ready', 'failed' or 'lost'.
// opts.timed: true measures cost(), how long the graphics card needs for one frame in ms (0 = not known).
// opts.fade: true lets the scene come up from black in the first second.
// The canvas is opaque and has no preserveDrawingBuffer: to use it as a picture source
// (drawImage, texImage2D) copy it in the same task, right after frame().
(function () {
  'use strict';

  const LIST = [
    { id: 'akis', group: 'Dizgi', name: 'Flow', desc: 'Slow ribbons of light. Damage presses them in from the sides, attacks push them away.', color: '#ff5a36' },
    { id: 'uzay', group: 'Dizgi', name: 'Space', desc: 'Deep star field and nebula. Attacks jump to warp speed, damage sends a red shockwave.', color: '#ff5a36' },
    { id: 'kor', group: 'Dizgi', name: 'Embers', desc: 'Sparks over a dying fire. Damage makes it burst, attacks send a wave of heat up.', color: '#ff5a36' },
    { id: 'ufuk', group: 'Dizgi', name: 'Horizon', desc: 'An endless grid. Damage rolls in from the horizon, attacks race out to it.', color: '#ff5a36' },
    { id: 'boba', group: 'Cute', name: 'Boba tea', desc: 'Smiling pearls float up through milk tea. Attacks bounce them outward, damage tints the tea red, line clears pop the bubbles.', color: '#ffc38a' },
    { id: 'kediler', group: 'Cute', name: 'Rooftop cats', desc: 'Cats sit on the rooftops under a big moon. Attacks send paw prints outward, damage arches their backs and turns their eyes red.', color: '#ffd98a' },
    { id: 'mochi', group: 'Cute', name: 'Mochi bunnies', desc: 'Round mochi bunnies hop on the night hills. Attacks make them hop high, damage squashes them, an all clear throws petals.', color: '#ffc9dc' },
    { id: 'pofuduk', group: 'Cute', name: 'Fluffy clouds', desc: 'Plump sleeping clouds drift through the dusk. Attacks puff them outward, damage makes them pout and blush, combos bring little hearts.', color: '#ffb3d9' },
    { id: 'sekerleme', group: 'Cute', name: 'Candy land', desc: 'Lollipops and gumdrop hills in the moonlight. Attacks spin the lollipops, damage rains red candies, combos sparkle.', color: '#ff9ad5' },
    { id: 'uykulu-ay', group: 'Cute', name: 'Sleepy moon', desc: 'A crescent moon naps in its nightcap among hanging stars. Attacks swing the stars, damage makes the moon grumpy and red.', color: '#ffe08a' },
    { id: 'pandalar', group: 'Cute', name: 'Panda grove', desc: 'Round pandas munch bamboo in the moonlight. Attacks make them bounce and the grove sway, damage makes them duck and sulk, combos wake the fireflies.', color: '#a8e8a0' },
    { id: 'ahtapotlar', group: 'Cute', name: 'Happy octopuses', desc: 'Smiling octopuses wave from the reef at night. Attacks make them stretch and send bubbles out, damage makes them blush red and pout, combos light the corals.', color: '#ffb0c8' },
    { id: 'ordekler', group: 'Cute', name: 'Duck family', desc: 'A duck family paddles over a lake at dusk. Attacks make them flap and send ripples out, damage ruffles the water red, combos light the lanterns.', color: '#ffc58a' },
    { id: 'sisli-vadi', group: 'Atmosphere', name: 'Misty valley', desc: 'Fog drifts between pine ridges before dawn, a lit cabin on the slope. Attacks part the fog with light, damage turns moon and mist red, combos bring the dawn.', color: '#ffb48a' },
    { id: 'deniz-feneri', group: 'Atmosphere', name: 'Lighthouse dusk', desc: 'A lighthouse turns its slow beam over a dusk sea, a small boat rides the swell. Attacks brighten the beam and light the waves, damage brings a red storm.', color: '#ff9a62' },
    { id: 'samanyolu-gol', group: 'Atmosphere', name: 'Milky lake', desc: 'The Milky Way arches over a mirror lake beside a glowing tent. Attacks send shooting stars outward, damage ripples the water red, combos wake an aurora.', color: '#8fb8ff' },
    { id: 'kusatma', group: 'War', name: 'Castle siege', desc: 'A burning castle under siege at night. Attacks hurl fireballs across the sky, damage feeds the fires and rolls red smoke in, combos raise sparks.', color: '#ff9a4a' },
    { id: 'ejder-atesi', group: 'War', name: 'Dragon fire', desc: 'Dragons beat their wings over a burning medieval city. Attacks make them breathe fire outward, damage brings red smoke and embers.', color: '#ff7a30' },
    { id: 'cephe', group: 'War', name: 'Night front', desc: 'Searchlights sweep over a night front of tanks and barbed wire. Attacks send tracers outward, damage reddens the horizon with smoke, combos raise flares.', color: '#ffc070' },
    { id: 'firtina', group: 'Nature', name: 'Storm', desc: 'A heavy cloud deck over a dark sea. Every damage you take is a lightning strike.', color: '#5f8dff' },
    { id: 'kutup', group: 'Nature', name: 'Aurora', desc: 'Northern lights over a mountain lake. Damage brings red skies and meteors.', color: '#3dffa8' },
    { id: 'karadelik', group: 'Nature', name: 'Black hole', desc: 'A glowing disk bends around the board. Damage falls in, attacks flare out.', color: '#ff9440' },
    { id: 'derin', group: 'Nature', name: 'Abyss', desc: 'Jellyfish in the deep sea. Attacks light up the plankton, damage is a red pressure wave.', color: '#35c8ff' },
    { id: 'buz', group: 'Nature', name: 'Ice cave', desc: 'Light wandering through blue ice. Damage cracks the walls with glowing fractures, attacks send light through them, combos make the ice glint.', color: '#4cc3ff' },
    { id: 'cayir', group: 'Nature', name: 'Moon meadow', desc: 'Tall grass and fireflies under a full moon. Attacks run through the grass as a gust, damage bends it and turns the moon red, combos wake more fireflies.', color: '#d6ff5c' },
    { id: 'col', group: 'Nature', name: 'Desert', desc: 'Dunes in the haze of a huge low sun. Damage rolls in as a sandstorm from both sides, attacks sweep the sand off the crests.', color: '#ff8b3d' },
    { id: 'gezegen', group: 'Nature', name: 'Ringed planet', desc: 'A ringed giant over an icy moon. Damage is a meteor shower that hits the ice, attacks and line clears light up the rings.', color: '#8fb4ff' },
    { id: 'mercan', group: 'Nature', name: 'Coral reef', desc: 'A sunlit reef where fish swim as one. Attacks make the school dart, damage sends a great shadow over the reef, combos make the corals glow.', color: '#ffd166' },
    { id: 'orman', group: 'Nature', name: 'Foggy forest', desc: 'Light shafts in a foggy forest. Damage wakes red eyes between the trunks, attacks push the fog away, line clears let more light in.', color: '#a8e6c8' },
    { id: 'selale', group: 'Nature', name: 'Waterfalls', desc: 'Waterfalls in a dark gorge. Damage makes them surge in red light, attacks part the mist, an all clear brings a rainbow.', color: '#7fd4ff' },
    { id: 'yanardag', group: 'Nature', name: 'Volcano', desc: 'Lava rivers on a ridge at night. Damage makes it erupt, attacks throw glowing bombs, line clears brighten the rivers.', color: '#ff7a24' },
    { id: 'neon', group: 'City and tech', name: 'Neon rain', desc: 'A wet city at night. Damage turns the windows red, attacks fire beams from the rooftops.', color: '#ff3d9a' },
    { id: 'devreler', group: 'City and tech', name: 'Circuit', desc: 'Pulses run through a dark circuit board. Attacks send bright packets outward, damage overloads the traces until they spark.', color: '#ffbe4d' },
    { id: 'hiz', group: 'City and tech', name: 'Night drive', desc: 'Light trails on a wet night highway. Combos speed it up, attacks overtake everyone, damage lights every brake light.', color: '#ff7a3c' },
    { id: 'reaktor', group: 'City and tech', name: 'Reactor', desc: 'Containment rings turn around a glowing core. Combos raise the core, attacks spin the rings, damage shakes them and danger starts the warning lights.', color: '#3fc4ff' },
    { id: 'veri', group: 'City and tech', name: 'Data tunnel', desc: 'Columns of data fall along an endless corridor. Attacks tear a gap that runs outward, damage corrupts whole columns in red.', color: '#7f9bff' },
    { id: 'bloklar', group: 'Arcade', name: 'Falling blocks', desc: 'Giant blocks tumble slowly in the dark. Attacks fling them outward, damage pushes grey rows up from below and a cleared line dissolves a block.', color: '#9a7dff' },
    { id: 'dalga', group: 'Arcade', name: 'Equaliser', desc: 'Rows of light bars move like music. Damage slams the outer bars up in red, attacks send a wave to the horizon and dropped pieces tap the front row.', color: '#ff4fa3' },
    { id: 'kristal', group: 'Arcade', name: 'Kaleidoscope', desc: 'Crystal facets mirror each other around the board. Attacks turn the kaleidoscope a step, damage splits the crystal and an all clear makes it bloom.', color: '#b06bff' },
    { id: 'plazma', group: 'Arcade', name: 'Plasma globe', desc: 'Tendrils of plasma lick a dark glass ball around the board. Attacks shoot arcs outward, damage strikes the glass with thick red bolts.', color: '#a45cff' },
    { id: 'koi', group: 'Japan', name: 'Koi pond', desc: 'Koi and lily pads seen from above. Damage hits the water, attacks send ripples and the fish dart.', color: '#ff6a2b' },
    { id: 'fener', group: 'Japan', name: 'Lantern river', desc: 'Hundreds of paper lanterns rise over a river at night. Combos release more, attacks push them outward, damage brings gusts and embers.', color: '#ffa64d' },
    { id: 'kilic', group: 'Japan', name: 'Moon blade', desc: 'Reeds and still water in cold moonlight. Attacks are a crescent slash of light, damage is a red cut that closes in and shakes the water.', color: '#a9c8ff' },
    { id: 'murekkep', group: 'Japan', name: 'Living ink', desc: 'Mountains and mist are painted on dark paper as you watch. Attacks are a broad brush stroke outward, damage splatters red ink.', color: '#d9c7b8' },
    { id: 'sakura', group: 'Japan', name: 'Cherry dusk', desc: 'Cherry boughs and a far pagoda at dusk. Attacks are a gust that carries the petals away, damage turns them crimson.', color: '#ff7fa8' },
    { id: 'torii', group: 'Japan', name: 'Thousand gates', desc: 'A path of red gates in the fog under a huge moon. Attacks light the gates one after another into the distance, damage makes the lanterns flare red.', color: '#ff5a2a' },
    { id: 'resim-glitch', group: 'Your picture', name: 'Broken signal', desc: 'Your own background picture on an unsteady screen. Attacks push the colours outward, damage tears the sides into bands.', color: '#59f0ff' },
    { id: 'resim-kor', group: 'Your picture', name: 'Burning picture', desc: 'Your own background picture with glowing edges, heat haze and embers. Damage burns inward from the sides, combos add embers, attacks send out a wave of heat.', color: '#ff7a2e' },
    { id: 'resim-nefes', group: 'Your picture', name: 'Breathing picture', desc: 'Your own background picture, slowly breathing in drifting light and dust. Attacks sweep light over it, damage glows red at the sides.', color: '#ffd9a8' },
    { id: 'resim-sade', group: 'Your picture', name: 'Just your picture', desc: 'Your picture or video as it is. Damage glows red at the sides, attacks send a soft light outward.', color: '#cfe0ff' },
    { id: 'resim-ozel', group: 'Your picture', name: 'Special wallpaper', desc: 'The effects that came with your wallpaper file. Any other picture is shown as it is.', color: '#cfe0ff' },
    { id: 'resim-su', group: 'Your picture', name: 'Picture on water', desc: 'Your own background picture on calm water. Attacks send rings out from the board, damage hits the water at the sides.', color: '#9fd8ff' },
    { id: 'resim-yagmur', group: 'Your picture', name: 'Rain on glass', desc: 'Your own background picture behind a rainy window. Attacks wipe the glass from the centre outward, damage brings heavy red rain.', color: '#b9d4ff' }
  ];

  const SIZE = { low: [640, 360, 30], normal: [960, 540, 60], high: [1280, 720, 60] };

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  // Shared part. p: x -0.89..0.89 at 16:9, y 0 (top) .. 1 (bottom). q: the same around the screen centre.
  // uL: damage level, attack level, warmth. uI*/uO*: the last two waves in/out as (age, power, seed, side).
  // uS: B2B tension, for scenes that want it: steps of 5 (0..6, eased), pulse of a new step 0..1, seconds since the chain broke,
  //   how strong the break was 0..1 (0 = no break). CHAIN is defined where uS exists.
  // uX: lines cleared (short pulse), danger (stack is high), piece dropped (very short), all clear (long glow), each 0..1.
  const HEAD = `precision highp float;
uniform vec2 uR; uniform float uT, uW, uB; uniform vec3 uAc, uL; uniform vec4 uI0, uI1, uO0, uO1, uX, uS; uniform vec3 uE;
#define CHAIN 1
const vec3 RED = vec3(1., .10, .07);
float h2(vec2 p) { vec3 q = fract(vec3(p.x, p.y, p.x) * .1031); vec3 r = q + dot(q, q.yzx + 33.33); return fract((r.x + r.y) * r.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), w = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), w.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), w.x), w.y); }
float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += vn(p) * a; p = vec2(p.x * 1.6 - p.y * 1.2, p.x * 1.2 + p.y * 1.6); a *= .5; } return s; }
float fb2(vec2 p) { return vn(p) * .64 + vn(vec2(p.x * 1.6 - p.y * 1.2, p.x * 1.2 + p.y * 1.6)) * .36; }
float sq(float x) { return x * x; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// soft start, then decay over d seconds
float env(vec4 e, float d) { return e.y * smoothstep(0., .09, e.x) * exp(-e.x / d); }
// a wave closing in on the board / leaving it, for a point at distance r
float inw1(float r, vec4 e) { return env(e, .95) * exp(-sq((r - 1.15 + e.x * .85) / (.05 + .09 * e.y))) * smoothstep(.22, .55, r); }
float outw1(float r, vec4 e) { return env(e, .75) * exp(-sq((r - .22 - e.x * 1.25) / (.04 + .08 * e.y))); }
float inw(float r) { return inw1(r, uI0) + inw1(r, uI1); }
float outw(float r) { return outw1(r, uO0) + outw1(r, uO1); }
`;
  // The player's picture, filling the screen like CSS "cover"; p in the same coordinates as the scene's
  const PICTURE = `uniform sampler2D uP; uniform vec2 uPs;
vec3 pic(vec2 p) { return texture2D(uP, clamp(vec2(p.x, p.y - .5) * uPs + .5, 0., 1.)).rgb; }
`;
  // The layers of a wallpaper file, in the same place as its picture
  const LAYERS = [1, 2, 3].map((n) => `uniform sampler2D uY${n};
vec4 lay${n}(vec2 p) { return texture2D(uY${n}, clamp(vec2(p.x, p.y - .5) * uPs + .5, 0., 1.)); }
`).join('');
  // Every scene: vec3 scene(p, q, C). C is 0 behind the board and 1 at the sides.
  const TAIL = `
void main() {
  vec2 uv = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uR;
  vec2 p = vec2((uv.x - .5) * uR.x / uR.y, uv.y), q = vec2(p.x, p.y - .5);
  float C = 1. - exp(-sq(sq(p.x / .46)));
  vec3 c = scene(p, q, C);
  // small signs every scene gives: danger breathes red at the sides, lines and drops glow at the edge of the floor
  c += RED * (uX.y * (.07 + .05 * sin(uT * 2.2)) * smoothstep(.42, .9, abs(p.x)));
  c += uAc * ((uX.x * .10 + uX.z * .05 + uX.w * .16) * smoothstep(.55, 1.05, uv.y) * mix(.35, 1., C));
  // easy on the eyes, uE: (soft, dim, less color), all 0 = the look as designed
  float hi = max(c.r, max(c.g, c.b));
  c.r -= uE.x * .55 * max(0., c.r - max(c.g, c.b) - .12);
  c *= mix(1., .55 * (1. - exp(-hi / .55)) / max(hi, 1e-3), uE.x) * (1. - uE.y * .85 * (1. - C));
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), uE.z);
  c *= uB;
  gl_FragColor = vec4(clamp(c + (h2(gl_FragCoord.xy) - .5) / 255., 0., 1.), 1.);
}`;

  const SCENES = {}; // id -> { warp, glsl, image }, filled by the files in scenes/

  function rgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return null;
    const v = parseInt(m[1], 16);
    return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
  }

  const num = (v, lo, hi, def) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);

  // Contexts dropped by destroy(): getContext gives the same lost one back, so it has to be restored.
  const dropped = typeof WeakMap === 'function' ? new WeakMap() : null;

  const UNIFORMS = ['uR', 'uT', 'uW', 'uB', 'uAc', 'uL', 'uI0', 'uI1', 'uO0', 'uO1', 'uX', 'uS', 'uE', 'uP', 'uPs', 'uY1', 'uY2', 'uY3'];
  const CLOCK_WRAP = 10800; // seconds; keeps shader floats precise in long sessions
  const FADE = 3;           // seconds of dimming on each side of the wrap

  function create(canvas, id, opts) {
    let info = LIST.find((e) => e.id === id), sc = SCENES[id];
    if (!info || !sc || !canvas || !canvas.getContext) return null;
    const fx = sc.own && opts && opts.fx && typeof opts.fx.glsl === 'string' ? opts.fx : null;
    if (fx) { sc = { ...sc, glsl: fx.glsl, warp: fx.warp || sc.warp }; info = { ...info, color: fx.color || info.color }; }
    let gl = null;
    try {
      const attr = { alpha: false, powerPreference: 'high-performance', antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
      gl = canvas.getContext('webgl', attr) || canvas.getContext('experimental-webgl', attr);
    } catch (e) { /* no WebGL */ }
    if (!gl) return null;

    const o = { react: true, reactIn: true, reactOut: true, reactClear: true, reactDanger: true, reactDrop: false, strength: 0.7, bright: 0.8, speed: 1, soft: 0, dim: 0, sat: 1 };
    let color = rgb(info.color), warp = sc.warp || [1, 1, 1], u = null, prog = null, buf = null, ready = false, pending = null, broken = false, dead = false, vw = 0, vh = 0;

    // The values the graphics card already has: a uniform is only sent when it changed
    const sent = new Float64Array(36);
    const put1 = (at, loc, x) => { if (sent[at] !== x) { sent[at] = x; gl.uniform1f(loc, x); } };
    const put3 = (at, loc, x, y, z) => {
      if (sent[at] === x && sent[at + 1] === y && sent[at + 2] === z) return;
      sent[at] = x; sent[at + 1] = y; sent[at + 2] = z;
      gl.uniform3f(loc, x, y, z);
    };
    const put4 = (at, loc, x, y, z, w) => {
      if (sent[at] === x && sent[at + 1] === y && sent[at + 2] === z && sent[at + 3] === w) return;
      sent[at] = x; sent[at + 1] = y; sent[at + 2] = z; sent[at + 3] = w;
      gl.uniform4f(loc, x, y, z, w);
    };
    // Every 10th frame is timed on the graphics card itself; the answer is picked up a few frames later, without waiting
    let timer = null, query = null, asked = false, frames = 0, ms = 0;
    const timed = () => {
      if (asked) {
        if (!timer.getQueryObjectEXT(query, timer.QUERY_RESULT_AVAILABLE_EXT)) return false;
        asked = false;
        const v = timer.getQueryObjectEXT(query, timer.QUERY_RESULT_EXT) / 1e6;
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT) && v > 0 && v < 500) ms = ms ? ms + (v - ms) * 0.2 : v;
      }
      if (!query) query = timer.createQueryEXT();
      timer.beginQueryEXT(timer.TIME_ELAPSED_EXT, query);
      return asked = true;
    };

    let par = null; // KHR_parallel_shader_compile

    function build() {
      ready = false; pending = null; broken = false; vw = vh = 0;
      sent.fill(NaN); query = null; asked = false;
      // extensions have to be asked for again after a lost context
      par = opts && opts.async ? gl.getExtension('KHR_parallel_shader_compile') : null;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, HEAD + (sc.image ? PICTURE : '') + (fx ? LAYERS : '') + sc.glsl + '\n' + TAIL);
      prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, 'a');
      gl.linkProgram(prog);
      if (par) { pending = [vs, fs]; return true; }
      return finish(vs, fs);
    }

    function finish(vs, fs) {
      pending = null;
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        broken = !gl.isContextLost();
        if (!gl.isContextLost()) console.warn('[livebg] ' + id + ': ' + (gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog)));
        return false;
      }
      gl.deleteShader(vs); gl.deleteShader(fs);
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one big triangle
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(prog);
      u = {};
      for (const n of UNIFORMS) u[n] = gl.getUniformLocation(prog, n);
      if (sc.image) { tex = gl.createTexture(); upload(); }
      if (fx) for (let i = 0; i < 3; i++) { gl.uniform1i(u['uY' + (i + 1)], i + 1); layers[i].tex = gl.createTexture(); uploadLayer(i); }
      if (opts && opts.timed) timer = gl.getExtension('EXT_disjoint_timer_query');
      ready = true;
      return true;
    }

    // The player's picture, at most 1600 pixels wide. Until it is loaded the scene gets one dark pixel.
    let tex = null, shot = null, shotUrl = null, aspect = 16 / 9, sized = false;
    function upload() {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (shot) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, shot);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 20]));
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      sized = false;
      if (film) { film.fresh = true; if (film.next !== undefined) film.next = 0; } // draw it again, also a video at rest
    }
    function picture(url) {
      if (!sc.image || url === shotUrl || typeof url !== 'string' || !url.startsWith('data:image/')) return;
      shotUrl = url;
      const img = new Image();
      const got = () => {
        if (dead || shotUrl !== url || !img.naturalWidth) return;
        const k = Math.min(1, 1600 / img.naturalWidth), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        shot = c;
        if (film && film.shown) return; // the video is on already
        aspect = c.width / c.height;
        if (ready && !gl.isContextLost()) upload();
      };
      img.src = url;
      if (img.decode) img.decode().then(got, () => {}); // unpacked in the background: a big picture doesn't stop the page
      else img.onload = got;
    }

    // The player's own moving wallpaper, opts.video = { bytes: ArrayBuffer, type }: MP4 / WebM through a <video>, GIF through
    // ImageDecoder. Its frames replace the picture; until the first one, and if anything goes wrong, the picture stays.
    let film = null;
    function video(v) {
      if (dead || !sc.image || !v || !v.bytes || !v.bytes.byteLength || (film && film.from === v.bytes)) return;
      endFilm();
      const f = film = { from: v.bytes, el: null, url: null, dec: null, fresh: false, seen: -1, rate: 0, w: 0, h: 0, small: null, timer: 0, retry: 0, called: performance.now(), next: 0, at: 0, busy: false };
      try { if (v.type === 'image/gif') openGif(f, v); else openVideo(f, v); } catch (e) { noFilm(f, e); }
    }
    function openVideo(f, v) {
      const el = f.el = document.createElement('video');
      el.muted = el.defaultMuted = el.loop = el.playsInline = true;
      el.preload = 'auto';
      f.url = URL.createObjectURL(new Blob([v.bytes], { type: v.type }));
      el.onerror = () => noFilm(f, el.error);
      if (el.requestVideoFrameCallback) {
        const next = (_now, meta) => {
          if (film !== f) return;
          f.fresh = true;
          const d = meta ? meta.mediaTime - f.seen : 0;
          if (d > 0.004 && d < 0.2) f.rate = f.rate ? f.rate + (1 / d - f.rate) * 0.1 : 1 / d;
          if (meta) f.seen = meta.mediaTime;
          el.requestVideoFrameCallback(next);
        };
        el.requestVideoFrameCallback(next);
      }
      el.src = f.url;
      play(f);
    }
    function play(f) {
      f.retry = performance.now() + 1000; // refused before the first click, or the window is hidden: filmFrame asks again
      const p = f.el.play();
      if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotSupportedError') noFilm(f, e); });
      clearInterval(f.timer);
      f.timer = setInterval(() => { // nobody draws any more: rest
        if (performance.now() - f.called < 1000) return;
        clearInterval(f.timer); f.timer = 0; f.retry = 0;
        f.el.pause();
      }, 500);
    }
    function openGif(f, v) {
      if (typeof ImageDecoder !== 'function') throw new Error('no ImageDecoder');
      const dec = f.dec = new ImageDecoder({ data: v.bytes, type: 'image/gif' });
      dec.tracks.ready.then(() => { if (film === f) f.count = dec.tracks.selectedTrack.frameCount; }).catch((e) => noFilm(f, e));
    }
    // One GIF frame at a time: shown when it is due, then closed
    function gifFrame(f) {
      const now = performance.now();
      if (f.busy || !f.count || now < f.next) return;
      f.busy = true;
      f.dec.decode({ frameIndex: f.at }).then(({ image }) => {
        try {
          if (film !== f) return;
          if (ready && !gl.isContextLost()) show(f, image, image.displayWidth, image.displayHeight);
          const ms = (image.duration || 0) / 1000;
          f.next = now + (ms > 10 ? ms : 100); // like browsers do
          if (f.count === 1) f.next = Infinity;
          f.at = (f.at + 1) % f.count;
          f.busy = false;
        } finally { image.close(); }
      }).catch((e) => noFilm(f, e));
    }
    function show(f, src, w, h) {
      if (!w || !h) return;
      if (w > 1920) {
        const c = f.small || (f.small = document.createElement('canvas')), ch = Math.max(1, Math.round(h * 1920 / w));
        if (c.width !== 1920 || c.height !== ch) { c.width = 1920; c.height = ch; }
        c.getContext('2d').drawImage(src, 0, 0, 1920, ch);
        src = c;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      if (f.w !== w || f.h !== h || aspect !== w / h) { f.w = w; f.h = h; aspect = w / h; sized = false; }
      f.shown = true;
    }
    function filmFrame() {
      const f = film;
      f.called = performance.now();
      if (f.dec) { gifFrame(f); return; }
      const el = f.el;
      if (el.paused && f.called >= f.retry) play(f);
      if (el.readyState < 2) return;
      if (!el.requestVideoFrameCallback && el.currentTime !== f.seen) { f.seen = el.currentTime; f.fresh = true; }
      if (!f.fresh) return;
      f.fresh = false;
      try { show(f, el, el.videoWidth, el.videoHeight); } catch (e) { noFilm(f, e); }
    }
    function endFilm() {
      const f = film;
      film = null;
      if (!f) return;
      clearInterval(f.timer);
      if (f.el) { f.el.onerror = null; f.el.pause(); f.el.removeAttribute('src'); f.el.load(); }
      if (f.url) URL.revokeObjectURL(f.url);
      if (f.dec) try { f.dec.close(); } catch (e) { /* closed */ }
    }
    function noFilm(f, e) {
      if (film !== f) return;
      console.warn('[livebg] video: ' + ((e && e.message) || e));
      endFilm();
      film = { from: f.from, dead: true }; // don't try the same file again
      if (f.shown && ready && !gl.isContextLost()) { if (shot) aspect = shot.width / shot.height; upload(); }
    }

    // A wallpaper file's layers: read once, sent to texture places 1 to 3. Clear until they are there.
    const layers = [0, 1, 2].map(() => ({ tex: null, shot: null }));
    function uploadLayer(i) {
      const { tex, shot } = layers[i];
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); // no dark edges around cut-out shapes
      if (shot) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shot);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.activeTexture(gl.TEXTURE0);
    }
    if (fx && Array.isArray(fx.layers)) fx.layers.slice(0, 3).forEach((url, i) => {
      if (typeof url !== 'string' || !url.startsWith('data:image/')) return;
      const img = new Image();
      const got = () => {
        if (dead || !img.naturalWidth) return;
        const k = Math.min(1, 1600 / img.naturalWidth), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        layers[i].shot = c;
        if (ready && !gl.isContextLost()) uploadLayer(i);
      };
      img.src = url;
      if (img.decode) img.decode().then(got, () => {}); else img.onload = got;
    });

    const onLost = (e) => { if (!dead) e.preventDefault(); ready = false; };
    const onBack = () => { if (!dead) build(); };
    canvas.addEventListener('webglcontextlost', onLost, false);
    canvas.addEventListener('webglcontextrestored', onBack, false);
    const unhook = () => {
      canvas.removeEventListener('webglcontextlost', onLost, false);
      canvas.removeEventListener('webglcontextrestored', onBack, false);
    };

    if (gl.isContextLost()) {
      const ext = dropped && dropped.get(canvas);
      // right after destroy() the browser still refuses, so keep asking for a moment; onBack then builds
      let tries = 40;
      const again = () => {
        if (dead || !ext || !gl.isContextLost() || tries-- <= 0) return;
        try { ext.restoreContext(); } catch (e) { /* asked too early */ }
        setTimeout(again, 50);
      };
      again();
    } else if (!build()) { unhook(); return null; }

    // Levels follow their targets quickly up and slowly down, so nothing ever flashes.
    let rise = opts && opts.fade ? 0 : 1;
    let last = -1, clock = 40, phase = 0, count = 0;
    let lvIn = 0, lvOut = 0, heat = 0, toIn = 0, toOut = 0, toHeat = 0;
    let line = 0, danger = 0, drop = 0, all = 0, toLine = 0, toDrop = 0, toAll = 0, hold = 0;
    let count5 = 0, tense = 0, step = 0, toStep = 0, snapAge = 99, snap = 0, snapTo = 0; // the B2B chain, see chain()
    const chained = /\buS\b/.test(sc.glsl);
    // waves: age, power, seed, side, wanted power
    const wIn = [new Float32Array([99, 0, 0, 1, 0]), new Float32Array([99, 0, 0, 1, 0])];
    const wOut = [new Float32Array([99, 0, 0, 1, 0]), new Float32Array([99, 0, 0, 1, 0])];

    function wave(list, p, level) {
      p *= 1 - 0.45 * Math.min(1, level); // while the level is already high, new waves add less on top
      let w = list[0];
      // hits close together feed one wave: never more than 2.5 new ones per second,
      // which stays under the limit for flashing (photosensitive players)
      if (w[0] < 0.4) { w[4] = Math.min(1.25, w[4] + p * 0.8); return; }
      list[0] = list[1]; list[1] = w; w = list[0];
      count++;
      w[0] = 0; w[1] = w[4] = p; w[2] = (count * 0.61803) % 1; w[3] = count % 2 ? 1 : -1;
    }

    function age(w, dt) {
      w[0] = Math.min(99, w[0] + dt);
      w[1] += (w[4] - w[1]) * Math.min(1, dt * 14 / (1 + 3 * o.soft));
      if (w[0] > 6) { w[0] = 99; w[1] = w[4] = 0; } // over: from now on nothing changes
    }

    const small = (v) => (v < 1e-4 ? 0 : v); // a level that has faded away stays at exactly 0

    function set(n) {
      if (!n) return;
      if (typeof n.react === 'boolean') o.react = n.react;
      if (typeof n.reactIn === 'boolean') o.reactIn = n.reactIn;
      if (typeof n.reactOut === 'boolean') o.reactOut = n.reactOut;
      if (typeof n.reactClear === 'boolean') o.reactClear = n.reactClear;
      if (typeof n.reactDanger === 'boolean') o.reactDanger = n.reactDanger;
      if (typeof n.reactDrop === 'boolean') o.reactDrop = n.reactDrop;
      if (n.image) picture(n.image);
      if (n.video) video(n.video);
      o.strength = num(n.strength, 0, 1, o.strength);
      o.bright = num(n.bright, 0.2, 1, o.bright);
      o.speed = num(n.speed, 0.2, 1, o.speed);
      for (const k of ['soft', 'dim', 'sat']) o[k] = num(n[k], 0, 1, o[k]);
      if ('color' in n) color = rgb(n.color) || rgb(info.color);
      if (!o.react || !o.reactClear) toHeat = 0;
      if (!o.react || !o.reactDanger) hold = 0;
    }

    function hit(kind, power) {
      if (dead || !o.react || !(o.strength > 0)) return;
      const p = Math.min(1.2, num(power, 0, 1, 0) * o.strength / 0.7);
      if (p <= 0) return;
      if (kind === 'in') { if (o.reactIn) { wave(wIn, p, toIn); toIn = Math.min(1.25, toIn + p); } }
      else if (kind === 'out') { if (o.reactOut) { wave(wOut, p, toOut); toOut = Math.min(1.25, toOut + p); } }
      else if (kind === 'danger') { if (o.reactDanger) hold = 2.5; }
      else if (kind === 'drop') { if (o.reactDrop) toDrop = Math.max(toDrop, Math.min(1, p)); }
      else if (!o.reactClear) return;
      else if (kind === 'clear') toHeat = Math.min(1, toHeat + p * 0.4);
      else if (kind === 'line') toLine = Math.min(1, toLine + p * (1 - 0.6 * toLine));
      else if (kind === 'all') toAll = Math.min(1, p);
    }

    function chain(n, broke) {
      if (dead || !chained) return;
      const on = o.react && o.strength > 0, now = on ? Math.min(6, Math.floor(num(n, 0, 1e6, 0) / 5)) : 0;
      if (now > count5) toStep = 1;
      if (broke && on && count5 > 0) { snapAge = 0; snap = 0; snapTo = Math.min(1, (0.4 + count5 * 0.15) * Math.min(1, o.strength / 0.7)); }
      count5 = now;
    }

    function frame(seconds) {
      if (dead) return false;
      if (pending && !gl.isContextLost() && gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) finish(pending[0], pending[1]);
      if (!ready) return false;
      frames++;
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      toIn = small(toIn * Math.exp(-dt / 1.0)); toOut = small(toOut * Math.exp(-dt / 0.75)); toHeat = small(toHeat * Math.exp(-dt / 11));
      const fast = 1 - Math.exp(-dt / (0.06 + 0.2 * o.soft));
      lvIn = small(lvIn + (toIn - lvIn) * fast); lvOut = small(lvOut + (toOut - lvOut) * fast);
      heat = small(heat + (toHeat - heat) * (1 - Math.exp(-dt / 0.5)));
      toLine = small(toLine * Math.exp(-dt / 0.45)); toDrop = small(toDrop * Math.exp(-dt / 0.22)); toAll = small(toAll * Math.exp(-dt / 2.2)); hold = Math.max(0, hold - dt);
      line = small(line + (toLine - line) * fast); drop = small(drop + (toDrop - drop) * fast); all = small(all + (toAll - all) * (1 - Math.exp(-dt / 0.15)));
      danger = small(danger + ((hold > 0 ? Math.min(1, o.strength / 0.7) : 0) - danger) * (1 - Math.exp(-dt / 0.6)));
      if (chained) {
        if (!o.react || !(o.strength > 0)) count5 = 0;
        // builds up in about a second; after a break it lets go fast, at the end of a game slowly
        tense = small(tense + (count5 * Math.min(1, o.strength / 0.7) - tense) * (1 - Math.exp(-dt / (count5 > tense ? 0.45 : snapAge < 2 ? 0.16 : 0.9))));
        toStep = small(toStep * Math.exp(-dt / 0.55)); step = small(step + (toStep - step) * fast);
        snapAge = Math.min(99, snapAge + dt); snap += (snapTo - snap) * Math.min(1, dt * 16 / (1 + 3 * o.soft));
        if (snapAge > 5) { snapAge = 99; snap = snapTo = 0; }
      }
      age(wIn[0], dt); age(wIn[1], dt); age(wOut[0], dt); age(wOut[1], dt);
      clock += dt * o.speed;
      phase += dt * o.speed * (heat * warp[0] + lvOut * warp[1] + lvIn * warp[2]);
      // every few hours the clock starts over behind a slow, short dimming
      let dim = 1;
      if (clock > CLOCK_WRAP - FADE) dim = Math.max(0, (CLOCK_WRAP - clock) / FADE);
      else if (clock < FADE) dim = clock / FADE;
      if (clock >= CLOCK_WRAP) { clock = 0; phase = 0; }
      if (rise < 1) dim *= rise = Math.min(1, rise + dt);

      const w = canvas.width, h = canvas.height;
      if (w !== vw || h !== vh) { vw = w; vh = h; sized = false; gl.viewport(0, 0, w, h); gl.uniform2f(u.uR, w, h); }
      put1(0, u.uT, clock);
      put1(1, u.uW, phase);
      put1(2, u.uB, o.bright * 1.25 * dim * dim * (3 - 2 * dim)); // the default .8 is the look as designed
      put3(3, u.uAc, color[0], color[1], color[2]);
      put3(6, u.uL, lvIn, lvOut, heat);
      const a = wIn[0], b = wIn[1], c = wOut[0], d = wOut[1];
      put4(9, u.uI0, a[0], a[1], a[2], a[3]);
      put4(13, u.uI1, b[0], b[1], b[2], b[3]);
      put4(17, u.uO0, c[0], c[1], c[2], c[3]);
      put4(21, u.uO1, d[0], d[1], d[2], d[3]);
      put4(25, u.uX, line, danger, drop, all);
      put3(29, u.uE, o.soft, o.dim, 1 - o.sat);
      if (chained) put4(32, u.uS, tense, step, snapAge, snap);
      if (film && !film.dead) filmFrame();
      if (sc.image && !sized) { const s = w / h; gl.uniform2f(u.uPs, aspect > s ? 1 / aspect : 1 / s, aspect > s ? 1 : aspect / s); sized = true; }
      const t = timer && frames % 10 === 0 && timed();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (t) timer.endQueryEXT(timer.TIME_ELAPSED_EXT);
      return true;
    }

    function destroy() {
      if (dead) return;
      if (film && !film.dead) endFilm();
      dead = true; ready = false;
      unhook();
      try {
        gl.deleteBuffer(buf); if (tex) gl.deleteTexture(tex); for (const l of layers) if (l.tex) gl.deleteTexture(l.tex); gl.deleteProgram(prog);
        const ext = gl.getExtension('WEBGL_lose_context');
        if (ext) {
          // without preventDefault the browser never lets the context come back
          canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), { once: true });
          if (dropped) dropped.set(canvas, ext);
          ext.loseContext();
        }
      } catch (e) { /* already gone */ }
    }

    const state = () => (dead || broken ? 'failed' : gl.isContextLost() ? 'lost' : ready ? 'ready' : 'wait');
    const cost = () => ms;
    const rate = () => (film && film.rate) || 0;      // frames a second of the video, 0 = no video or not known
    const waiting = () => !!(film && film.fresh);      // a new one is there, not drawn yet

    set(opts);
    return { frame, hit, chain, chained, set, destroy, state, cost, rate, waiting };
  }

  function add(s) {
    if (!LIST.some((e) => e.id === s.id)) LIST.push({ id: s.id, name: s.name || s.id, desc: s.desc || '', color: s.color || '#ffffff', group: s.group });
    SCENES[s.id] = s;
  }

  globalThis.TSkinLive = { LIST, SIZE, add, has: (id) => !!SCENES[id], create };
})();
