// Passes the settings in the extension storage (skin, background, board, sounds) to inject.js on the page.
// (This script runs in the isolated world; only it can access chrome.storage.)
// The data is prepared in payload.js (the desktop version uses the same file).
(() => {
  let ready = false;
  let payload = '{}';
  let sig = null; // fingerprint of the settings we sent

  // Only the game itself: tetr.io also has ordinary pages (patch notes, about…), and one of those opening in another
  // tab says nothing about what the game runs with.
  const isGame = /^\/(?:index\.html)?$/.test(location.pathname);

  const send = () => {
    document.dispatchEvent(new CustomEvent('tskin:data', { detail: payload }));
  };

  TSkinPayload.build((keys) => chrome.storage.local.get(keys)).then((data) => {
    payload = JSON.stringify(data);
    sig = TSkinPayload.sig(data);
    ready = true;
    send();
  }).catch(() => {
    ready = true;
    send();
  });

  // inject.js answers: the game now runs with these settings. Remember which ones, so the panel's "reload needed"
  // light goes out. (The page does this, not the button: a reload can be cancelled.)
  document.addEventListener('tskin:applied', () => {
    if (!isGame || sig == null) return;
    chrome.storage.local.set({ loadedSig: sig, needsReload: false });
    chrome.runtime.sendMessage({ type: 'tskin:loaded' }).catch(() => { /* no panel open */ });
  });
  // …or the settings came too late and the game started without them: the light has to come on
  document.addEventListener('tskin:late', () => {
    if (isGame) chrome.storage.local.set({ loadedSig: 'late', needsReload: true });
  });

  // If inject.js loads late, it asks for the data again.
  document.addEventListener('tskin:request', () => {
    if (ready) send();
  });

  // Are you in a match right now? (the game's own "in game" markers)
  const inGame = () => {
    const m = document.getElementById('menus');
    return !!(document.body && document.body.classList.contains('ingame_phys') && m && m.classList.contains('hidden'));
  };

  // Questions from the panel: "in a match?" (before reloading) and "what is working now?" (inject.js counters)
  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (!msg || !isGame) return;
    if (msg.type === 'tskin:ingame') reply({ ingame: inGame() });
    if (msg.type === 'tskin:trmiss') { // texts without a translation (gamelang.js)
      let texts = null;
      const got = (e) => { try { texts = JSON.parse(e.detail); } catch (_) { /* ignore */ } };
      document.addEventListener('tskin:trmiss', got);
      document.dispatchEvent(new CustomEvent('tskin:trmiss-get'));
      document.removeEventListener('tskin:trmiss', got);
      reply({ texts });
    }
    if (msg.type === 'tskin:stats') {
      let stats = null;
      const got = (e) => { try { stats = JSON.parse(e.detail); } catch (_) { /* ignore */ } };
      document.addEventListener('tskin:stats', got);
      document.dispatchEvent(new CustomEvent('tskin:stats-get')); // answered synchronously
      document.removeEventListener('tskin:stats', got);
      reply({ stats });
    }
  });

  // Music files are large, so they aren't in the payload: inject.js asks for one when the game wants to play it.
  // They are stored in pieces (music.js) and read one piece at a time, so the game doesn't freeze for a moment when a
  // song starts. musf_<id> = { parts, size }, musf_<id>.<n> = base64; songs from before 1.14 are one long data URL.
  const decode = Uint8Array.fromBase64 ? (s) => Uint8Array.fromBase64(s) : (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const musicBytes = async (key, head) => {
    if (!(head.parts > 0 && head.parts < 1000 && head.size > 0 && head.size < 2 ** 28)) return null;
    const out = new Uint8Array(head.size);
    let at = 0;
    for (let i = 0; i < head.parts; i++) {
      const k = key + '.' + i;
      const piece = (await chrome.storage.local.get(k))[k];
      if (typeof piece !== 'string') return null;
      const bytes = decode(piece);
      if (at + bytes.length > out.length) return null;
      out.set(bytes, at);
      at += bytes.length;
    }
    return at === out.length ? out.buffer : null;
  };
  document.addEventListener('tskin:music-get', (e) => {
    let q = null;
    try { q = JSON.parse(e.detail); } catch (_) { return; }
    if (!q || typeof q.id !== 'string' || !/^[\w-]{1,64}$/.test(q.id)) return;
    const key = 'musf_' + q.id;
    const reply = (v) => document.dispatchEvent(new CustomEvent('tskin:music-data', {
      detail: v instanceof ArrayBuffer ? { req: q.req, bytes: v } : JSON.stringify({ req: q.req, url: typeof v === 'string' ? v : null })
    }));
    try {
      chrome.storage.local.get(key).then((r) => {
        const v = r[key];
        return v && typeof v === 'object' ? musicBytes(key, v) : v;
      }).then(reply).catch(() => reply(null));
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
        if (url && url !== sfxAtlasUrl && /^https:\/\/tetr\.io\//.test(url)) patch.sfxAtlasUrl = url;
        if (Object.keys(patch).length) chrome.storage.local.set(patch);
      });
    } catch (_) { /* ignore */ }
  });
})();
