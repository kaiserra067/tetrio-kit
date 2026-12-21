// Passes the settings in the extension storage (skin, background, board, sounds) to inject.js on the page.
// (This script runs in the isolated world; only it can access chrome.storage.)
// The data is prepared in payload.js (the desktop version uses the same file).
(() => {
  let ready = false;
  let payload = '{}';

  const send = () => {
    document.dispatchEvent(new CustomEvent('tskin:data', { detail: payload }));
  };

  TSkinPayload.build((keys) => chrome.storage.local.get(keys)).then((data) => {
    payload = JSON.stringify(data);
    ready = true;
    send();
  }).catch(() => {
    ready = true;
    send();
  });

  // If inject.js loads late, it asks for the data again.
  document.addEventListener('tskin:request', () => {
    if (ready) send();
  });

  // Music files are large, so they aren't in the payload: inject.js asks for one when the game wants to play it.
  document.addEventListener('tskin:music-get', (e) => {
    let q = null;
    try { q = JSON.parse(e.detail); } catch (_) { return; }
    if (!q || typeof q.id !== 'string' || !/^[\w-]{1,64}$/.test(q.id)) return;
    const key = 'musf_' + q.id;
    const reply = (url) => document.dispatchEvent(new CustomEvent('tskin:music-data', {
      detail: JSON.stringify({ req: q.req, url: typeof url === 'string' ? url : null })
    }));
    try {
      chrome.storage.local.get(key).then((r) => reply(r[key]), () => reply(null));
    } catch (_) {
      reply(null); // extension reloaded while the tab stayed open
    }
  });

  // Keep the game's sound list and the sound atlas URL (for the list in the popup and the "Orig ▶" preview)
  document.addEventListener('tskin:sfxnames', (e) => {
    try {
      const { names, url } = JSON.parse(e.detail);
      if (!Array.isArray(names) || !names.length) return;
      chrome.storage.local.get(['sfxNames', 'sfxAtlasUrl']).then(({ sfxNames, sfxAtlasUrl }) => {
        const patch = {};
        if (JSON.stringify(sfxNames) !== JSON.stringify(names)) patch.sfxNames = names;
        if (url && url !== sfxAtlasUrl) patch.sfxAtlasUrl = url;
        if (Object.keys(patch).length) chrome.storage.local.set(patch);
      });
    } catch (_) { /* ignore */ }
  });
})();
