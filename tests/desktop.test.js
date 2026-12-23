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
ipcMain.emit('tskin:boot', {}); // the game page asks for its settings
w.emit('focus');
process.stdout.write(JSON.stringify({ cursorFix: app.commandLine.list.includes('disable-direct-composition'), altTabFix: started.includes('powershell.exe') }));
process.exit(0);
`;
const start = (settings, others = {}) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'rakit-'));
  try {
    if (settings != null) {
      fs.mkdirSync(path.join(home, 'tetrio-skin'));
      fs.writeFileSync(path.join(home, 'tetrio-skin', 'settings.json'), settings);
    }
    for (const [f, v] of Object.entries(others)) fs.writeFileSync(path.join(home, f), JSON.stringify(v));
    const r = spawnSync(process.execPath, ['-e', RUN, MAIN, home], { encoding: 'utf8' });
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
