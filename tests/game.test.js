'use strict';
// inject.js and bridge.js against a small stand-in for the page (no browser needed)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const EXT = path.join(__dirname, '..', 'extension');
const read = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const tick = () => new Promise((r) => setImmediate(r));

class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }
const makeDocument = () => {
  const on = new Map();
  return {
    names: [], // texts of the elements that hold player names
    addEventListener(t, f) { on.set(t, [...(on.get(t) || []), f]); },
    removeEventListener(t, f) { on.set(t, (on.get(t) || []).filter((x) => x !== f)); },
    dispatchEvent(e) { for (const f of on.get(e.type) || []) f(e); },
    querySelectorAll() { return this.names.map((textContent) => ({ textContent, getAttribute: () => null })); },
    getElementById: () => null,
    fonts: { check: () => false }, documentElement: {}, body: null
  };
};

// Runs inject.js; timers are collected in page.timers instead of running
const makePage = (audio) => {
  const document = makeDocument();
  class HTMLImageElement {
    get src() { return this.url || ''; }
    set src(v) { this.url = v; if (this.onload) setImmediate(() => this.onload()); }
  }
  HTMLImageElement.prototype.naturalWidth = HTMLImageElement.prototype.naturalHeight = 1024;
  document.createElement = () => ({
    width: 0, height: 0, toDataURL: () => PNG,
    getContext: () => ({
      drawImage() {}, clearRect() {}, fillRect() {}, putImageData() {},
      setTransform() {}, fillText() {}, beginPath() {}, arc() {}, stroke() {},
      measureText: () => ({ width: 20, actualBoundingBoxAscent: 30, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20 }),
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    })
  });
  const timers = [];
  const box = {
    document, CustomEvent, HTMLImageElement, Image: HTMLImageElement, performance, URL, console, navigator: { language: 'en' },
    location: { href: 'https://tetr.io/' }, queueMicrotask, requestAnimationFrame: setImmediate, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout() {}, ...audio
  };
  box.window = box;
  box.addEventListener = () => {};
  vm.createContext(box);
  vm.runInContext(read('inject.js'), box);
  const seen = [];
  for (const t of ['tskin:applied', 'tskin:late']) document.addEventListener(t, () => seen.push(t));
  return {
    box, document, timers, seen, stats: box.__tskin.stats,
    send: (data) => document.dispatchEvent(new CustomEvent('tskin:data', { detail: JSON.stringify(data) })),
    async load(url) { const i = new HTMLImageElement(); i.src = url; for (let k = 0; k < 5; k++) await tick(); return i.url; }
  };
};
const SHEET = { type: 'tetrio', hd: PNG, uhd: PNG };
const GRID = 'https://tetr.io/res/skins/board/generic/grid.png';

test('what works now: every image feature is counted on its own', async () => {
  const p = makePage();
  p.send({ skin: { minos: SHEET, ghost: SHEET }, bg: { url: PNG }, board: { gridAlpha: 0.5 }, garbage: { preset: 'siyah', tile: PNG } });
  await p.load(GRID);
  assert.deepEqual({ ...p.stats.img }, { skin: 0, ghost: 0, garbage: 0, bg: 0, board: 1, theme: 0 }); // the grid alone says nothing about the skin
  await p.load('https://tetr.io/res/skins/minos/tetrio.png');
  await p.load('https://tetr.io/res/bg/3.jpg');
  assert.deepEqual({ ...p.stats.img }, { skin: 1, ghost: 0, garbage: 1, bg: 1, board: 1, theme: 0 });
  await p.load('https://tetr.io/res/skins/new-place/minos.png'); // moved by a game update
  assert.equal(p.stats.img.skin, 1);
});

// A small stand-in for the classes the game draws with
const board = (box) => {
  class Rectangle { constructor(x, y, width, height) { Object.assign(this, { x, y, width, height }); } }
  class BaseTexture { constructor(source, o) { Object.assign(this, { resource: { source }, resolution: 1, valid: true, ...o }); } }
  class Texture { constructor(baseTexture, frame) { Object.assign(this, { baseTexture, frame }); } }
  class Container { constructor() { this.children = []; } updateTransform() { this.updates = (this.updates || 0) + 1; } }
  const sheet = new BaseTexture({}), stack = new Container();
  const cell = { gb: new Texture(sheet, new Rectangle(145, 49, 46, 46)), z: new Texture(sheet, new Rectangle(1, 1, 46, 46)) };
  const add = (mino, x, y) => {
    const s = { x, y, height: 30, texture: cell[mino], parent: null };
    s.__proto__ = vm.runInContext('Object.prototype', box); // tagged by the game's own code: the setter is on its Object.prototype
    s.__mino = mino;
    s.parent = stack;
    stack.children.push(s);
    return s;
  };
  return { stack, cell, add };
};

test('garbage color by height: the color follows the row, the pieces keep theirs', async () => {
  const p = makePage();
  p.send({ garbageFade: ['#000000', '#550000', '#aa0000', '#ff0000'] });
  const { stack, cell, add } = board(p.box);
  const low = add('gb', 0, 570), z = add('z', 0, 540);
  await tick();
  stack.updateTransform();
  const first = low.texture;
  assert.notEqual(first, cell.gb);
  assert.equal(z.texture, cell.z);
  // two more lines come in from below
  low.y -= 60; z.y -= 60;
  const mid = add('gb', 0, 540), under = add('gb', 0, 570);
  stack.updateTransform();
  assert.equal(under.texture, first); // the bottom row always has the first color
  assert.equal(new Set([low.texture, mid.texture, under.texture]).size, 3);
  // far above the last color: keeps it
  const top = add('gb', 0, 0), below = add('gb', 0, 30);
  stack.updateTransform();
  assert.equal(top.texture, below.texture);
  // the game puts its own texture back: colored again, from the same sheet
  low.texture = cell.gb;
  stack.updateTransform();
  assert.notEqual(low.texture, cell.gb);
  assert.equal(stack.updates, 4);
  assert.ok(p.stats.fade >= 6);
  assert.doesNotMatch(p.stats.errors.join(), /garbage/);
});

test('garbage color by height: without it the blocks are not touched', async () => {
  const p = makePage();
  p.send({ garbage: { preset: 'siyah', tile: PNG } });
  const { stack, cell, add } = board(p.box);
  const s = add('gb', 0, 570);
  await tick();
  assert.equal(Object.hasOwn(stack, 'updateTransform'), false);
  assert.equal(s.texture, cell.gb);
});

test('designs: panels and frame are replaced on the normal and the winter board, and only with a design', async () => {
  const all = ['generic/queue.png', 'frosty2023/queue.png', 'generic/board.png', 'frosty2023/board.png'].map((f) => 'https://tetr.io/res/skins/board/' + f);
  const p = makePage();
  p.box.HTMLImageElement.prototype.naturalWidth = p.box.HTMLImageElement.prototype.naturalHeight = 512;
  p.send({ theme: { queue: PNG, board: PNG, frame: ['#29e6ff', '#ff3dbb'], bg: ['#000000', '#1a0630'] } });
  for (const u of all) assert.notEqual(await p.load(u), u);
  assert.equal(p.stats.img.theme, 4);
  assert.doesNotMatch(p.stats.errors.join(), /design/);
  const other = makePage();
  other.send({ board: { gridAlpha: 0.5 } });
  for (const u of all) assert.equal(await other.load(u), u);
});

test('designs: a panel image of an unknown size is left alone and not reported as working', async () => {
  const u = 'https://tetr.io/res/skins/board/generic/queue.png';
  const p = makePage(); // images are 1024 px here
  p.send({ theme: { queue: PNG, board: PNG, frame: ['#29e6ff', '#ff3dbb'], bg: ['#000000', '#1a0630'] } });
  assert.equal(await p.load(u), u);
  assert.equal(p.stats.img.theme, 0);
  assert.match(p.stats.errors.join(), /new size/);
});

test('designs: the hidden snow caps are still recognized, so they are not painted as blocks', async () => {
  const p = makePage();
  p.send({ theme: { queue: PNG, board: PNG, frame: ['#29e6ff', '#ff3dbb'], bg: ['#000000', '#1a0630'] }, garbageFade: ['#000000', '#ff0000'] });
  const src = await p.load('https://tetr.io/res/skins/frosty/snowcaps.png');
  assert.match(src, /^data:image\/png.*snowcaps/);
  const { stack, add } = board(p.box);
  const cap = add('gb', 0, 570);
  add('gb', 30, 570);
  cap.texture = { baseTexture: { resource: { source: { src } }, valid: true, resolution: 1 }, frame: { x: 0, y: 0, width: 46, height: 46 } };
  const own = cap.texture;
  await tick();
  stack.updateTransform();
  assert.equal(cap.texture, own);
  assert.equal(p.stats.fade, 1);
});

test('images are left alone when nothing is set', async () => {
  const p = makePage();
  p.send({});
  assert.equal(await p.load(GRID), GRID);
  assert.equal(p.stats.images, 0);
});

test('the page says whether it took the settings', () => {
  const p = makePage();
  p.send({ board: { gridAlpha: 0.5 } });
  p.send({ board: { gridAlpha: 0.1 } }); // bridge.js may send them twice
  assert.deepEqual(p.seen, ['tskin:applied']);
});

test('settings that come after the game has started are reported as late', () => {
  const p = makePage();
  p.timers.find(([, ms]) => ms === 3000)[0]();
  p.send({ board: { gridAlpha: 0.5 } });
  p.send({ board: { gridAlpha: 0.5 } });
  assert.deepEqual(p.seen, ['tskin:late']);
  assert.match(p.stats.errors.join(), /too late/);
});

test('match labels: labels are translated, the names of players are not', () => {
  const p = makePage();
  p.document.dispatchEvent(new CustomEvent('tskin:hud', { detail: JSON.stringify({ lang: 'tr', rows: [['COMBO', 'KOMBO'], ['WINNER', 'KAZANAN'], ['# COMBO', '# KOMBO']] }) }));
  p.document.names = [' Winner '];
  const draw = vm.runInContext(`(text) => {
    class T {
      constructor() { this._options = { outlineTint: 0, fontSize: 1, sharpness: 1, font: { type: 'sdf', fontData: { chars: new Map([['A', {}], ['Z', {}]]), pages: new Map(),
        common: { scaleW: 1024, scaleH: 1024 } }, fontTextures: new Map([['p0.sdf.master', { baseTexture: {} }]]) } }; this._text = text; }
      regenerateText() { this.drawn = this._text; } updateText() { this.drawn = this._text; }
    }
    globalThis.Shared = globalThis.Shared || T;
    const t = new Shared(); t._text = text; t.regenerateText(); return t.drawn;
  }`, p.box);
  assert.equal(draw('COMBO'), 'KOMBO');
  assert.equal(draw('7 COMBO'), '7 KOMBO');
  assert.equal(draw('WINNER'), 'WINNER');
  let missed = [];
  p.document.addEventListener('tskin:hudmiss', (e) => { missed = JSON.parse(e.detail); });
  draw('SOMETHING NEW');
  p.document.dispatchEvent(new CustomEvent('tskin:hudmiss-get'));
  assert.deepEqual(missed, ['SOMETHING NEW']); // no player names in the list people send with a report
});

test('music: a fade-in never makes the song louder than it should be', async () => {
  class AudioNode { connect() {} }
  class AudioBufferSourceNode extends AudioNode { start() {} stop() {} }
  class BaseAudioContext { decodeAudioData(ab) { return Promise.resolve({ from: ab }); } }
  const fetched = [];
  const p = makePage({ AudioNode, AudioBufferSourceNode, BaseAudioContext, Response, fetch: async (u) => { fetched.push(u); return new Response('own'); }, ArrayBuffer, Uint8Array });
  p.document.addEventListener('tskin:music-get', (e) => {
    const { req } = JSON.parse(e.detail);
    p.document.dispatchEvent(new CustomEvent('tskin:music-data', { detail: { req, bytes: new Uint8Array(64).fill(7).buffer } }));
  });
  p.send({ music: { mode: 'replace', map: { song: 'a' }, files: { a: { lufs: -25, vol: 1 } }, playlist: [], vol: 1 } });
  const ab = await (await p.box.fetch('res/bgm/song.mp3')).arrayBuffer();
  assert.equal(ab.byteLength, 64);
  assert.equal(fetched.length, 0);
  const play = async (values) => {
    const gains = [];
    const ctx = new BaseAudioContext();
    ctx.createGain = () => { const g = new AudioNode(); g.gain = { value: 1 }; gains.push(g); return g; };
    const src = new AudioBufferSourceNode();
    src.context = ctx;
    src.buffer = await ctx.decodeAudioData(ab);
    const dest = new AudioNode();
    dest.gain = { value: values[0] };
    p.timers.length = 0;
    src.connect(dest);
    let max = gains[0].gain.value;
    p.timers.sort((x, y) => x[1] - y[1]).forEach(([f], i) => { dest.gain.value = values[Math.min(i, values.length - 1)]; f(); max = Math.max(max, gains[0].gain.value); });
    return { max, end: gains[0].gain.value * dest.gain.value };
  };
  const fade = await play([0.0002, 0.001, 0.05, 0.3, 0.6, 0.8]);
  assert.ok(fade.max < 1.3, 'gain went up to ' + fade.max);
  assert.ok(Math.abs(fade.end - 1) < 0.01);
  assert.ok(Math.abs((await play([1, 0.4])).end - 1) < 0.01); // a fixed song gain is made up for
});

// ---------------------------------------------------------------- bridge.js
const makeBridge = async (pathname, stored = {}) => {
  const document = makeDocument();
  document.body = null;
  const sent = [];
  let onMessage = null;
  const chrome = {
    storage: { local: {
      get: async (keys) => Object.fromEntries([].concat(keys).filter((k) => k in stored).map((k) => [k, stored[k]])),
      set: async (o) => { Object.assign(stored, o); }
    } },
    runtime: { sendMessage: async (m) => { sent.push(m.type); }, onMessage: { addListener: (f) => { onMessage = f; } } }
  };
  const box = { document, CustomEvent, chrome, location: { pathname }, atob, Uint8Array, ArrayBuffer };
  vm.createContext(box);
  vm.runInContext(read('payload.js') + '\n' + read('bridge.js'), box);
  await tick();
  return { document, stored, sent, ask: (type) => { let r; onMessage({ type }, null, (v) => { r = v; }); return r; } };
};

test('reload light: only the game itself turns it off, and only after taking the settings', async () => {
  const game = await makeBridge('/', { needsReload: true });
  assert.equal(game.stored.needsReload, true); // sent, not yet taken
  game.document.dispatchEvent(new CustomEvent('tskin:applied'));
  await tick();
  assert.equal(game.stored.needsReload, false);
  assert.ok(game.stored.loadedSig);
  assert.deepEqual(game.sent, ['tskin:loaded']);

  const notes = await makeBridge('/about/patchnotes/', { needsReload: true });
  notes.document.dispatchEvent(new CustomEvent('tskin:applied'));
  await tick();
  assert.equal(notes.stored.needsReload, true);
  assert.deepEqual(notes.sent, []);
  assert.equal(notes.ask('tskin:stats'), undefined); // the panel asks the next tab
});

test('reload light: comes on when the settings were too late', async () => {
  const b = await makeBridge('/', { needsReload: false });
  b.document.dispatchEvent(new CustomEvent('tskin:late'));
  await tick();
  assert.equal(b.stored.needsReload, true);
});

test('music: pieces are put together again; a missing piece gives nothing', async () => {
  const bytes = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 251));
  const b64 = (a, z) => bytes.subarray(a, z).toString('base64');
  const stored = { musf_a: { parts: 3, size: 1000 }, 'musf_a.0': b64(0, 400), 'musf_a.1': b64(400, 800), 'musf_a.2': b64(800), musf_old: 'data:audio/mpeg;base64,AAAA' };
  const b = await makeBridge('/', stored);
  const get = (id) => new Promise((resolve) => {
    const f = (e) => { b.document.removeEventListener('tskin:music-data', f); resolve(typeof e.detail === 'string' ? JSON.parse(e.detail) : e.detail); };
    b.document.addEventListener('tskin:music-data', f);
    b.document.dispatchEvent(new CustomEvent('tskin:music-get', { detail: JSON.stringify({ req: 'm1', id }) }));
  });
  assert.ok(Buffer.from((await get('a')).bytes).equals(bytes));
  assert.equal((await get('old')).url, stored.musf_old); // added before 1.14
  delete stored['musf_a.1'];
  assert.equal((await get('a')).url, null);
  assert.equal((await get('nothing')).url, null);
});

test('garbage color by height: a frame in which nothing moved changes nothing, every kind of change is seen', async () => {
  const p = makePage();
  p.send({ garbageFade: ['#000000', '#550000', '#aa0000', '#ff0000'] });
  const { stack, cell, add } = board(p.box);
  const low = add('gb', 0, 570), high = add('gb', 0, 540);
  await tick();
  stack.updateTransform();
  const before = p.stats.fade, first = low.texture, second = high.texture;
  stack.updateTransform();
  assert.equal(p.stats.fade, before);
  stack.children.shift(); // the bottom line is cleared, the other one falls into its place
  high.y = 570;
  stack.updateTransform();
  assert.equal(high.texture, first);
  high.texture = cell.gb;
  stack.updateTransform();
  assert.equal(high.texture, first);
  add('gb', 0, 600);
  stack.updateTransform();
  assert.equal(high.texture, second);
});

test('match labels: a name that shows up later is put back, without searching the page for every text', async () => {
  const p = makePage();
  let scans = 0;
  const ask = p.document.querySelectorAll;
  p.document.querySelectorAll = function () { scans++; return ask.call(this); };
  p.document.dispatchEvent(new CustomEvent('tskin:hud', { detail: JSON.stringify({ lang: 'tr', rows: [['WINNER', 'KAZANAN']] }) }));
  let now = 0;
  p.box.performance = { now: () => now };
  const T = vm.runInContext(`(class {
    constructor(text) { this._options = { outlineTint: 0, fontSize: 1, sharpness: 1, font: { type: 'sdf', fontData: { chars: new Map([['A', {}], ['Z', {}]]), pages: new Map(),
      common: { scaleW: 1024, scaleH: 1024 } }, fontTextures: new Map([['p0.sdf.master', { baseTexture: {} }]]) } }; this._text = text; }
    regenerateText() { this.drawn = this._text; } updateText() { this.drawn = this._text; } setMustRegenerate() { this.again = true; }
  })`, p.box);
  const t = new T('WINNER');
  t.regenerateText();
  assert.equal(t.drawn, 'KAZANAN');
  assert.equal(scans, 1);
  p.document.names = ['Winner'];
  now = 5000;
  p.timers.length = 0;
  for (let i = 0; i < 50; i++) t.updateText();
  assert.equal(scans, 1); // not while the game is drawing
  for (const [f] of p.timers.splice(0)) f(); // idle
  assert.equal(scans, 2);
  assert.equal(t.again, true);
  t.regenerateText();
  assert.equal(t.drawn, 'WINNER');
});

test('match labels: a text that changes or moves leaves nothing behind on the graphics card', () => {
  const p = makePage();
  p.document.dispatchEvent(new CustomEvent('tskin:hud', { detail: JSON.stringify({ lang: 'tr', rows: [['# PIECES', '# TAŞ'], ['ATTACK', 'SALDIRI'], ['# LINES', '# SATIR'], ['GAME OVER', 'OYUN BİTTİ']] }) }));
  // Works like the game's own text class: a mesh per picture of letters, a geometry shared with the shadow's mesh, which
  // stays on the graphics card (live) until dispose is called; regenerateText forgets the old meshes
  const { T, live, count } = vm.runInContext(`(() => {
    const live = new Set(), count = { built: 0, layouts: 0 };
    const font = { type: 'sdf', fontData: { chars: new Map(), pages: new Map(), common: { scaleW: 1024, scaleH: 1024 } }, fontTextures: new Map([['p0.sdf.master', { constructor: Object, baseTexture: { constructor: function () { this.update = () => {}; } } }]]) };
    for (let c = 32; c < 127; c++) font.fontData.chars.set(String.fromCharCode(c), { page: 0, xoffset: 0, xadvance: 20, ch: String.fromCharCode(c) });
    const geometry = (s) => { const g = { s, dispose() { live.delete(g); } }; live.add(g); count.built++; return g; };
    class T {
      constructor(text) { this._options = { outlineTint: 0, fontSize: 1, sharpness: 1, font, _cache: null }; this._text = text; this._meshes = new Map(); this._shadowMeshes = new Map(); this.regenerateText(); }
      layout() {
        if (this._options._cache) return this._options._cache;
        count.layouts++;
        const m = new Map();
        for (const ch of this._text) { const c = font.fontData.chars.get(ch); if (c) m.set(c.page, (m.get(c.page) || '') + ch); }
        return this._options._cache = m;
      }
      regenerateText() {
        this._meshes.clear(); this._shadowMeshes.clear();
        for (const [no, s] of this.layout()) { const g = geometry(s); this._shadowMeshes.set(no + '_s0', { geometry: g }); this._meshes.set(no, { geometry: g }); }
      }
      updateText() {
        const m = this.layout();
        for (const [no, s] of m) { const x = this._meshes.get(no); if (!x) throw new Error('piece missing'); if (x.gone) throw new Error('piece destroyed'); x.geometry.s = s; }
        for (const [no, x] of this._meshes) if (!m.has(no)) x.gone = true;
      }
      set text(v) { if (v !== this._text) { this._text = v; this._options._cache = null; this.updateText(); } }
      get shown() { return [...this._meshes.values()].map((x) => x.geometry.s).join('+'); }
    }
    return { T, live, count };
  })()`, p.box);
  const plain = (s) => s.replace(/[\ue000-\uf8ff]/g, '*');
  new T('0');
  live.clear();
  const t = new T('0 PIECES');
  const errors = () => p.stats.errors.filter((e) => /text/.test(e));
  assert.deepEqual(errors(), []);
  assert.equal(plain(t.shown), '0 TA+*');
  assert.equal(live.size, 2);
  const built = count.built;
  for (let i = 1; i <= 2000; i++) t.text = i + ' PIECES';
  assert.equal(plain(t.shown), '2000 TA+*');
  assert.equal(count.built, built); // the same meshes, with new letters in them
  const layouts = count.layouts;
  for (let i = 0; i < 2000; i++) t.updateText(); // shaking or growing: drawn again in every frame
  assert.equal(count.layouts, layouts);
  assert.equal(live.size, 2);
  for (let i = 0; i < 300; i++) {
    for (const [text, shown] of [['12', '12'], ['ATTACK', 'SALDIRI'], ['7 PIECES', '7 TA+*'], ['UNKNOWN', 'UNKNOWN'], ['GAME OVER', 'OYUN BTT+**'], ['3 LINES', '3 SATIR']]) {
      t.text = text;
      assert.equal(plain(t.shown), shown);
    }
  }
  assert.ok(live.size <= 2, live.size + ' geometries left');
  assert.deepEqual(errors(), []);
});

const jsonOf = (p) => vm.runInContext('JSON', p.box);
const CONFIG = JSON.stringify({ handling: {}, volume: {}, video: { graphics: 'high', colorshadow: false, zoom: 0.9, spin: true } });

test('board size: the game reads ours, its own setting is kept in what it saves', () => {
  const p = makePage();
  const sent = [];
  p.box.document.readyState = 'complete';
  p.box.Event = class { constructor(type) { this.type = type; } };
  p.box.dispatchEvent = (e) => sent.push(e.type);
  const early = jsonOf(p).parse(CONFIG).video; // the game may read its settings before ours are there
  assert.equal(early.zoom, 0.9);
  p.send({ boardZoom: 1.25 });
  assert.deepEqual(sent, ['resize']); // it works its scale out again
  assert.equal(early.zoom, 1.25);
  const v = jsonOf(p).parse(CONFIG).video; // and a second time
  assert.equal(v.zoom, 1.25);
  assert.equal(v.colorshadow, false);
  assert.deepEqual(Object.keys(v), ['graphics', 'colorshadow', 'zoom', 'spin']);
  assert.equal(JSON.parse(jsonOf(p).stringify(v)).zoom, 0.9);
  v.zoom = '1.1'; // changed in the game's menu
  assert.equal(v.zoom, 1.25);
  assert.equal(JSON.parse(jsonOf(p).stringify(v)).zoom, '1.1');
  assert.ok(p.stats.zoomed > 0 && p.stats.on.zoom);
});

test('board size: off, the game\'s own zoom is untouched and nothing is hooked', () => {
  const p = makePage();
  p.send({ boardZoom: null });
  const v = jsonOf(p).parse(CONFIG).video;
  assert.equal(v.zoom, 0.9);
  assert.equal(Object.getOwnPropertyDescriptor(v, 'zoom').get, undefined);
  assert.equal(vm.runInContext("'_presentation' in Object.prototype", p.box), false);
});

test('board size: opponents keep their place beside a smaller board and stay on the screen beside a larger one', () => {
  const spots = [{ x: 0.5, y: -0.5, s: 0.3 }, { x: 1, y: 0.4, s: 0.3 }];
  const run = (data) => {
    const p = makePage();
    p.box.document.readyState = 'loading';
    p.send(data);
    p.box.spots = spots;
    return vm.runInContext(`(() => { class FFA { _Many() {} Refresh() {} _FitBesidesPlayer() { return spots; } }
      const m = {}; m._presentation = new FFA(); return m._presentation._FitBesidesPlayer(2); })()`, p.box);
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  for (const p of [0, 1]) for (const k of ['x', 'y', 's']) near(run({ boardZoom: 0.5 })[p][k] * 0.5, spots[p][k]); // the same on the screen
  const big = run({ boardZoom: 1.5 });
  near(big[1].x * 1.5, 1); // the edge of the screen stays the edge
  assert.ok(big[0].x > 0.4 && big[0].s < 0.3);
  assert.equal(run({ game: { centerSelf: true } })[0].x, 0.5);
});

test('game effects: held back while the game runs, a lower setting and what the game saves stay the player\'s own', () => {
  const config = JSON.stringify({ handling: {}, volume: {}, video: { particles: '0.6', shakiness: 0.2, bounciness: 1, bloom: 1, chroma: 0.5, zoom: 1 } });
  const p = makePage();
  const early = jsonOf(p).parse(config).video; // read before our settings are there
  assert.equal(early.bloom, 1);
  p.send({ game: { calmFx: 'soft' } });
  for (const v of [early, jsonOf(p).parse(config).video]) {
    assert.deepEqual([v.particles, v.shakiness, v.bounciness, v.bloom, v.chroma, v.flashwave, v.zoom], [0.3, 0.2, 0.5, 0.4, 0.15, 0.3, 1]);
    assert.deepEqual(JSON.parse(jsonOf(p).stringify(v)), JSON.parse(config).video);
    v.bloom = '0.9'; // changed in the game's menu
    assert.equal(v.bloom, 0.4);
    assert.equal(JSON.parse(jsonOf(p).stringify(v)).bloom, '0.9');
  }
  assert.ok(p.stats.calmed > 0 && p.stats.on.calmFx);
  const off = makePage();
  off.send({ game: { calmFx: null } });
  assert.equal(Object.getOwnPropertyDescriptor(jsonOf(off).parse(config).video, 'bloom').get, undefined);
});
