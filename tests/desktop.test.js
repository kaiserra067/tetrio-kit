'use strict';
// desktop/app/main.js with a stand-in for Electron: which Windows fixes start with which settings file
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const MAIN = path.join(__dirname, '..', 'desktop', 'app', 'main.js');

const RUN = `
const Module = require('module'), EventEmitter = require('events'), cp = require('child_process');
const [main, home] = process.argv.slice(1);
Object.defineProperty(process, 'platform', { value: 'win32' });
process.resourcesPath = home;
const app = Object.assign(new EventEmitter(), {
  getPath: () => home, getVersion: () => '0', userAgentFallback: '', whenReady: () => new Promise(() => {}), getSystemLocale: () => 'en', quit() {}, exit() {},
  commandLine: { list: [], appendSwitch(s) { this.list.push(s); } }
});
const ipcMain = Object.assign(new EventEmitter(), { handle() {} });
const load = Module._load;
Module._load = function (id, ...rest) {
  return id === 'electron' ? { app, ipcMain, session: {}, dialog: {}, shell: {}, BrowserWindow: { getAllWindows: () => [] } } : load.call(this, id, ...rest);
};
const started = [];
cp.spawn = (file) => { started.push(file); const p = new EventEmitter(); p.stdin = Object.assign(new EventEmitter(), { write() {}, end() {} }); p.stdout = new EventEmitter(); return p; };
require(main);
const w = Object.assign(new EventEmitter(), { isDestroyed: () => false, isFullScreen: () => true, getNativeWindowHandle: () => Buffer.alloc(8), webContents: new EventEmitter() });
app.emit('browser-window-created', {}, w);
const page = {};
if (process.env.NO_LIVEBG) { // an old or half-copied install
  const fs = require('fs'), rf = fs.readFileSync;
  fs.readFileSync = (f, ...a) => { if (String(f).endsWith('livebg.js')) throw new Error('ENOENT'); return rf(f, ...a); };
}
ipcMain.emit('tskin:boot', page); // the game page asks for its settings
const b = page.returnValue || {};
w.emit('focus');
const words = {};
ipcMain.emit('tskin:gamelang', words); // the translation was turned on while the game runs
process.stdout.write(JSON.stringify({ cursorFix: app.commandLine.list.includes('disable-direct-composition'), altTabFix: started.includes('powershell.exe'),
  inject: (b.inject || '').length, live: b.live === undefined ? null : b.live.length, scenes: (b.live || '').split('\\n').filter((l) => l.replace(';', '').startsWith('TSkinLive.add(')).length, gameLang: (b.gameLang || '').length, words: words.returnValue, sig: b.sig,
  payload: b.payload || null }), () => process.exit(0)); // on Linux an exit right away would cut the text off
`;
const start = (settings, others = {}, env = {}) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rakit-'));
  try {
    if (settings != null) {
      fs.mkdirSync(path.join(home, 'tetrio-skin'));
      fs.writeFileSync(path.join(home, 'tetrio-skin', 'settings.json'), settings);
    }
    for (const [f, v] of Object.entries(others)) fs.writeFileSync(path.join(home, f), JSON.stringify(v));
    const r = spawnSync(process.execPath, ['-e', RUN, MAIN, home], { encoding: 'utf8', env: { ...process.env, ...env } });
    assert.equal(r.status, 0, r.stderr);
    return { ...JSON.parse(r.stdout), files: fs.existsSync(path.join(home, 'tetrio-skin')) ? fs.readdirSync(path.join(home, 'tetrio-skin')) : [] };
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
};
const file = (data) => JSON.stringify({ app: 'tetrio-skin', version: '1.14.0', data });

test('Windows fixes: the player\'s choice is kept', () => {
  const off = start(file({ lang: 'tr', desktop: { cursorFix: false, altTabFix: false } }));
  assert.equal(off.cursorFix, false);
  assert.equal(off.altTabFix, false);
  const on = start(file({ lang: 'tr', desktop: { cursorFix: true, altTabFix: true } }));
  assert.equal(on.cursorFix, true);
  assert.equal(on.altTabFix, true);
});

test('Windows fixes: off on a new install until they are asked about', () => {
  const r = start(null);
  assert.equal(r.cursorFix, false);
  assert.equal(r.altTabFix, false);
});

test('Windows fixes: off with a damaged settings file, which is kept', () => {
  const r = start('{"app":"tetrio-skin","data":{"desktop":{"cursorFix":false,"altTab');
  assert.equal(r.cursorFix, false);
  assert.equal(r.altTabFix, false);
  assert.ok(r.files.includes('settings.broken.json'));
});

test('cursor fix: only for people who play in fullscreen, or switched it on by hand', () => {
  const day = 864e5;
  const run = (desktop, lastFullscreen, config = {}) => start(file({ lang: 'tr', desktop }), { 'tetrio-skin/display.json': { lastFullscreen }, 'config.json': config }).cursorFix;
  assert.equal(run({ cursorFix: true }, 0), false);
  assert.equal(run({ cursorFix: true }, Date.now() - 3 * day), true);
  assert.equal(run({ cursorFix: true }, Date.now() - 30 * day), false);
  assert.equal(run({ cursorFix: true }, 0, { 'window-fullscreen': true }), true);
  assert.equal(run({ cursorFix: true, cursorFixAlways: true }, 0), true);
  assert.equal(run({ cursorFix: false }, Date.now(), { 'window-fullscreen': true }), false);
});

test('live background: its code is only sent when it is on, and a missing file does not stop the add-on', () => {
  const on = file({ lang: 'tr', live: { on: true, id: 'uzay' } });
  const a = start(on), b = start(file({ lang: 'tr', live: { on: false, id: 'uzay' } })), c = start(on, {}, { NO_LIVEBG: '1' });
  assert.ok(a.live > 1000 && a.inject > 1000);
  assert.equal(JSON.parse(a.payload).live.id, 'uzay');
  assert.equal(a.scenes, 1); // only the chosen one
  assert.equal(b.live, 0);
  assert.equal(JSON.parse(b.payload).live, null);
  assert.equal(c.live, 0);
  assert.ok(c.inject > 1000 && c.payload);
  assert.equal(JSON.parse(c.payload).live, null);
  assert.equal(c.sig, a.sig); // the panel must not ask for a reload again and again
  const PNG = 'data:image/png;base64,iVBORw0KGgo=';
  // a special wallpaper: its effects are in the settings, the add-on only brings the scene that draws them
  const fx = { glsl: 'vec3 scene(vec2 p, vec2 q, float C) { return pic(p); }', warp: [0, 0, 0], layers: [PNG] };
  const e = start(file({ lang: 'tr', live: { on: true, id: 'resim-ozel' }, bg: { url: PNG, fx } }));
  assert.equal(e.scenes, 1);
  assert.equal(JSON.parse(e.payload).live.fx.glsl, fx.glsl);
  for (const id of ['no-such-scene', 'resim-no-such-scene', '../inject']) {
    const d = start(file({ lang: 'tr', live: { on: true, id }, bg: { url: PNG } }));
    if (id[0] === '.') { assert.equal(JSON.parse(d.payload).live.id, 'akis'); continue; }
    assert.equal(d.live, 0);
    assert.equal(JSON.parse(d.payload).live, null);
    assert.equal(JSON.parse(d.payload).bg.url, PNG);
  }
});

test('the word lists of the game language are only sent when it is on', () => {
  const off = start(file({ lang: 'tr', gameTr: { on: false, lang: 'tr' } }));
  assert.equal(off.gameLang, 0);
  new Function('globalThis', 'chrome', off.words); // compiles, as in tskin-preload.js
  assert.ok(off.words.length > 100000 && off.words.includes('TSkinGameLang'));
  assert.ok(start(file({ lang: 'tr', gameTr: { on: true, lang: 'tr' } })).gameLang > 100000);
});

test('page preload: livebg.js runs before inject.js, a damaged one does not stop the add-on', () => {
  const vm = require('vm');
  const code = fs.readFileSync(path.join(MAIN, '..', 'tskin-preload.js'), 'utf8');
  for (const [live, seen] of [['globalThis.TSkinLive = 7;', 7], ['globalThis.TSkinLive = {', undefined], ['', undefined]]) {
    const logs = [];
    const boot = { inject: 'globalThis.seen = globalThis.TSkinLive; globalThis.ran = true;', live, payload: '{}', gameLang: '', gameTr: null, version: '0' };
    const box = {
      location: { hostname: 'tetr.io' }, document: { documentElement: {}, addEventListener() {} }, localStorage: { getItem: () => '9' },
      require: () => ({ ipcRenderer: { send: (_c, m) => logs.push(m), sendSync: () => boot, on() {}, invoke: async () => null } })
    };
    vm.runInNewContext(code, box);
    assert.equal(box.ran, true);
    assert.equal(box.seen, seen);
    assert.equal(logs.some((m) => m.startsWith('livebg.js failed')), live.endsWith('{'));
    assert.equal(boot.live || null, null); // not kept in memory
  }
});

test('page preload: the game language turned on later asks for its word lists', () => {
  const vm = require('vm');
  const code = fs.readFileSync(path.join(MAIN, '..', 'tskin-preload.js'), 'utf8');
  const asked = [], on = {};
  const answers = { 'tskin:boot': { inject: '1', live: '', payload: '{}', gameLang: '', gameTr: null, version: '0' },
    'tskin:gamelang': 'globalThis.TSkinGameLang = { set: (v) => v.seen.push(v.lang) };' };
  vm.runInNewContext(code, {
    location: { hostname: 'tetr.io' }, document: { documentElement: {}, addEventListener() {} }, localStorage: { getItem: () => '9' },
    require: () => ({ ipcRenderer: { send() {}, sendSync: (c) => { asked.push(c); return answers[c]; }, on: (c, f) => { on[c] = f; }, invoke: async () => null } })
  });
  assert.deepEqual(asked, ['tskin:boot']);
  const seen = [];
  on['tskin:gametr'](null, { on: true, lang: 'tr', seen });
  on['tskin:gametr'](null, { on: true, lang: 'de', seen });
  assert.deepEqual(asked, ['tskin:boot', 'tskin:gamelang']); // once
  assert.deepEqual(seen, ['tr', 'de']);
});

test('profiles are files of their own next to settings.json', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rakit-'));
  const run = `
    const Module = require('module'), EventEmitter = require('events'), fs = require('fs'), path = require('path');
    const [main, home] = process.argv.slice(1), on = {};
    process.resourcesPath = home;
    require('child_process').spawn = () => { const p = new EventEmitter(); p.stdin = Object.assign(new EventEmitter(), { write() {}, end() {} }); p.stdout = new EventEmitter(); return p; };
    const app = Object.assign(new EventEmitter(), { getPath: () => home, getVersion: () => '0', userAgentFallback: '', whenReady: () => new Promise(() => {}), getSystemLocale: () => 'en', quit() {}, exit() {}, commandLine: { appendSwitch() {} } });
    const load = Module._load;
    Module._load = function (id, ...rest) {
      return id === 'electron' ? { app, ipcMain: Object.assign(new EventEmitter(), { handle: (n, f) => { on[n] = f; } }), session: {}, dialog: {}, shell: {}, BrowserWindow: { getAllWindows: () => [] } } : load.call(this, id, ...rest);
    };
    const sent = [], sender = { send: (c, v) => sent.push(v) };
    const m = new Module(main, null);
    m.filename = main;
    m.paths = Module._nodeModulePaths(path.dirname(main));
    m._compile(fs.readFileSync(main, 'utf8') + '\\n;global.setPanel = (p) => { panel = p; pstore = {}; };', main);
    setPanel({ isDestroyed: () => false, webContents: sender });
    const call = (n, ...a) => on['tskin:st-' + n]({ sender }, ...a), dir = path.join(home, 'tetrio-skin', 'profiles');
    const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []), out = {};
    const one = { settings: { board: { zoom: 0.8 } }, files: {} };
    call('set', { prof_a: one, 'prof_undo-all': one, 'prof_../../x': one, profiles: { list: [{ id: 'a' }] } });
    out.set = files();
    out.back = call('get', ['prof_a', 'prof_gone', 'profiles']);
    out.all = Object.keys(call('get', null)).sort();
    out.news = sent[0].prof_a;
    call('remove', ['prof_a']);
    out.removed = files();
    call('clear');
    out.cleared = files();
    process.stdout.write(JSON.stringify(out), () => process.exit(0));
  `;
  try {
    const r = spawnSync(process.execPath, ['-e', run, MAIN, home], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.deepEqual(out.set, ['a.json', 'undo-all.json']);
    assert.deepEqual(out.back, { prof_a: { settings: { board: { zoom: 0.8 } }, files: {} }, profiles: { list: [{ id: 'a' }] } });
    assert.ok(out.all.includes('profiles') && !out.all.includes('prof_a')); // not in settings.json
    assert.deepEqual(out.news, { newValue: '(file)' });
    assert.deepEqual(out.removed, ['undo-all.json']);
    assert.deepEqual(out.cleared, []);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});
