'use strict';
// Frame ghosts: cutting the border out of a block, the payload and the tint hook
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'extension', f), 'utf8');
const P = require('../extension/payload.js');

const block = /\/\/ >>> ghost frame[^]*?\/\/ <<< ghost frame/.exec(read('inject.js'))[0];
const F = new Function(block + '\nreturn { plainFrame, cellShape, borderWidth, borderFrame, frameCells, frameColor, FRAME_FILL };')();

// at(x, y, d) -> [r, g, b, a]; d = distance to the cell's edge
const cell = (n, at) => {
  const px = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) px.set(at(x, y, Math.min(x, y, n - 1 - x, n - 1 - y)), (y * n + x) * 4);
  return px;
};
const alpha = (px, n, x, y) => px[(y * n + x) * 4 + 3];
const width = (px, n) => F.borderWidth(px, n, F.cellShape(px, n));
const frame = (px, n) => F.frameCells([px], n, true)[0];
const visible = (px) => { let c = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 200) c++; return c; };
const BASE = [200, 60, 60, 255], LIGHT = [240, 160, 160, 255], DARK = [90, 20, 20, 255];

for (const n of [46, 92]) {
  const k = n / 46;
  test(`plain frame, ${n} px: thin white line, a gap around it, almost empty inside`, () => {
    const f = F.plainFrame(n);
    assert.equal(alpha(f, n, 0, n / 2), 0);
    assert.equal(alpha(f, n, 2 * k, n / 2), 255);
    assert.ok(alpha(f, n, n / 2, n / 2) < 50 && alpha(f, n, n / 2, n / 2) > 0);
    for (let i = 0; i < f.length; i++) if (i % 4 < 3) assert.equal(f[i], 255);
  });

  test(`skin's frame, ${n} px: a flat block has no border and gets the plain frame`, () => {
    const px = cell(n, () => BASE);
    assert.equal(width(px, n), 0);
    assert.deepEqual(frame(px, n), F.plainFrame(n));
  });

  test(`skin's frame, ${n} px: the border's thickness is found`, () => {
    const px = cell(n, (x, y, d) => (d < 5 * k ? LIGHT : BASE));
    assert.ok(Math.abs(width(px, n) - 5 * k) <= 1, String(width(px, n)));
    const f = frame(px, n);
    assert.equal(alpha(f, n, 0, n / 2), 255);
    assert.equal(alpha(f, n, 3 * k, n / 2), 255);
    assert.ok(alpha(f, n, 8 * k, n / 2) < 50);
  });

  test(`skin's frame, ${n} px: light top and dark bottom that cancel out are still a border, and stay as shade`, () => {
    const px = cell(n, (x, y, d) => (d >= 4 * k ? [165, 90, 90, 255] : x + y < n ? LIGHT : DARK));
    assert.ok(Math.abs(width(px, n) - 4 * k) <= 1);
    const f = frame(px, n), c = (y) => f[(y * n + n / 2) * 4];
    assert.ok(c(1) > c(n - 2) + 60);
    assert.ok(c(n - 2) >= 120, 'the dark side can still be seen');
  });

  test(`skin's frame, ${n} px: thin and very thick borders stay within limits`, () => {
    assert.ok(width(cell(n, (x, y, d) => (d < k ? DARK : BASE)), n) >= n * 0.06);
    assert.ok(width(cell(n, (x, y, d) => (d < 11 * k ? DARK : BASE)), n) <= n * 0.17);
  });

  test(`skin's frame, ${n} px: rounded corners are followed`, () => {
    const r = 12 * k;
    const inside = (x, y, cut) => {
      const u = Math.max(0, Math.abs(x + 0.5 - n / 2) - (n / 2 - r)), v = Math.max(0, Math.abs(y + 0.5 - n / 2) - (n / 2 - r));
      return Math.hypot(u, v) <= r - cut;
    };
    for (const border of [4 * k, 0]) { // with a border, and flat
      const f = frame(cell(n, (x, y, d) => (!inside(x, y, 0) ? [0, 0, 0, 0] : d < border || !inside(x, y, border) ? LIGHT : BASE)), n);
      assert.equal(alpha(f, n, 0, 0), 0);
      const c = Math.ceil(r * (1 - Math.SQRT1_2)) + 1; // just inside the arc
      assert.ok(alpha(f, n, c, c) > 200);
      assert.ok(alpha(f, n, n / 2, n / 2) < 50);
    }
  });

  test(`skin's frame, ${n} px: noise is not a border; nothing is ever empty`, () => {
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const noise = cell(n, () => { const v = (rnd() - 0.5) * 30; return [150 + v, 90 + v, 90 + v, 255]; });
    assert.equal(width(noise, n), 0);
    const odd = [noise, cell(n, () => [0, 0, 0, 0]), cell(n, () => [0, 0, 0, 255]), cell(n, () => [255, 255, 255, 60]),
      cell(n, (x, y) => (x === 20 && y === 20 ? BASE : [0, 0, 0, 0])), cell(n, () => [rnd() * 255, rnd() * 255, rnd() * 255, rnd() * 255]),
      cell(n, (x, y, d) => (d < 3 ? BASE : [0, 0, 0, 0]))]; // the last one: a block that is only a frame already
    for (const px of odd) assert.ok(visible(frame(px, n)) > n * 4, 'visible frame');
  });
}

test('the frame color is the piece color, also for dark-middle, white-shine and black blocks', () => {
  const rgb = (v) => [v >> 16, v >> 8 & 255, v & 255];
  const neon = rgb(F.frameColor(cell(46, (x, y, d) => (d < 4 ? [40, 220, 90, 255] : [10, 20, 12, 255]))));
  assert.ok(neon[1] > 180 && neon[0] < 100);
  const shine = rgb(F.frameColor(cell(46, (x, y) => (y < 23 ? [255, 255, 255, 255] : [210, 40, 40, 255]))));
  assert.ok(shine[0] > 180 && shine[1] < 90);
  assert.ok(rgb(F.frameColor(cell(46, () => [0, 0, 0, 255])))[0] > 150);
  assert.equal(F.frameColor(cell(46, () => [0, 0, 0, 255]), true), 0, 'white board: black stays black');
  assert.equal(F.frameColor(cell(46, () => [0, 0, 0, 0])), null);
});

const PNG = 'data:image/png;base64,iVBORw0KGgo=', OURS = 'data:image/png;base64,T1VSUw==';
const sheet = (u, type = 'tetrio') => ({ type, hd: u, uhd: u });
test('payload: both types, with and without a skin', () => {
  for (const id of ['frame', 'skin-frame']) {
    const none = P.buildFrom({ ghostColor: id, ghostOurs: sheet(OURS) });
    assert.deepEqual(none.ghostStyle, { style: id, alpha: 0.5 });
    assert.equal(none.skin.minos, null);
    assert.equal(none.skin.ghost.hd, OURS);
    const own = P.buildFrom({ ghostColor: id, ghostAlpha: 0.8, ghostOurs: sheet(OURS), skin: { name: 'A', minos: sheet(PNG), ghost: sheet(PNG) } });
    assert.deepEqual(own.ghostStyle, { style: id, alpha: 0.8 });
    assert.equal(own.skin.minos.hd, PNG);
    assert.equal(own.skin.ghost.hd, OURS);
  }
  for (const id of ['', 'ours', '#ff0000', undefined, 'other']) assert.equal(P.buildFrom({ ghostColor: id, ghostOurs: sheet(OURS) }).ghostStyle, null);
  assert.equal(P.buildFrom({ ghostColor: 'tp-duz', ghostOurs: sheet(OURS) }).ghostStyle.style, 'tp-skin');
});

// inject.js with a small stand-in for the page and the game's sprites
const play = async (style, minos) => {
  const on = {}, sheets = [];
  class Img { set src(v) { this.url = v; if (this.onload) setImmediate(() => this.onload()); } get src() { return this.url; } }
  Img.prototype.naturalWidth = Img.prototype.naturalHeight = 256;
  const document = {
    addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, removeEventListener() {}, dispatchEvent: (e) => (on[e.type] || []).forEach((f) => f(e)),
    querySelectorAll: () => [], getElementById: () => null, documentElement: {}, body: null,
    createElement: () => {
      const c = { width: 0, height: 0, toDataURL: () => PNG };
      const ctx = {
        drawImage(img) { sheets.push(img.url); }, clearRect() {}, fillRect() {}, putImageData() {},
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).map((_, i) => [40, 90, 220, 255][i % 4]) })
      };
      c.getContext = () => ctx;
      return c;
    }
  };
  const box = { document, HTMLImageElement: Img, Image: Img, CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } },
    performance, URL, console, navigator: { language: 'en' }, location: { href: 'https://tetr.io/' }, queueMicrotask, requestAnimationFrame() {}, setTimeout() {}, clearTimeout() {} };
  box.window = box;
  box.addEventListener = () => {};
  vm.createContext(box);
  vm.runInContext(read('inject.js'), box);
  const data = P.buildFrom({ ghostColor: style, ghostOurs: sheet(OURS), skin: minos ? { name: 'A', minos } : undefined });
  document.dispatchEvent({ type: 'tskin:data', detail: JSON.stringify(data) });
  for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
  vm.runInContext(`
    class Rect { constructor(x, y, width, height) { Object.assign(this, { x, y, width, height }); } }
    class Base { constructor(c) { this.c = c; } }
    class Tex { constructor(b, f) { this.baseTexture = b; this.frame = f; } }
    class Sprite {
      constructor(t) { this.alpha = 1; this._t = t; this.isSprite = true; }
      get texture() { return this._t; } set texture(t) { this._t = t; }
      get tint() { return this._tint; } set tint(v) { this._tint = v; this._tintRGB = v; }
    }
    const cfg = JSON.parse('{"video":{"colorshadow":false},"handling":{},"volume":{}}');
    var old = new Tex(new Base(), new Rect(0, 0, 46, 46)), ghost = new Sprite(old), other = new Sprite(old);
    ghost.alpha = 0.3;
    if (cfg.video.colorshadow) ghost.tint = 12800718; // the T piece's color
    other.tint = 12800718;`, box);
  return { ...vm.runInContext('({ alpha: ghost.alpha, tint: ghost.tint, changed: ghost.texture !== old, frame: ghost.texture.frame, other: other.tint, otherChanged: other.texture !== old })', box), sheets, errors: box.__tskin.stats.errors };
};

test('in the game: both types change the ghost sprite only, tint it and use the chosen opacity', async () => {
  for (const id of ['frame', 'skin-frame']) {
    const own = await play(id, sheet(PNG));
    assert.ok(own.changed && !own.otherChanged);
    assert.equal(own.alpha, 0.75);
    assert.ok((own.tint & 255) > 180 && own.tint >> 16 < 120, 'the skin\'s blue');
    assert.equal(own.other, 12800718);
    assert.equal(own.frame.width, 46);
    assert.deepEqual([...own.errors].filter((e) => /ghost/.test(e)), []);
    for (const m of [null, sheet(PNG, 'connected')]) { // the game's own piece texture and color
      const p = await play(id, m);
      assert.ok(p.changed);
      assert.equal(p.tint, 12800718);
      assert.ok(p.sheets.includes('/res/skins/minos/tetrio.png'));
    }
  }
  const tp = await play('tp-skin', sheet(PNG));
  assert.equal(tp.tint, 0xffffff);
  assert.equal(tp.alpha, 0.5);
});

test('imported settings keep the new types', () => {
  const box = {};
  box.globalThis = box; box.window = box;
  vm.createContext(box);
  const src = read('clean.js');
  const rule = /ghostColor: (\(v\) => .*),\r?\n/.exec(src)[1];
  const consts = ['HEX', 'ID'].map((k) => new RegExp(`const ${k} = .*;`).exec(src)[0]).join('\n');
  const f = vm.runInContext(`${consts}\n(${rule})`, box);
  for (const id of ['frame', 'skin-frame']) assert.equal(f(id), id);
});
