// RA Kit for TETR.IO — runs on every page load, before the game's code (added by main.js).
// In TETR.IO Desktop page isolation is off (contextIsolation: false): this code runs in the same world as the game.
// As a sandboxed preload it can't read files; it asks main.js for the settings and the add-on's code.
(() => {
  if (typeof location === 'undefined' || location.hostname !== 'tetr.io') return; // loading / error screen
  const { ipcRenderer } = require('electron');
  const log = (m) => { try { ipcRenderer.send('tskin:log', m); } catch (_) { /* ignore */ } };

  let boot = null;
  try { boot = ipcRenderer.sendSync('tskin:boot'); } catch (e) { log('could not get settings: ' + e.message); }
  if (!boot || !boot.inject) return;

  // Pass the settings to the add-on (what bridge.js does in the browser). inject.js adds styles to the page
  // when the settings arrive, so we don't send them before the page root exists.
  const whenRoot = (fn) => {
    if (document.documentElement) return fn();
    const mo = new MutationObserver(() => {
      if (!document.documentElement) return;
      mo.disconnect();
      fn();
    });
    mo.observe(document, { childList: true });
  };
  const send = () => whenRoot(() => {
    const detail = boot.payload;
    boot.payload = null; // megabytes of pictures and sounds: not needed twice
    if (detail) document.dispatchEvent(new CustomEvent('tskin:data', { detail }));
  });
  document.addEventListener('tskin:request', send);

  // The game's own language (gamelang.js). Its globals go into "box", not into the game's window.
  try {
    let box = null;
    const set = (v) => {
      if (!box && !(v && v.on)) return; // off: the word lists aren't even loaded
      try {
        if (!box) {
          box = {};
          new Function('globalThis', 'chrome', (boot.gameLang || ipcRenderer.sendSync('tskin:gamelang')) + '\n//# sourceURL=tetrio-skin/gamelang.js')(box, undefined);
          boot.gameLang = null;
        }
        box.TSkinGameLang.set(v);
      } catch (e) { log('game language failed: ' + e.message); }
    };
    whenRoot(() => set(boot.gameTr));
    ipcRenderer.on('tskin:gametr', (_e, v) => set(v)); // changed in the panel
  } catch (e) {
    log('gamelang.js failed: ' + e.message);
  }

  // Music files are large, so they aren't in the payload: inject.js asks for one when the game wants to play it.
  // main.js reads it from the settings folder (music\<id>); the bytes are handed over as they are (same world).
  document.addEventListener('tskin:music-get', (e) => {
    let q = null;
    try { q = JSON.parse(e.detail); } catch (_) { return; }
    if (!q || typeof q.id !== 'string') return;
    const reply = (bytes) => document.dispatchEvent(new CustomEvent('tskin:music-data', { detail: { req: q.req, bytes: bytes || null } }));
    ipcRenderer.invoke('tskin:music-read', q.id).then(reply, () => reply(null));
  });

  // The animated background (livebg.js and the chosen scene): inject.js takes its global over and removes it from the page
  if (boot.live) {
    try { (0, eval)(boot.live + '\n//# sourceURL=tetrio-skin/livebg.js'); } catch (e) { log('livebg.js failed: ' + e.message); }
    boot.live = null;
  }

  try {
    (0, eval)(boot.inject + '\n//# sourceURL=tetrio-skin/inject.js'); // run in the page's global scope
    boot.inject = null;
    log('add-on loaded, version ' + boot.version);
  } catch (e) {
    log('inject.js failed: ' + e.message);
    return;
  }

  // "F9 for settings" reminder in the corner during the first few launches
  try {
    const n = Number(localStorage.getItem('tskinF9Hint')) || 0;
    if (n < 3) {
      localStorage.setItem('tskinF9Hint', String(n + 1));
      window.addEventListener('DOMContentLoaded', () => {
        const d = document.createElement('div');
        d.textContent = boot.hint || 'RA Kit for TETR.IO: F9 for settings';
        d.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;pointer-events:none;' +
          'background:rgba(18,18,26,.92);color:#fff;font:600 14px sans-serif;padding:10px 14px;' +
          'border-radius:8px;border:1px solid #7a6cf0;transition:opacity .6s';
        document.body.appendChild(d);
        setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 700); }, 8000);
      });
    }
  } catch (_) { /* ignore */ }

  // To check it works: write the counters to the log after a while
  if (!boot.log) return;
  const dump = (when) => {
    try { log(when + ' counters: ' + JSON.stringify(window.__tskin && window.__tskin.stats)); } catch (_) { /* ignore */ }
  };
  setTimeout(() => dump('15 s'), 15000);
  setTimeout(() => dump('2 min'), 120000);
})();
