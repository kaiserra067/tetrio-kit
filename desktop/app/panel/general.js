// Master switch (turn the add-on on/off) and the "Game" tab.
// chrome.storage.local.master: false = add-on off (on if missing)
// chrome.storage.local.game: { skipEnd: bool } (on if missing)
(() => {
  let game = { skipEnd: true };

  const renderMaster = (on) => {
    $('master').checked = on;
    $('masterLabel').textContent = on ? 'Add-on on' : 'Add-on off';
    document.body.classList.toggle('off', !on);
  };

  $('master').addEventListener('change', async () => {
    const on = $('master').checked;
    renderMaster(on);
    await chrome.storage.local.set({ master: on });
    setMsg(on
      ? 'Add-on turned on. Press "Reload game" to bring your settings back.'
      : 'Add-on turned off. Press "Reload game" to start the game without it. Your settings are kept.', 'ok');
  });

  $('skipEnd').addEventListener('change', async () => {
    game.skipEnd = $('skipEnd').checked;
    await chrome.storage.local.set({ game });
    setMsg(game.skipEnd ? 'End-of-game banners will be skipped.' : 'End-of-game banners will play normally.', 'ok');
  });

  // Ad blocking: background.js does the actual work (turns the rule set on/off when the setting changes).
  $('adblock').addEventListener('change', async () => {
    game.adblock = $('adblock').checked;
    await chrome.storage.local.set({ game });
    setMsg(game.adblock
      ? 'Ads will be blocked. Reload the game and it opens ad-free.'
      : 'Ad blocking turned off. Ads come back after reloading the game.', 'ok');
  });

  // For TETR.IO Desktop: save all settings as a file to Downloads (desktop/app/main.js reads it).
  // Music files (musf_*) are large and stay out of saved settings and backups; add them again after importing.
  const withoutMusicFiles = (all) => Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith('musf_')));

  $('exportDesktop').addEventListener('click', async () => {
    const data = withoutMusicFiles(await chrome.storage.local.get(null));
    const file = {
      app: 'tetrio-skin',
      version: chrome.runtime.getManifest().version,
      savedAt: new Date().toISOString(),
      data
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tetrio-kit-settings.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setMsg('Settings saved to Downloads. They load when you reopen TETR.IO Desktop.', 'ok');
  });

  // ---- Back up settings: export / import ----
  // Same file format as "Save for desktop": { app: 'tetrio-skin', version, savedAt, data }
  const SKIP_KEYS = new Set(['needsReload']);
  const today = () => { // yerel tarih (toISOString UTC verir)
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  $('exportAll').addEventListener('click', async () => {
    const all = withoutMusicFiles(await chrome.storage.local.get(null));
    const data = {};
    for (const [k, v] of Object.entries(all)) if (!SKIP_KEYS.has(k)) data[k] = v;
    const text = JSON.stringify({ app: 'tetrio-skin', version: chrome.runtime.getManifest().version, savedAt: new Date().toISOString(), data });
    const name = `tetrio-kit-backup-${today()}.json`;
    if (window.tskinDesktop) {
      const saved = await window.tskinDesktop.saveFile(name, text);
      if (saved) setMsg('Backup saved: ' + saved, 'ok');
      return;
    }
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setMsg(`Backup saved to Downloads (${name}).`, 'ok');
  });

  let pendingImport = null;
  const closeImport = () => { pendingImport = null; $('importBox').classList.remove('show'); $('importFile').value = ''; };
  $('importAll').addEventListener('click', () => $('importFile').click());
  $('importCancel').addEventListener('click', closeImport);
  $('importFile').addEventListener('change', async () => {
    const f = $('importFile').files[0];
    if (!f) return;
    try {
      const raw = JSON.parse((await f.text()).replace(/^\uFEFF/, ''));
      const data = raw && raw.app === 'tetrio-skin' && raw.data && typeof raw.data === 'object' ? raw.data : null;
      if (!data || Array.isArray(data)) throw new Error('This isn\'t a TETR.IO Kit backup.');
      pendingImport = data;
      const n = (k) => (Array.isArray(data[k]) ? data[k].length : 0);
      const sfxCount = data.sfx && data.sfx.map ? Object.keys(data.sfx.map).length : 0;
      const when = raw.savedAt ? new Date(raw.savedAt).toLocaleString((window.TSkinI18n && TSkinI18n.lang) || 'en') : 'unknown';
      $('importInfo').textContent = `${f.name} (${when}): ${n('mySkins')} saved skins, ${n('myBgs')} backgrounds, ` +
        `${sfxCount} sound settings` + (data.skin ? `, selected skin "${data.skin.name || 'custom'}"` : '') + '.';
      $('importBox').classList.add('show');
    } catch (e) {
      closeImport();
      setMsg('Couldn\'t read the backup: ' + (e.message || e), 'err');
    }
  });
  $('importApply').addEventListener('click', async () => {
    if (!pendingImport) return;
    const data = pendingImport;
    closeImport();
    try {
      // Your music isn't in backups: keep the music files and the music settings you have now
      const { music } = await chrome.storage.local.get('music');
      const old = Object.keys(await chrome.storage.local.get(null)).filter((k) => !k.startsWith('musf_'));
      if (old.length) await chrome.storage.local.remove(old);
      await chrome.storage.local.set({ ...withoutMusicFiles(data), ...(music ? { music } : {}), needsReload: true });
      setMsg('Backup loaded.', 'ok');
      setTimeout(() => location.reload(), 600); // redraw the panel with the new settings
    } catch (e) {
      setMsg('Couldn\'t load the backup: ' + (e.message || e), 'err');
    }
  });

  // ---- Desktop (only in the settings window of TETR.IO Desktop) ----
  // Language (i18n.js): 'auto' = the browser's / Windows' language
  {
    const sel = $('langSel');
    let pref = 'auto';
    try { pref = localStorage.getItem('tskinLang') || 'auto'; } catch (_) { /* ignore */ }
    sel.value = pref;
    chrome.storage.local.get('lang').then(({ lang }) => { if (lang) sel.value = lang; });
    const autoName = () => {
      const d = window.TSkinI18n.detect();
      sel.options[0].textContent = 'Auto (' + window.TSkinI18n.NAMES[d] + ')';
    };
    autoName();
    sel.addEventListener('change', async () => {
      await chrome.storage.local.set({ lang: sel.value });
      window.TSkinI18n.setLang(sel.value);
    });
    // Keep this in sync when a language is picked on the first-run language screen
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.lang && changes.lang.newValue) sel.value = changes.lang.newValue;
    });
  }

  if (window.tskinDesktop) {
    const d = window.tskinDesktop;
    const info = d.info() || {};
    $('dkTetrio').textContent = info.tetrio ? `${info.tetrio} (Electron ${info.electron})` : '—';
    $('dkAddon').textContent = info.addon || '—';
    $('dkOpenLog').addEventListener('click', () => d.open('log'));
    $('dkOpenData').addEventListener('click', () => d.open('data'));
    $('dkOpenInstall').addEventListener('click', () => d.open('install'));
    $('dkUninstall').addEventListener('click', () => d.uninstall());
    chrome.storage.local.get('desktop').then(({ desktop }) => {
      $('autoRepair').checked = !(desktop && desktop.autoRepair === false);
      $('cursorFix').checked = !(desktop && desktop.cursorFix === false);
    });
    $('cursorFix').addEventListener('change', async () => {
      const { desktop = {} } = await chrome.storage.local.get('desktop');
      desktop.cursorFix = $('cursorFix').checked;
      await chrome.storage.local.set({ desktop });
      setMsg('Saved. Fully close and reopen TETR.IO for it to take effect.', 'ok');
    });
    $('autoRepair').addEventListener('change', async () => {
      const { desktop = {} } = await chrome.storage.local.get('desktop');
      desktop.autoRepair = $('autoRepair').checked;
      await chrome.storage.local.set({ desktop });
      setMsg(desktop.autoRepair
        ? 'The add-on will reinstall itself after TETR.IO updates.'
        : 'Auto-reinstall is off: you\'ll need to reinstall the add-on after TETR.IO updates (README.txt, B).', 'ok');
    });
  }

  $('centerSelf').addEventListener('change', async () => {
    game.centerSelf = $('centerSelf').checked;
    await chrome.storage.local.set({ game });
    setMsg(game.centerSelf
      ? 'In Tetra League and custom rooms your board will be in the center, opponents small at the sides.'
      : 'The multiplayer screen goes back to the game\'s own layout.', 'ok');
  });

  // Log: off by default. On: console messages in game; on desktop also log.txt
  $('logOn').addEventListener('change', async () => {
    game.log = $('logOn').checked;
    await chrome.storage.local.set({ game });
    setMsg(game.log
      ? 'Log on: the add-on will write what it does (console; on desktop also log.txt). Reload the TETR.IO tab.'
      : 'Log off: nothing will be written. Reload the TETR.IO tab.', 'ok');
  });

  // FPS cap: typed by hand (10–1000), empty or 0 = unlimited. The quick buttons fill the same box.
  const renderFps = () => {
    $('fpsCap').value = game.fpsCap > 0 ? String(game.fpsCap) : '';
    document.querySelectorAll('.fpsQuick').forEach((b) => b.classList.toggle('active', Number(b.dataset.fps) === (game.fpsCap || 0)));
  };

  const setFpsCap = async (raw) => {
    const n = Math.round(Number(raw));
    const cap = Number.isFinite(n) && n > 0 ? Math.min(1000, Math.max(10, n)) : 0;
    const changed = cap !== (game.fpsCap || 0);
    game.fpsCap = cap;
    renderFps();
    if (!changed) return;
    await chrome.storage.local.set({ game });
    setMsg(cap
      ? `FPS limit set to ${cap}${Number(raw) !== cap ? ' (must be 10–1000)' : ''}. If your monitor is slower, frames are drawn at the monitor rate.`
      : 'FPS limit removed (monitor rate).', 'ok');
  };

  $('fpsCap').addEventListener('change', () => setFpsCap($('fpsCap').value));
  $('fpsCap').addEventListener('keydown', (e) => { if (e.key === 'Enter') setFpsCap($('fpsCap').value); });
  document.querySelectorAll('.fpsQuick').forEach((b) => b.addEventListener('click', () => setFpsCap(b.dataset.fps)));

  chrome.storage.local.get(['master', 'game']).then(({ master, game: saved }) => {
    if (saved) game = { ...game, ...saved };
    renderMaster(master !== false);
    $('skipEnd').checked = game.skipEnd !== false;
    $('centerSelf').checked = !!game.centerSelf;
    $('adblock').checked = !!game.adblock; // off by default
    $('logOn').checked = !!game.log; // off by default
    renderFps();
  });
})();
