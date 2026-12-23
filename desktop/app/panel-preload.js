// RA Kit for TETR.IO — desktop settings window (F9).
// The settings panel is the same as the browser extension's popup (panel\popup.html); the
// chrome.storage / chrome.tabs / chrome.runtime it uses are wired to main.js here:
//   - settings are saved to %APPDATA%\tetrio-desktop\tetrio-skin\settings.json
//   - the "Reload TETR.IO" button reloads the game window
(() => {
  const { ipcRenderer } = require('electron');
  const info = ipcRenderer.sendSync('tskin:panel-info') || {};

  const cb = (args) => (typeof args[args.length - 1] === 'function' ? args[args.length - 1] : null);
  const wrap = (p, args) => {
    const f = cb(args);
    if (f) p.then((v) => f(v), () => f());
    return p;
  };

  const listeners = new Set();
  ipcRenderer.on('tskin:st-changed', (_e, changes) => {
    for (const fn of listeners) { try { fn(changes, 'local'); } catch (e) { console.error(e); } }
  });

  const msgListeners = new Set();
  ipcRenderer.on('tskin:msg', (_e, msg) => {
    for (const fn of msgListeners) { try { fn(msg, {}, () => {}); } catch (e) { console.error(e); } }
  });

  const local = {
    get: (...a) => wrap(ipcRenderer.invoke('tskin:st-get', typeof a[0] === 'function' ? null : a[0]), a),
    set: (...a) => wrap(ipcRenderer.invoke('tskin:st-set', a[0]), a),
    remove: (...a) => wrap(ipcRenderer.invoke('tskin:st-remove', a[0]), a),
    clear: (...a) => wrap(ipcRenderer.invoke('tskin:st-clear'), a),
    getBytesInUse: (...a) => wrap(ipcRenderer.invoke('tskin:st-bytes'), a)
  };

  window.chrome = {
    runtime: {
      id: 'tetrio-skin-desktop',
      getURL: (p) => new URL(String(p).replace(/^\//, ''), location.href).href,
      getManifest: () => ({ version: info.version || '?', name: 'RA Kit for TETR.IO' }),
      onMessage: { addListener: (fn) => msgListeners.add(fn), removeListener: (fn) => msgListeners.delete(fn) }
    },
    storage: {
      local,
      onChanged: { addListener: (fn) => listeners.add(fn), removeListener: (fn) => listeners.delete(fn) }
    },
    tabs: {
      query: (...a) => wrap(ipcRenderer.invoke('tskin:tabs'), a),
      sendMessage: (id, msg, ...a) => wrap(ipcRenderer.invoke('tskin:ask', id, msg), a),
      reload: (id, ...a) => wrap(ipcRenderer.invoke('tskin:reload', id), a),
      create: (...a) => wrap(Promise.resolve(null), a) // already a large window on desktop
    }
  };

  // The panel reads the add-on's built-in files (presets\...) with fetch; Chromium doesn't fetch file://
  // URLs, so we serve them through main.js.
  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
    wav: 'audio/wav', ogg: 'audio/ogg', mp3: 'audio/mpeg', json: 'application/json', svg: 'image/svg+xml' };
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : (input && input.url) || String(input), location.href);
    if (url.protocol !== 'file:') return nativeFetch(input, init);
    const bytes = await ipcRenderer.invoke('tskin:panel-read', url.href);
    if (!bytes) return new Response(null, { status: 404, statusText: 'Not Found' });
    const ext = (url.pathname.split('.').pop() || '').toLowerCase();
    return new Response(bytes, { status: 200, headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream' } });
  };

  // Desktop-only features (when the panel sees this it adds "desktop" to body: browser-only parts are hidden,
  // the "Desktop" section shows).
  window.tskinDesktop = {
    info: () => info,
    sig: () => ipcRenderer.invoke('tskin:sig'),
    saveFile: (name, text) => ipcRenderer.invoke('tskin:save-file', String(name), String(text)),
    open: (what) => ipcRenderer.invoke('tskin:open', String(what)),
    uninstall: () => ipcRenderer.invoke('tskin:uninstall')
  };

  window.addEventListener('DOMContentLoaded', () => {
    const rl = document.getElementById('reload');
    if (rl) rl.title = 'Reloads TETR.IO so your changes show up in the game';
  });
})();
