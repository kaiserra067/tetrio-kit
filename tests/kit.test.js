'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const EXT = path.join(__dirname, '..', 'extension');
const { clean, lost, newer } = require(path.join(EXT, 'clean.js'));
const payload = require(path.join(EXT, 'payload.js'));
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

test('import: links to other servers never get through', () => {
  const evil = 'https://evil.example/x.png';
  const { data } = clean({
    skin: { name: 'x', minos: { type: 'tetrio', hd: evil, uhd: evil } },
    mySkins: [{ id: 'a', name: 'a', minos: { type: 'tetrio', hd: evil, uhd: evil } }],
    bg: { enabled: true, data: evil, url: evil }, myBgs: [{ id: 'b', data: evil }], garbage: { data: evil }, junk: evil
  });
  assert.ok(!JSON.stringify(data).includes('evil.example'));
});

test('import: valid settings are kept, wrong types are not', () => {
  const { data } = clean({
    game: { skipEnd: true, centerSelf: 'yes', fpsCap: 240 }, gameTr: { on: true, lang: 'tr' }, lang: 'tr',
    skin: { name: 'x', minos: { type: 'tetrio', hd: PNG, uhd: PNG } }
  });
  assert.deepEqual({ ...data.game }, { skipEnd: true, fpsCap: 240 });
  assert.deepEqual({ ...data.gameTr }, { on: true, lang: 'tr' });
  assert.equal(data.skin.minos.hd, PNG);
});

test('import: garbage input does not throw', () => {
  for (const v of [{}, { game: null, skin: 5, sfx: [], mySkins: {} }, { gameTr: { on: 1, lang: 'xx' } }]) assert.ok(clean(v).data);
});

test('import: a file without settings is recognized as empty', () => {
  for (const v of [{}, { foo: 1, skin: { minos: 5 } }]) assert.equal(Object.keys(clean(v).data).length, 0);
});

test('import: says what would be lost', () => {
  const img = (n) => ({ type: 'tetrio', hd: PNG + n, uhd: PNG + n });
  const now = {
    mySkins: [{ id: 'a', minos: img(1), ghost: null }, { id: 'b', minos: img(2), ghost: null }],
    myGhosts: [{ id: 'g', ghost: img(3) }], myBgs: [{ id: 'x', url: PNG }], sfx: { map: { move: {}, hold: {} } }
  };
  assert.deepEqual(lost(now, { board: {} }), { skins: 2, ghosts: 1, backgrounds: 1, sounds: 2 });
  assert.deepEqual(lost(now, now), { skins: 0, ghosts: 0, backgrounds: 0, sounds: 0 });
  // the same picture under another id counts as there
  assert.equal(lost(now, { mySkins: [{ id: 'z', minos: img(1), ghost: null }] }).skins, 1);
  assert.deepEqual(lost({}, {}), { skins: 0, ghosts: 0, backgrounds: 0, sounds: 0 });
});

test('newer() compares version numbers, not text', () => {
  assert.equal(newer('1.14.0', '1.9.0'), true);
  assert.equal(newer('1.14.0', '1.14.0'), false);
  assert.equal(newer('1.9.9', '1.14.0'), false);
});

test('reload light: only settings the game uses change the fingerprint', () => {
  const sig = (s) => payload.sig(payload.buildFrom(s));
  assert.equal(sig({}), sig({ lang: 'tr', needsReload: true }));
  assert.equal(sig({}), sig({ gameTr: { on: true, lang: 'tr' } })); // applies live
  assert.notEqual(sig({}), sig({ game: { skipEnd: true } }));
});

test('garbage from the skin: one option with a color, the three old options still work', () => {
  const garbage = (g) => payload.buildFrom({ garbage: { enabled: true, ...g } }).garbage;
  const skin = (tone) => ({ preset: 'skin', tone, tile: null, tileDark: null });
  for (const t of ['black', 'gray', 'red', '#3a56b8']) assert.deepEqual({ ...garbage({ preset: 'skin', tone: t }) }, skin(t));
  for (const t of ['black', 'gray', 'red']) assert.deepEqual({ ...garbage({ preset: 'skin-' + t }) }, skin(t));
  assert.deepEqual({ ...garbage({ preset: 'skin', tone: 'url(x)' }) }, skin('black'));
  assert.equal(garbage({ preset: 'skin', tone: 'red', enabled: false }), null);
  assert.equal(garbage({ preset: 'tetrio-black' }).preset, 'tetrio-black');
  assert.equal(garbage({ preset: 'skin-pink' }), null);
  // import keeps the color, but only a real one
  assert.equal(clean({ garbage: { preset: 'skin', tone: '#3a56b8' } }).data.garbage.tone, '#3a56b8');
  assert.equal(clean({ garbage: { preset: 'skin', tone: 'https://evil.example' } }).data.garbage.tone, null);
});

test('garbage color by height: one color per row from the bottom, sent only when on', () => {
  const fade = (f, more) => payload.buildFrom({ garbage: { preset: 'default', enabled: true, fade: f, ...more } }).garbageFade;
  const two = { on: true, style: 'two', from: '#000000', to: '#ff0000', rows: 11 };
  assert.equal(fade(two).length, 11);
  assert.deepEqual([0, 5, 10].map((i) => fade(two)[i]), ['#000000', '#800000', '#ff0000']);
  assert.equal(fade({ ...two, on: false }), null);
  assert.equal(fade(two, { enabled: false }), null);
  assert.equal(payload.buildFrom({}).garbageFade, null);
  assert.equal(payload.buildFrom({ garbage: { preset: 'default', enabled: true, fade: two } }).garbage, null); // the blocks stay the skin's own
  const rainbow = fade({ on: true, style: 'rainbow', rows: 20 });
  assert.equal(new Set(rainbow).size, 20);
  assert.deepEqual(fade({ on: true, style: 'rainbow', rows: 20, flip: true }), [...rainbow].reverse());
  // odd values from a file made by someone else
  assert.deepEqual(clean({ garbage: { preset: 'default', fade: { on: 1, style: 'x', from: 'url(x)', to: '#00ff00', rows: 1e9, junk: 1 } } }).data.garbage.fade,
    { on: true, style: 'two', from: '#000000', to: '#00ff00', flip: false, rows: 20 });
  assert.equal(fade({ on: true, rows: 'x' }).length, payload.FADE_DEFAULT.rows);
});

test('designs: sent to the game with their grid, unless another grid was picked', () => {
  const theme = { id: 'neon', queue: PNG, board: PNG, frame: ['#29e6ff', '#ff3dbb'], bg: ['#000000', '#1a0630'], cell: PNG, color: '#8a5cff', own: {} };
  const p = payload.buildFrom({ theme });
  assert.deepEqual({ ...p.theme }, { queue: PNG, board: PNG, frame: theme.frame, bg: theme.bg });
  assert.deepEqual({ ...p.board.grid }, { cell: PNG, cell2: null, sheet: null, color: '#8a5cff' });
  const grid = (g) => payload.buildFrom({ theme, board: { grid: g } }).board.grid;
  assert.equal(grid({ style: 'default', color: '#ff0000' }).color, '#ff0000');
  assert.equal(grid({ style: 'dots', cell: PNG + 'AAAA' }).cell, PNG + 'AAAA');
  assert.equal(grid({ style: 'dots', cell: PNG }).color, '#8a5cff');
  assert.equal(grid({ style: 'custom', custom: PNG }).color, null); // uploaded grids keep their own colors
  for (const t of [null, { id: 'default' }, { ...theme, queue: 'https://evil.example/x.png' }]) {
    assert.equal(payload.buildFrom({ theme: t }).theme, null);
    assert.equal(payload.buildFrom({ theme: t }).board, null);
  }
  const { data } = clean({ theme: { ...theme, board: 'https://evil.example/x.png', own: { image: 'https://evil.example/y.png', sheet: true, top: 'x' } } });
  assert.ok(!JSON.stringify(data).includes('evil.example'));
  assert.deepEqual({ id: data.theme.id, sheet: data.theme.own.sheet, top: data.theme.own.top }, { id: 'default', sheet: false, top: '#59a8ff' });
  assert.equal(clean({ theme }).data.theme.queue, PNG);
});

test('every design has its picture and translations', () => {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(EXT, 'theme.js'), 'utf8'), texts = fs.readFileSync(path.join(EXT, 'i18n-data.js'), 'utf8');
  const themes = new Function('return ' + /const THEMES = (\[[\s\S]*?\n  \]);/.exec(src)[1])();
  assert.equal(themes.length, 6);
  for (const { id, name, sub, edge } of themes) {
    assert.ok(texts.includes(`[${JSON.stringify(name)},`) && texts.includes(`[${JSON.stringify(sub)},`), id);
    if (!edge) continue;
    const png = fs.readFileSync(path.join(EXT, 'presets', 'themes', id + '.png'));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512], id);
  }
});

test('the garbage color code is the same in inject.js and skinlib.js', () => {
  const part = (f) => /\/\/ >>> garbage colors[\s\S]+\/\/ <<< garbage colors/.exec(require('fs').readFileSync(path.join(EXT, f), 'utf8'))[0];
  assert.equal(part('inject.js'), part('skinlib.js'));
});

test('every community skin has its file, credit, preview and translations', () => {
  const fs = require('fs');
  const root = path.join(__dirname, '..');
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const src = read('extension/popup.js');
  const list = (name) => new Function('OGA',
    'return ' + new RegExp(`const ${name} = (\\[[\\s\\S]*?\\n\\]);`).exec(src)[1].replace(/\w+_PALETTE/g, '0'))('');
  const texts = read('extension/i18n-data.js');
  const translated = (s) => texts.includes(`["${s}",`);
  const community = list('COMMUNITY');
  assert.equal(community.length, 44);
  for (const [id, file, name, desc, author] of community) {
    const png = fs.readFileSync(path.join(root, 'extension/presets/skins', file + '.png'));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512], id);
    assert.ok(read('extension/presets/skins/CREDITS.txt').includes(file + '.png'), id + ' credit');
    assert.ok(read('README.md').includes(`docs/skins/${file}.png`) && read('README.md').includes(author), id + ' README');
    assert.ok(translated(name) && translated(desc), id + ' texts');
  }
  for (const [id, name, desc] of list('STYLED')) assert.ok(translated(name) && translated(desc), id + ' texts');
});

test('settings that make no sense do not stop the others from reaching the game', () => {
  const p = payload.buildFrom({ music: { enabled: true, files: { a: {} }, playlist: 'x' }, garbage: 5, theme: 'x', board: { grid: 1 }, game: { skipEnd: true } });
  assert.equal(p.music, null);
  assert.equal(p.game.skipEnd, true);
});

test('defaults: skipping banners is off, the F5 question is on', () => {
  const p = JSON.stringify(payload.buildFrom({}));
  assert.match(p, /"skipEnd":false/);
  assert.match(p, /"reloadGuard":true/);
});

test('game translation is off until it is turned on', () => {
  const box = {};
  const fs = require('fs');
  const code = fs.readFileSync(path.join(EXT, 'gamelang-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(EXT, 'gamelang.js'), 'utf8');
  let observing = 0;
  const Observer = class { observe() { observing++; } disconnect() {} takeRecords() { return []; } };
  new Function('globalThis', 'chrome', 'MutationObserver', code)(box, undefined, Observer); // like tskin-preload.js
  assert.equal(typeof box.TSkinGameLang.set, 'function');
  box.TSkinGameLang.set(null);
  box.TSkinGameLang.set({ on: false, lang: 'tr' });
  assert.equal(observing, 0); // while it is off it doesn't even look at the page
});

test('match labels: the chosen language is handed over, and taken back when off', () => {
  const box = {};
  const fs = require('fs');
  const code = fs.readFileSync(path.join(EXT, 'gamelang-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(EXT, 'gamelang.js'), 'utf8');
  const sent = [];
  const doc = { addEventListener() {}, removeEventListener() {}, dispatchEvent: (e) => { if (e.type === 'tskin:hud') sent.push(JSON.parse(e.detail)); } };
  const Observer = class { observe() {} disconnect() {} takeRecords() { return []; } };
  const Event = class { constructor(type, o) { this.type = type; this.detail = o.detail; } };
  new Function('globalThis', 'chrome', 'MutationObserver', 'document', 'CustomEvent', code)(box, undefined, Observer, doc, Event);
  box.TSkinGameLang.set({ on: true, lang: 'tr' });
  const last = sent.at(-1);
  assert.equal(last.lang, 'tr');
  assert.equal(Object.fromEntries(last.rows).ATTACK, 'SALDIRI');
  assert.equal(Object.fromEntries(last.rows)['# COMBO'], '# KOMBO');
  box.TSkinGameLang.set({ on: false, lang: 'tr' });
  assert.equal(sent.at(-1), null);
});

test('a grid with its colors painted in is not painted over, and its options survive an import', () => {
  const cell = 'data:image/png;base64,AAAA';
  const grid = { style: 'cat', cell, color: '#ff0000', coloring: 'pastel', baked: true };
  assert.equal(payload.buildFrom({ board: { grid } }).board.grid.color, null);
  assert.equal(payload.buildFrom({ board: { grid: { ...grid, baked: false } } }).board.grid.color, '#ff0000');
});

test('every ready wallpaper has both files and a translated name', () => {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8'), texts = fs.readFileSync(path.join(EXT, 'i18n-data.js'), 'utf8');
  const list = new Function('return ' + /const READY_BGS = (\[[\s\S]*?\n\]);/.exec(src)[1])();
  assert.ok(list.length >= 1);
  for (const [id, name] of list) {
    for (const f of [id, id + '-s']) assert.ok(fs.existsSync(path.join(EXT, 'presets/bg', f + '.webp')), f);
    assert.ok(texts.includes(`["${name}",`), name);
  }
});
