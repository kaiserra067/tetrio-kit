'use strict';
// The live background: settings, and inject.js against small stand-ins for the page, for PIXI and for livebg.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const EXT = path.join(__dirname, '..', 'extension');
const payload = require(path.join(EXT, 'payload.js'));
const { clean } = require(path.join(EXT, 'clean.js'));
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const BLANK = 'data:image/png;base64,BLANK';
const BG = 'https://tetr.io/res/bg/3.jpg';
const tick = async () => { for (let k = 0; k < 5; k++) await new Promise((r) => setImmediate(r)); };
class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }

// lib: what livebg.js would have left in the page (null = the file isn't there)
const makePage = (lib, audio) => {
  const on = new Map(), frames = [], canvases = [], timers = [];
  let now = 1000;
  const document = {
    hidden: false, documentElement: {}, body: null, fonts: { check: () => false },
    addEventListener(t, f) { on.set(t, [...(on.get(t) || []), f]); }, removeEventListener() {},
    dispatchEvent(e) { for (const f of on.get(e.type) || []) f(e); },
    querySelectorAll: () => [], getElementById: () => null,
    createElement() {
      const c = { width: 0, height: 0, on: {}, drawn: [], toDataURL: () => BLANK, addEventListener(t, f) { c.on[t] = f; }, removeEventListener(t) { delete c.on[t]; } };
      c.getContext = () => ({ fillRect() {}, drawImage(img) { c.drawn.push(img.src); } });
      canvases.push(c);
      return c;
    }
  };
  class HTMLImageElement {
    get src() { return this.url || ''; }
    set src(v) { this.url = v; setImmediate(() => { if (this.onload) this.onload(); }); }
  }
  HTMLImageElement.prototype.naturalWidth = HTMLImageElement.prototype.naturalHeight = 1024;
  const box = {
    document, CustomEvent, HTMLImageElement, Image: HTMLImageElement, performance: { now: () => now }, URL, console, navigator: { language: 'en' },
    location: { href: 'https://tetr.io/' }, queueMicrotask, requestAnimationFrame: (f) => frames.push(f), setTimeout: (f, _ms, ...a) => timers.push(() => f(...a)), clearTimeout() {}, ...audio
  };
  if (lib) box.TSkinLive = lib;
  box.window = box;
  box.addEventListener = () => {};
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(EXT, 'inject.js'), 'utf8'), box);
  // PIXI v6 in short: ImageResource writes preserveBitmap right after the image's src; the resource is asked to upload when dirty
  const game = vm.runInContext(`(() => {
    class BaseImageResource { constructor(s) { this.source = s; }
      upload(renderer, bt, gl, source) { gl.got = source || this.source; gl.uploads = (gl.uploads || 0) + 1; return true; } }
    class ImageResource extends BaseImageResource {
      constructor(url) { const i = new Image(); i.src = url; super(i); this.url = url; this.preserveBitmap = false; this.createBitmap = true; }
      upload(r, bt, gl) { return super.upload(r, bt, gl, this.bitmap); } }
    class BaseTexture { constructor(url) { this.resource = new ImageResource(url); this.dirtyId = 0; this.mipmap = 1; this.destroyed = false; this.gl = { dirtyId: -1 }; }
      draw() { if (this.gl.dirtyId !== this.dirtyId) { this.resource.upload({}, this, this.gl); this.gl.dirtyId = this.dirtyId; } } }
    class Sfx { constructor(self) { this.self = self; this.played = []; } Play(name) { this.played.push(name); return name; } }
    const player = (local, skip = 1) => { const g = { iom: { IsLocal: () => local }, lm: { H: { soundSkipRate: skip } } }; g.sfx = new Sfx(g); return g; };
    return { BaseTexture, player };
  })()`, box);
  return {
    box, document, canvases, frames, timers, stats: box.__tskin.stats, ...game,
    trap: (k) => vm.runInContext('Object.prototype', box).hasOwnProperty(k),
    send: (data) => document.dispatchEvent(new CustomEvent('tskin:data', { detail: JSON.stringify(data) })),
    step(ms) { now += ms; for (const f of frames.splice(0)) f(now); }
  };
};
const stub = (over) => {
  const s = { hits: [], frames: 0, made: 0, destroyed: 0 };
  s.lib = {
    LIST: [], SIZE: { low: [640, 360, 30], normal: [960, 540, 60], high: [1280, 720, 60] },
    create(canvas, id, opts) {
      Object.assign(s, { canvas, id, opts }); s.made++;
      return { frame() { s.frames++; }, hit: (k, p) => s.hits.push([k, p]), set() {}, destroy() { s.destroyed++; }, ...over };
    }
  };
  return s;
};
const LIVE = payload.buildFrom({ live: { on: true, id: 'uzay' } }).live;

test('settings: cleaned, clamped, and part of the fingerprint', () => {
  assert.equal(payload.buildFrom({}).live, null);
  assert.equal(payload.buildFrom({ live: { on: false, id: 'uzay' } }).live, null);
  assert.deepEqual(LIVE, { on: true, id: 'uzay', react: true, reactIn: true, reactOut: true, reactClear: true, reactDanger: true, reactDrop: false, strength: 0.7, bright: 0.8, speed: 1, soft: 0, dim: 0, sat: 1, quality: 'normal', color: null });
  const odd = { on: true, id: '../akis', react: false, reactClear: false, reactDanger: 0, reactDrop: 'yes', strength: 9, bright: -1, speed: 0, soft: 7, dim: 'x', sat: -2, quality: 'x', color: 'red' };
  const want = { on: true, id: 'akis', react: false, reactIn: true, reactOut: true, reactClear: false, reactDanger: true, reactDrop: false, strength: 1, bright: 0.2, speed: 0.2, soft: 1, dim: 0, sat: 0, quality: 'normal', color: null };
  assert.deepEqual(payload.buildFrom({ live: odd }).live, want);
  assert.deepEqual(clean({ live: odd }).data.live, want);
  assert.equal(clean({ live: 'x' }).data.live, undefined);
  assert.ok(payload.KEYS.includes('live'));
  const sig = (live) => payload.sig(payload.buildFrom({ live }));
  assert.notEqual(sig({ on: true }), sig({ on: false }));
  assert.notEqual(sig({ on: true, bright: 0.5 }), sig({ on: true, bright: 0.6 }));
});

test('off: nothing is hooked, the game keeps its background', async () => {
  const s = stub(), p = makePage(s.lib);
  p.send({ bg: null, live: null });
  const bt = new p.BaseTexture(BG);
  assert.equal(p.trap('preserveBitmap') || p.trap('sfx'), false);
  await tick();
  assert.equal(bt.resource.source.src, BG);
  assert.equal(Object.hasOwn(bt.resource, 'upload'), false);
  assert.equal(s.made + p.frames.length, 0);
  assert.equal(p.box.TSkinLive, undefined);
  assert.equal(p.stats.on.live, false);
});

test('on: the texture gets our canvas, a new frame only when it is time, and stops when nothing is drawn', async () => {
  const s = stub(), p = makePage(s.lib);
  p.send({ bg: { url: PNG }, live: { ...LIVE, quality: 'low' } });
  assert.deepEqual([s.canvas.width, s.canvas.height, s.id, s.frames], [640, 360, 'uzay', 1]);
  const a = new p.BaseTexture(BG), b = new p.BaseTexture('/res/bg/zenith/2.jpg');
  await tick();
  assert.equal(p.trap('preserveBitmap'), false);
  assert.equal(a.resource.source.src, BLANK);
  assert.equal(a.resource.createBitmap, false);
  a.draw();
  assert.equal(a.gl.got, s.canvas);
  assert.equal(a.mipmap, 0);
  assert.equal(p.stats.img.bg, 2);
  for (let i = 0; i < 100; i++) { p.step(10); a.draw(); } // 1 s at 100 Hz, limited to 30
  assert.ok(Math.abs(a.gl.uploads - 30) <= 2, String(a.gl.uploads));
  assert.equal(s.frames, a.gl.uploads + 1);
  assert.equal(b.gl.uploads, undefined); // not on the screen
  // both during a fade: one frame for the two
  const before = s.frames;
  b.draw();
  p.step(40); a.draw(); b.draw();
  assert.equal(b.gl.got, s.canvas);
  assert.equal(s.frames, before + 2);
  // destroyed: left alone
  b.destroyed = true;
  p.step(40);
  const id = b.dirtyId;
  p.step(40); p.step(40);
  assert.equal(b.dirtyId, id);
  // hidden window: nothing is drawn
  a.draw();
  p.document.hidden = true;
  const hid = s.frames;
  p.step(40); a.draw();
  assert.equal(s.frames, hid);
  p.document.hidden = false;
  // nobody draws it any more: the loop ends, and starts again with the next upload
  for (let i = 0; i < 20; i++) p.step(40);
  assert.equal(p.frames.length, 0);
  a.draw();
  assert.equal(p.frames.length, 1);
  assert.equal(s.frames, hid + 1);
  assert.equal(p.stats.live.failed, false);
  assert.doesNotMatch(p.stats.errors.join(), /live/);
});

test('a new background in a match does not touch Object.prototype again', async () => {
  for (const late of [false, true]) {
    const s = stub(), p = makePage(s.lib);
    const first = late ? new p.BaseTexture(BG) : null;
    if (late) await tick();
    p.send({ live: LIVE });
    if (!late) { new p.BaseTexture(BG); await tick(); }
    const n = vm.runInContext(`(() => { const n = { count: 0 }, d = Object.defineProperty;
      Object.defineProperty = (o, ...a) => { if (o === Object.prototype) n.count++; return d(o, ...a); }; return n; })()`, p.box);
    const next = new p.BaseTexture('/res/bg/zenith/4fa.jpg');
    await tick();
    next.draw();
    assert.equal(n.count, 0);
    assert.equal(next.gl.got, s.canvas);
    assert.deepEqual([next.resource.preserveBitmap, Object.hasOwn(next.resource, 'preserveBitmap'), next.resource.createBitmap], [false, true, false]);
    if (first) { first.draw(); assert.equal(first.gl.got, s.canvas); }
    // an image that isn't PIXI's still gets the still picture
    const i = new p.box.Image();
    i.src = BG;
    await tick();
    assert.equal(i.src, BG);
  }
});

test('the frame limit holds on every screen, with a slower game, and nothing is drawn twice', async () => {
  for (const [hz, cap] of [[60, 0], [75, 0], [144, 0], [240, 0], [360, 0], [1000, 0], [240, 30], [360, 144]]) {
    const s = stub(), p = makePage(s.lib);
    p.send({ live: LIVE });
    const a = new p.BaseTexture(BG);
    await tick();
    a.draw();
    const from = s.frames;
    let t = 0, next = 0;
    for (let i = 0; i < hz * 4; i++) { t += 1000 / hz; p.step(1000 / hz); if (!cap || t >= next) { next += 1000 / (cap || hz); a.draw(); } }
    const fps = (s.frames - from) / 4, want = Math.min(60, hz, cap || hz);
    assert.ok(Math.abs(fps - want) <= 1.5, `${hz} Hz, cap ${cap}: ${fps}`);
    assert.ok(p.frames.length <= 1);
  }
});

test('a video as fast as the scene: every one of its frames is drawn, and the scene does not get faster', async () => {
  for (const [hz, rate, late] of [[60, 60, 0], [144, 60, 0], [180, 60, 0], [180, 60, 6], [240, 50, 0], [180, 30, 0], [360, 120, 0]]) {
    let fresh = false, used = 0, came = 0;
    const s = stub({ rate: () => rate, waiting: () => fresh, frame() { s.frames++; if (fresh) used++; fresh = false; } }), p = makePage(s.lib);
    p.send({ live: LIVE });
    const a = new p.BaseTexture(BG);
    await tick();
    a.draw();
    s.frames = used = 0; fresh = false;
    let due = 3;
    for (let t = 0; t < 4000; t += 1000 / hz) {
      if (t >= due) { if (fresh === false || rate < 70) came++; fresh = true; due += 1000 / rate + (came % 2 ? late : -late); }
      p.step(1000 / hz); a.draw();
    }
    const fps = s.frames / 4;
    assert.ok(fps <= 62, `${hz} Hz, video ${rate}: ${fps}`);
    if (rate <= 60) assert.ok(used >= came - 4, `${hz} Hz, video ${rate} +-${late}: ${used} of ${came}`);
    if (rate === 30) assert.ok(fps >= 58, String(fps)); // the effects stay at 60
  }
});

test('the settings come after the game asked for the background', async () => {
  const s = stub(), p = makePage(s.lib);
  const bt = new p.BaseTexture(BG);
  await tick();
  assert.equal(p.trap('preserveBitmap'), false);
  p.send({ live: LIVE });
  bt.draw();
  assert.equal(bt.resource.source.src, BLANK);
  assert.equal(bt.gl.got, s.canvas);
});

test('an image that is not PIXI\'s gets the still picture', async () => {
  const p = makePage(stub().lib);
  p.send({ bg: { url: PNG }, live: LIVE });
  const i = new p.box.Image();
  i.src = BG;
  await tick();
  assert.equal(i.src, PNG);
});

test('no WebGL, no file, or an error at the start: the still picture', async () => {
  const none = stub(); none.lib.create = () => null;
  const bad = stub({ frame() { throw new Error('shader'); } });
  for (const lib of [none.lib, null, bad.lib]) {
    const p = makePage(lib);
    p.send({ bg: { url: PNG }, live: LIVE });
    const bt = new p.BaseTexture(BG);
    await tick();
    assert.equal(bt.resource.source.src, PNG);
    assert.equal(p.trap('sfx'), false);
    assert.equal(p.stats.live.failed, true);
    assert.match(p.stats.errors.join(), /live background/);
  }
  assert.equal(bad.destroyed, 1);
});

test('an error while it runs: the game goes on with the still picture', async () => {
  for (const how of ['frame', 'lost']) {
    let n = 0;
    const s = stub({ frame() { if (how === 'frame' && ++n > 1) throw new Error('boom'); } }), p = makePage(s.lib);
    p.send({ bg: { url: PNG }, live: LIVE });
    const bt = new p.BaseTexture(BG), unseen = new p.BaseTexture(BG);
    await tick();
    bt.draw();
    if (how === 'lost') s.canvas.on.webglcontextlost();
    assert.equal(p.stats.live.failed, true);
    // first drawn after the stop: never our dead canvas (the graphics card would refuse that texture from then on)
    unseen.draw();
    assert.equal(unseen.gl.got, unseen.resource.source);
    // drawn before (PIXI knows its width): keeps its last frame until the still picture is there
    const ups = bt.gl.uploads;
    bt.gl.width = 960;
    bt.dirtyId++;
    bt.draw();
    assert.equal(bt.gl.uploads, ups);
    await tick();
    unseen.draw();
    assert.deepEqual(unseen.gl.got.drawn, [PNG]);
    bt.draw();
    assert.notEqual(bt.gl.got, s.canvas);
    assert.deepEqual(bt.gl.got.drawn, [PNG]);
    assert.equal(s.destroyed, 1);
    assert.match(p.stats.errors.join(), /live background stopped/);
    p.step(20); p.step(20);
    assert.equal(p.frames.length, 0);
    const next = new p.BaseTexture(BG);
    assert.equal(next.resource.source.src, PNG);
  }
});

test('hits: your own board only, also without sounds and with replaced or muted ones', () => {
  class AudioBufferSourceNode { connect() {} start() {} stop() {} }
  for (const sfx of [undefined, { map: { garbage_out_large: { file: null, vol: 0 }, damage_small: { file: 'a', vol: 1 } }, files: {} }]) {
    const s = stub(), p = makePage(s.lib, { AudioBufferSourceNode });
    p.send({ live: LIVE, sfx });
    assert.equal(p.trap('sfx'), true);
    const me = p.player(true), other = p.player(false), seeking = p.player(true, 0);
    assert.equal(p.trap('sfx'), false); // the class is known
    for (const n of ['garbage_out_large', 'garbage_out_large', 'damage_small_snowy', 'garbage_in_medium', 'clearline', 'harddrop', 'allclear']) assert.equal(me.sfx.Play(n), n);
    assert.deepEqual(s.hits, [['out', 1], ['in', 0.35], ['in', 0.13], ['line', 0.35], ['out', 1], ['clear', 1], ['all', 1]]);
    assert.equal(me.sfx.played.length, 7);
    s.hits.length = 0;
    p.step(31);
    other.sfx.Play('garbage_out_large');
    seeking.sfx.Play('garbage_out_large');
    assert.equal(s.hits.length, 0);
    me.sfx.Play('garbage_out_large');
    me.sfx.Play('combo_16_power'); me.sfx.Play('combo_1'); me.sfx.Play('clearquad');
    assert.equal(s.hits[0][0], 'out');
    assert.ok(s.hits[1][1] > s.hits[2][1]);
    assert.ok(s.hits.every(([k, v]) => ['in', 'out', 'clear', 'line'].includes(k) && v > 0 && v <= 1));
    assert.equal(p.stats.live.hits, 9);
  }
});

test('hits: a throwing scene does not reach the game; without reactions nothing listens', () => {
  const p = makePage(stub({ hit() { throw new Error('x'); } }).lib);
  p.send({ live: LIVE });
  assert.equal(p.player(true).sfx.Play('allclear'), 'allclear');
  const q = makePage(stub().lib);
  q.send({ live: { ...LIVE, react: false } });
  assert.equal(q.trap('sfx'), false);
});

test('B2B: only for a scene that shows it; your own board first, otherwise the one you watch; a break is a line clear, not a retry', async () => {
  const board = (p, local, full = true) => {
    const g = p.player(local);
    g.gsm = { destroyed: false, stats: { btb: 0, lines: 0 } };
    g.hm = { IsFullMode: () => full };
    g.sfx.Play('move');
    return g;
  };
  const start = async (over) => {
    const chain = [], s = stub({ chained: true, chain: (n, broke) => chain.push([n, broke]), ...over }), p = makePage(s.lib);
    p.send({ live: LIVE });
    const bt = new p.BaseTexture(BG);
    await tick();
    bt.draw();
    return { p, chain, go() { p.step(40); bt.draw(); return chain.splice(0); } };
  };
  const a = await start(), watched = board(a.p, false), tiny = board(a.p, false, false);
  tiny.gsm.stats.btb = 50;
  Object.assign(watched.gsm.stats, { btb: 7, lines: 20 });
  assert.deepEqual(a.go(), [[6, false]]);
  // your own game takes over; the other boards no longer count
  const me = board(a.p, true);
  watched.sfx.Play('move');
  assert.deepEqual(a.go(), [[0, false]]);
  Object.assign(me.gsm.stats, { btb: 11, lines: 40 });
  assert.deepEqual(a.go(), [[10, false]]);
  assert.deepEqual(a.go(), []); // nothing new, nothing sent
  Object.assign(me.gsm.stats, { btb: 0, lines: 41 });
  assert.deepEqual(a.go(), [[0, true]]);
  Object.assign(me.gsm.stats, { btb: 12, lines: 60 });
  a.go();
  Object.assign(me.gsm.stats, { btb: 0, lines: 0 }); // started over
  assert.deepEqual(a.go(), [[0, false]]);
  Object.assign(me.gsm.stats, { btb: 12, lines: 60 });
  a.go();
  me.lm.H.stopgame = true; // the game is over: no break, and the watched board is free again
  assert.deepEqual(a.go(), [[0, false]]);
  watched.sfx.Play('move');
  assert.deepEqual(a.go(), [[6, false]]);
  // a scene without it is never asked, and a changed game doesn't stop the background
  const b = await start({ chained: false });
  board(b.p, true).gsm.stats.btb = 20;
  assert.deepEqual(b.go(), []);
  const c = await start(), odd = board(c.p, true);
  Object.defineProperty(odd.gsm, 'stats', { get() { throw new Error('changed'); } });
  c.go();
  assert.equal(c.p.stats.live.failed, false);
  assert.match(c.p.stats.errors.join(), /B2B/);
});

test('danger and drops: only when they are chosen', () => {
  const names = ['damage_alert', 'warning', 'hyperalert', 'harddrop'];
  const run = (over) => {
    const s = stub(), p = makePage(s.lib);
    p.send({ live: { ...LIVE, ...over } });
    const me = p.player(true), other = p.player(false);
    for (const n of names) { other.sfx.Play(n); me.sfx.Play(n); }
    return s.hits.map((h) => h[0]);
  };
  assert.deepEqual(run({}), ['danger', 'danger', 'danger']);
  assert.deepEqual(run({ reactDanger: false, reactDrop: true }), ['drop']);
});

test('scenes with your own picture: the picture is sent once, also when it is turned off; without one the scene is off', () => {
  const live = { on: true, id: 'resim-su' }, get = (bg, l = live) => payload.buildFrom({ live: l, bg });
  for (const enabled of [true, false]) {
    const d = get({ url: PNG, enabled });
    assert.equal(d.live.image, PNG);
    assert.equal(d.bg, null);
  }
  assert.equal(get({ url: PNG }, { on: true, id: 'uzay' }).live.image, undefined);
  assert.equal(get({ url: PNG }, { on: true, id: 'uzay' }).bg.url, PNG);
  for (const bg of [undefined, null, {}, { url: 'https://example.com/a.png' }]) assert.equal(get(bg).live, null);
  const long = (c) => 'data:image/png;base64,' + c.repeat(5000);
  assert.notEqual(payload.sig(get({ url: long('A') })), payload.sig(get({ url: long('B') })));
  assert.equal(payload.sig(get({ url: long('A') })), payload.sig(get({ url: long('A') })));
});

test('moving wallpaper: only the file\'s id goes to the game, bad ones are dropped, a new file needs a reload', () => {
  const live = { on: true, id: 'resim-sade' }, video = { id: 'video-abc', type: 'video/mp4', name: 'a.mp4', size: 5 };
  const get = (v, l = live) => payload.buildFrom({ live: l, bg: { url: PNG, video: v } });
  assert.deepEqual(get(video).live.video, { id: 'video-abc', type: 'video/mp4' });
  for (const v of [undefined, null, {}, { ...video, id: '../x' }, { ...video, type: 'text/html' }]) assert.ok(!('video' in get(v).live));
  assert.ok(!('video' in get(video, { on: true, id: 'uzay' }).live));
  assert.notEqual(payload.sig(get(video)), payload.sig(get({ ...video, id: 'video-abd' })));
  const c = (v) => clean({ bg: { url: PNG, video: v }, myBgs: [{ id: 'a', url: PNG, video: v }] });
  const kept = c({ ...video, extra: 1 }), out = c({ ...video, id: 'https://example.com' });
  const of = (r) => r.data || r.settings || r;
  assert.deepEqual(of(kept).bg.video, video);
  assert.deepEqual(of(kept).myBgs[0].video, video);
  assert.ok(!('video' in of(out).bg) && !('video' in of(out).myBgs[0]));
});

test('special wallpaper: a file is checked, its effects go to the game only with their own scene, and survive a backup', () => {
  const { wallpaper } = require(path.join(EXT, 'clean.js'));
  const glsl = 'vec3 scene(vec2 p, vec2 q, float C) { return pic(p); }';
  const file = { rakit: 'wallpaper', v: 1, name: 'Gift', by: 'me', color: '#ff0000', warp: [1, 9, 'x'], glsl, image: PNG, layers: [PNG] };
  const w = wallpaper(file);
  assert.deepEqual(w, { name: 'Gift', url: PNG, video: null, fx: { glsl, color: '#ff0000', warp: [1, 5, 0], layers: [PNG], by: 'me', desc: '' } });
  assert.deepEqual(wallpaper({ ...file, video: 'data:video/mp4;base64,AAAA' }).video, { type: 'video/mp4', data: 'AAAA' });
  const out = 'https://example.com/a.png';
  for (const bad of [{ rakit: 'x' }, { v: 2 }, { image: out }, { layers: [out] }, { layers: [PNG, PNG, PNG, PNG] }, { glsl: 'void main() {}' }, { glsl: glsl + ' '.repeat(70000) },
    { video: 'https://example.com/a.mp4' }, { video: 'data:text/html;base64,AAAA' }, { video: 'data:video/mp4;base64,<b>' }]) assert.equal(wallpaper({ ...file, ...bad }), null, JSON.stringify(bad).slice(0, 80));
  for (const bad of [null, [], 'x', {}]) assert.equal(wallpaper(bad), null);

  const bg = { url: PNG, fx: w.fx }, get = (id, b = bg) => payload.buildFrom({ live: { on: true, id }, bg: b }).live;
  assert.deepEqual(get('resim-ozel').fx, { glsl, color: '#ff0000', warp: [1, 5, 0], layers: [PNG] });
  assert.ok(!('fx' in get('resim-su')) && !('fx' in get('uzay')) && !('fx' in get('resim-ozel', { url: PNG })));
  assert.deepEqual(get('resim-ozel', { url: PNG, fx: { ...w.fx, layers: [out] } }).fx.layers, []);
  const kept = clean({ bg, myBgs: [{ id: 'a', url: PNG, fx: w.fx }] }).data;
  assert.deepEqual(kept.bg.fx, w.fx);
  assert.deepEqual(kept.myBgs[0].fx, w.fx);
  assert.ok(!('fx' in clean({ bg: { url: PNG, fx: { glsl: 5 } } }).data.bg));
});

test('special wallpaper: tools/wallpaper.js packs a folder', () => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rakbg-')), put = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  const { pack } = require('../tools/wallpaper.js');
  try {
    put('wallpaper.json', '{"name":"Test"}');
    put('scene.glsl', '// \u0131\u015f\u0131k\nvec3 scene(vec2 p, vec2 q, float C) { return pic(p) + lay1(p).rgb; }\n');
    assert.throws(() => pack(dir), /image/);
    put('image.png', 'x');
    put('layer2.png', 'y');
    assert.throws(() => pack(dir), /gap/);
    put('layer1.webp', 'z');
    const out = pack(dir);
    assert.equal(out.layers.length, 2);
    assert.ok(out.layers[0].startsWith('data:image/webp;base64,') && out.glsl.startsWith('vec3 scene'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a scene with your own picture falls back to that picture', async () => {
  const none = stub(); none.lib.create = () => null;
  const p = makePage(none.lib);
  p.send(payload.buildFrom({ live: { on: true, id: 'resim-su' }, bg: { url: PNG } }));
  const bt = new p.BaseTexture(BG);
  await tick();
  assert.equal(bt.resource.source.src, PNG);
});

test('moving wallpaper: the scene gets the file\'s bytes; without the file the picture stays', async () => {
  for (const bytes of [new Uint8Array([1, 2, 3]), null]) {
    const got = [], s = stub({ set: (n) => got.push(n) }), p = makePage(s.lib);
    p.document.addEventListener('tskin:music-get', (e) => {
      const q = JSON.parse(e.detail);
      assert.equal(q.id, 'video-abc');
      p.document.dispatchEvent(new CustomEvent('tskin:music-data', { detail: { req: q.req, bytes } }));
    });
    p.send(payload.buildFrom({ live: { on: true, id: 'resim-sade' }, bg: { url: PNG, video: { id: 'video-abc', type: 'video/webm' } } }));
    await tick();
    assert.equal(s.made, 1);
    assert.equal(p.stats.live.failed, false);
    assert.deepEqual(got.map((n) => [n.video.type, n.video.bytes.byteLength]), bytes ? [['video/webm', 3]] : []);
  }
});

test('while the scene is being built the dark picture is shown, then it starts by itself', async () => {
  let ready = false;
  const s = stub({ frame() { if (!ready) return false; s.frames++; return true; }, state: () => 'wait' }), p = makePage(s.lib);
  p.send({ live: LIVE });
  assert.equal(s.opts.async, true);
  const bt = new p.BaseTexture(BG);
  await tick();
  bt.draw();
  assert.equal(bt.gl.got, bt.resource.source);
  assert.equal(p.stats.live.readyMs, null);
  for (const f of p.timers.splice(0)) f();
  p.step(40); bt.draw();
  assert.equal(bt.gl.got, bt.resource.source);
  ready = true;
  for (const f of p.timers.splice(0)) f(); // ready without anything being drawn: the slow first frame happens here
  assert.equal(s.frames, 1);
  p.step(40); bt.draw();
  assert.equal(bt.gl.got, s.canvas);
});

test('a scene that cannot be built: the still picture', async () => {
  const s = stub({ frame: () => false, state: () => 'failed' }), p = makePage(s.lib);
  p.send({ bg: { url: PNG }, live: LIVE });
  const bt = new p.BaseTexture(BG);
  await tick();
  assert.equal(bt.resource.source.src, PNG);
  assert.equal(p.stats.live.failed, true);
  assert.equal(p.trap('sfx'), false);
});

test('too heavy: the canvas gets smaller twice, then 30 frames, and never goes back', async () => {
  const run = async (cost, delta, secs) => {
    const s = stub({ cost: () => cost.ms }), p = makePage(s.lib), seen = [];
    p.send({ live: LIVE });
    const bt = new p.BaseTexture(BG);
    await tick();
    bt.draw();
    for (let i = 0, t = 0; t < secs * 1000; i++) {
      const d = delta(i, t);
      t += d;
      p.step(d); bt.draw();
      if (s.canvas.width !== seen[seen.length - 1]) seen.push(s.canvas.width);
      cost.at && cost.at(t);
    }
    return { p, s, bt, seen };
  };
  const even = () => 10;
  // the scene alone is too much
  const cost = { ms: 20, at: (t) => { if (t > 60000) cost.ms = 0.1; } };
  const a = await run(cost, even, 90);
  assert.deepEqual(a.seen, [960, 720, 540]);
  assert.equal(a.p.stats.live.steps, 3);
  assert.equal(a.s.canvas.height, 304);
  assert.equal(a.bt.gl.width, -1); // PIXI is told to make the texture anew
  const from = a.s.frames;
  for (let i = 0; i < 100; i++) { a.p.step(10); a.bt.draw(); }
  assert.ok(Math.abs(a.s.frames - from - 30) <= 2);
  // the game stutters: only when the scene costs something, or that is not known
  const jerky = (_i, t) => (t < 12000 ? 10 : _i % 2 ? 10 : 30);
  assert.equal((await run({ ms: 3 }, jerky, 24)).p.stats.live.steps, 1);
  assert.equal((await run({ ms: 0 }, jerky, 24)).p.stats.live.steps, 1);
  assert.equal((await run({ ms: 0.4 }, jerky, 24)).p.stats.live.steps, 0);
  // a steady low frame rate (a frame limit) and pauses are fine
  assert.equal((await run({ ms: 3 }, () => 33, 60)).p.stats.live.steps, 0);
  assert.equal((await run({ ms: 3 }, (i) => (i % 40 ? 10 : 400), 60)).p.stats.live.steps, 0);
  // a hidden window that still gets a few slow frames
  const quiet = await run({ ms: 3 }, even, 14);
  quiet.p.document.hidden = true;
  for (let i = 0; i < 300; i++) { quiet.p.step(i % 2 ? 100 : 10); quiet.bt.draw(); }
  quiet.p.document.hidden = false;
  for (let i = 0; i < 800; i++) { quiet.p.step(10); quiet.bt.draw(); }
  assert.equal(quiet.p.stats.live.steps, 0);
});

test('the browser gets every scene, before inject.js', () => {
  const js = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).content_scripts[0].js;
  assert.equal(js[0], 'livebg.js');
  assert.equal(js[js.length - 1], 'inject.js');
  for (const f of js) assert.ok(fs.existsSync(path.join(EXT, f)), f);
});

test('scenes: each file adds itself, and only sends what changed to the graphics card', () => {
  const box = vm.createContext({ console });
  vm.runInContext(fs.readFileSync(path.join(EXT, 'livebg.js'), 'utf8'), box);
  for (const f of fs.readdirSync(path.join(EXT, 'scenes'))) {
    vm.runInContext(fs.readFileSync(path.join(EXT, 'scenes', f), 'utf8'), box);
    assert.ok(box.TSkinLive.has(f.slice(0, -3)), f);
    assert.match(f, /^[a-z-]{1,40}\.js$/);
  }
  let calls = [];
  const gl = new Proxy({}, { get: (_t, k) => (/^[A-Z_]+$/.test(k) ? k : k === 'isContextLost' ? () => false : k === 'getExtension' ? () => null
    : k === 'getUniformLocation' ? (_p, n) => n : (...a) => { calls.push([k, ...a]); return true; }) });
  const canvas = { width: 960, height: 540, getContext: () => gl, addEventListener() {}, removeEventListener() {} };
  const b = box.TSkinLive.create(canvas, 'uzay', {});
  const values = (n) => calls.filter((c) => c[0].startsWith('uniform') && c[1] === n);
  assert.equal(b.state(), 'ready');
  for (let i = 0; i < 5; i++) b.frame(i / 60);
  assert.equal(values('uAc').length, 1);
  assert.equal(values('uL').length, 1);
  calls = [];
  b.hit('line', 1); b.hit('all', 1); b.hit('danger', 1); b.hit('drop', 1); // drops are off
  for (let i = 5; i < 40; i++) b.frame(i / 60);
  const x = values('uX').pop();
  assert.ok(x[2] > 0 && x[3] > 0 && x[4] === 0 && x[5] > 0);
  for (let i = 0; i < 4000; i++) b.frame(1 + i / 60);
  calls = [];
  b.frame(100);
  assert.deepEqual(calls.filter((c) => c[0].startsWith('uniform')).map((c) => c[1]), ['uT']); // calm: only the clock moves
  // easy on the eyes: slower clock, slower rise, and the shader is told
  const last = (n) => values(n).pop();
  b.set({ speed: 0.5, soft: 1, dim: 0.4, sat: 0.75 });
  b.frame(100.1); const from = last('uT')[2];
  b.frame(100.2);
  assert.ok(Math.abs(last('uT')[2] - from - 0.05) < 1e-6);
  assert.deepEqual(last('uE').slice(2), [1, 0.4, 0.25]);
  const rise = (soft) => { b.set({ soft, strength: 0.7 }); for (let i = 0; i < 900; i++) b.frame(200 + soft * 100 + i / 60); b.hit('in', 1); b.frame(215.05 + soft * 100); return last('uL')[2]; };
  assert.ok(rise(1) < rise(0) * 0.5);
  b.destroy();
  assert.equal(b.frame(101), false);
});
