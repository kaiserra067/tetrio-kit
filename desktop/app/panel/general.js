// Master switch (turn the add-on on/off) and the "Game" tab.
// chrome.storage.local.master: false = add-on off (on if missing)
// chrome.storage.local.game: { skipEnd, centerSelf, calmFx: 'off' | 'soft' | 'strong', fpsCap, reloadGuard, log }
(() => {
  let game = { skipEnd: false };
  const saveGame = async () => { PanelSync.mine('game', game); await chrome.storage.local.set({ game }); };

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
    await saveGame();
    setMsg(game.skipEnd ? 'End-of-game banners will be skipped.' : 'End-of-game banners will play normally.', 'ok');
  });

  // For TETR.IO Desktop: save all settings as a file to Downloads (desktop/app/main.js reads it).
  // Music (the files and the song list) stays out of saved settings and backups; a list without its songs would be
  // useless in the other browser. The keys that only matter on this computer stay out too.
  // Profiles are added apart (profilesForExport): an import never removes one, so "undo" doesn't need them.
  const SKIP_KEYS = new Set(['needsReload', 'loadedSig', 'music', 'importUndo', 'importUndoAt', 'profiles']);
  const forExport = (all) => Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith('musf_') && !k.startsWith('prof_') && !SKIP_KEYS.has(k)));
  const profilesForExport = async () => {
    const { profiles } = await chrome.storage.local.get('profiles');
    const list = (profiles && profiles.list) || [];
    return list.length ? { profiles: { list }, ...(await chrome.storage.local.get(list.map((p) => 'prof_' + p.id))) } : {};
  };

  // All settings except the music files, the profiles' contents and the "undo" copy: they can be hundreds of MB and nobody here needs them
  const readAll = async () => {
    const st = chrome.storage.local;
    if (!st.getKeys) return st.get(null); // older browsers; on desktop these two aren't among the settings anyway
    return st.get((await st.getKeys()).filter((k) => !k.startsWith('musf_') && !k.startsWith('prof_') && k !== 'importUndo'));
  };

  $('exportDesktop').addEventListener('click', async () => {
    const data = { ...forExport(await readAll()), ...(await profilesForExport()) };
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
    setMsg('Settings saved to Downloads. TETR.IO Desktop asks about them the next time it starts.', 'ok');
  });

  // ---- Back up settings: export / import ----
  // Same file format as "Save for desktop": { app: 'tetrio-skin', version, savedAt, data }
  const today = () => { // local date (toISOString gives UTC)
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  $('exportAll').addEventListener('click', async () => {
    const data = { ...forExport(await readAll()), ...(await profilesForExport()) };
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
      let raw = null;
      try { raw = JSON.parse((await f.text()).replace(/^\uFEFF/, '')); } catch (_) { /* not one of our files */ }
      const found = raw && raw.app === 'tetrio-skin' && raw.data && typeof raw.data === 'object' ? raw.data : null;
      if (!found || Array.isArray(found)) throw new Error('This isn\'t a backup of this add-on.');
      // Someone else's file must not be able to point the add-on at another server (clean.js)
      const { data, dropped } = TSkinClean.clean(found);
      if (!Object.keys(data).length) throw new Error('There are no settings in this file.');
      const now = await readAll();
      pendingImport = data;
      const notes = [];
      if (TSkinClean.newer(raw.version, chrome.runtime.getManifest().version)) {
        notes.push(window.tskinT('This backup comes from a newer version ({0}); some settings may be missing.', String(raw.version).slice(0, 20)));
      }
      if (dropped) notes.push(window.tskinT('{0} invalid entries were left out.', String(dropped)));
      const gone = TSkinClean.lost(now, data);
      if (gone.skins + gone.ghosts + gone.backgrounds + gone.sounds) {
        notes.push(window.tskinT('Not in this file, so removed here: {0} saved skins, {1} ghosts, {2} backgrounds, {3} sound settings.',
          String(gone.skins), String(gone.ghosts), String(gone.backgrounds), String(gone.sounds)));
      }
      if (data.profiles) notes.push(window.tskinT('{0} profiles in this file are added to yours.', String(data.profiles.list.length)));
      $('importNotes').textContent = notes.join(' ');
      $('importNotes').hidden = !notes.length;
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
  // Puts "data" in place of the settings here; the ones from before are kept for "Undo last import".
  // Order matters: first the copy, then the new values, and only then the old keys go. If something fails on the way
  // (e.g. the disk is full), nothing is lost.
  const replaceSettings = async (data) => {
    // Your music isn't in backups: the music files and settings you have now stay. So do this computer's own things.
    // Profiles in the file are added to yours.
    const keep = (k) => k.startsWith('musf_') || k.startsWith('prof_') || ['profiles', 'music', 'loadedSig', 'importUndo', 'importUndoAt'].includes(k) ||
      (k === 'lang' && !data.lang) || (k === 'desktop' && window.tskinDesktop);
    if (window.tskinDesktop) delete data.desktop;
    const now = await readAll();
    TSkinClean.mergeProfiles(data, now.profiles);
    if (data.profiles) data.profiles = { ...data.profiles, active: {} }; // what comes now is no profile's: nothing may be saved into one
    await chrome.storage.local.set({
      importUndo: { app: 'tetrio-skin', version: chrome.runtime.getManifest().version, savedAt: new Date().toISOString(), data: forExport(now) }
    });
    await chrome.storage.local.set({ ...data, importUndoAt: Date.now(), needsReload: true });
    const old = Object.keys(now).filter((k) => !keep(k) && !(k in data));
    if (old.length) await chrome.storage.local.remove(old);
    setTimeout(() => location.reload(), 600); // redraw the panel with the new settings
  };
  $('importApply').addEventListener('click', async () => {
    if (!pendingImport) return;
    const data = pendingImport;
    closeImport();
    try {
      await replaceSettings(data);
      setMsg('Backup loaded.', 'ok');
    } catch (e) {
      setMsg('Couldn\'t load the backup: ' + (e.message || e), 'err');
    }
  });

  // The small settings of the Game and More tabs, read once
  const firstRead = chrome.storage.local.get(['importUndoAt', 'lang', 'desktop', 'gameTr', 'master', 'game']);

  // Undo: swaps the two, so a second press brings the imported settings back
  const showUndo = (at) => { $('importUndo').hidden = !at; };
  firstRead.then(({ importUndoAt }) => showUndo(importUndoAt));
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.importUndoAt) showUndo(ch.importUndoAt.newValue); });
  $('importUndo').addEventListener('click', async () => {
    $('importUndo').disabled = true;
    try {
      const { importUndo } = await chrome.storage.local.get('importUndo');
      if (!importUndo || !importUndo.data || typeof importUndo.data !== 'object') throw new Error('file not found');
      await replaceSettings(forExport(importUndo.data));
      setMsg('Your settings from before the import are back.', 'ok');
    } catch (e) {
      setMsg('Couldn\'t load the backup: ' + (e.message || e), 'err');
    }
    $('importUndo').disabled = false;
  });

  // ---- Desktop (only in the settings window of TETR.IO Desktop) ----
  // Language (i18n.js): 'auto' = the browser's / Windows' language
  {
    const sel = $('langSel');
    let pref = 'auto';
    try { pref = localStorage.getItem('tskinLang') || 'auto'; } catch (_) { /* ignore */ }
    sel.value = pref;
    firstRead.then(({ lang }) => { if (lang) sel.value = lang; });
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
    const showDesktop = (desktop) => {
      $('autoRepair').checked = !(desktop && desktop.autoRepair === false);
      $('cursorFix').checked = !(desktop && desktop.cursorFix === false);
      $('altTabFix').checked = !(desktop && desktop.altTabFix === false);
    };
    firstRead.then(({ desktop }) => showDesktop(desktop));
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.desktop) showDesktop(ch.desktop.newValue); });
    $('altTabFix').addEventListener('change', async () => {
      const { desktop = {} } = await chrome.storage.local.get('desktop');
      desktop.altTabFix = $('altTabFix').checked;
      await chrome.storage.local.set({ desktop });
      setMsg(desktop.altTabFix ? 'Alt+Tab fix on.' : 'Alt+Tab fix off. The helper has stopped.', 'ok');
    });

    // First run: the two Windows fixes are the player's choice (shown after the language choice)
    const askFixes = () => {
      const box = $('deskFirst');
      if (!info.firstRun || !box.hidden) return;
      box.hidden = false;
      $('dfGo').focus();
    };
    $('dfGo').addEventListener('click', async () => {
      const { desktop = {} } = await chrome.storage.local.get('desktop');
      desktop.cursorFix = $('dfCursor').checked;
      desktop.altTabFix = $('dfAltTab').checked;
      desktop.asked = true;
      await chrome.storage.local.set({ desktop });
      info.firstRun = false;
      $('deskFirst').hidden = true;
      setMsg('Saved. Fully close and reopen TETR.IO for it to take effect.', 'ok');
    });
    chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.lang) askFixes(); });
    firstRead.then(({ lang }) => { if (lang) askFixes(); });
    $('cursorFix').addEventListener('change', async () => {
      const { desktop = {} } = await chrome.storage.local.get('desktop');
      desktop.cursorFix = desktop.cursorFixAlways = $('cursorFix').checked; // switched on by hand: also in a window (main.js)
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

  $('reloadGuard').addEventListener('change', async () => {
    game.reloadGuard = $('reloadGuard').checked;
    await saveGame();
    setMsg(game.reloadGuard
      ? 'During a match F5 and Ctrl+R will need a second press.'
      : 'F5 and Ctrl+R will reload right away, also during a match.', 'ok');
  });

  // ---- The game's own language (gamelang.js in the game page) ----
  // chrome.storage.local.gameTr = { on, lang }. Applies to open TETR.IO pages right away, without a reload.
  {
    const on = $('gameTrOn'), sel = $('gameTrLang');
    for (const [code, name] of Object.entries(window.TSkinI18n.NAMES)) {
      if (code === 'en') continue; // the game's own language
      const o = document.createElement('option');
      o.value = code;
      o.textContent = name;
      sel.appendChild(o);
    }
    let gameTr = { on: false, lang: null };
    const panelLang = () => (window.TSkinI18n.lang === 'en' ? 'tr' : window.TSkinI18n.lang);
    const show = (v) => {
      gameTr = { on: !!(v && v.on), lang: (v && v.lang) || null };
      on.checked = gameTr.on;
      sel.value = gameTr.lang || panelLang();
    };
    const save = async () => {
      gameTr = { on: on.checked, lang: sel.value };
      await chrome.storage.local.set({ gameTr });
      const name = window.TSkinI18n.NAMES[gameTr.lang];
      setMsg(gameTr.on ? `The game's menus are now in ${name}.` : 'The game\'s menus are back to English.', 'ok');
    };
    on.addEventListener('change', save);
    sel.addEventListener('change', () => {
      if (on.checked) save();
      else chrome.storage.local.set({ gameTr: { on: false, lang: sel.value } });
    });
    firstRead.then((r) => show(r.gameTr));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.gameTr) show(changes.gameTr.newValue);
      else if (changes.lang && !gameTr.lang) setTimeout(() => show(gameTr), 0); // no choice yet: follow the panel's language
    });
  }

  // ---- What's working now: inject.js counters from the open game ----
  const FEATURES = [
    // [name, is it on?, how many times it did something (null = can't be counted)]
    // Each image feature has its own counter (stats.img): one can stop working after a game update while the others go on
    ['Skin', (o) => o.skin, (s) => s.img.skin], ['Ghost', (o) => o.ghost, (s) => (s.on.ghostStyle ? s.ghosts : s.img.ghost)],
    ['Garbage blocks', (o) => o.garbage, (s) => s.img.garbage], ['Garbage color by height', (o) => o.fade, (s) => s.fade], ['Background', (o) => o.bg && !o.live, (s) => s.img.bg], ['Live background', (o) => o.live, (s) => s.img.bg],
    ['Board', (o) => o.board, (s) => s.img.board], ['Design', (o) => o.theme, (s) => s.img.theme], ['Placed pieces', (o) => o.stack, (s) => s.stackRecolored],
    ['Board size', (o) => o.zoom, (s) => s.zoomed], ['Custom sounds', (o) => o.sfx, (s) => s.soundsReplaced + s.soundsMuted], ['Custom music', (o) => o.music, (s) => s.musicReplaced],
    ['Skip end-of-game banners', (o) => o.skipEnd, (s) => s.endSkips], ['My board always in the center', (o) => o.centerSelf, (s) => s.layouts],
    ['Game effects', (o) => o.calmFx, (s) => s.calmed], ['FPS limit', (o) => o.fpsCap, (s) => s.fpsCapped]
  ];
  const showStats = async () => {
    const box = $('statsList');
    box.textContent = '';
    const line = (name, state, cls) => {
      const dt = document.createElement('dt');
      dt.textContent = name;
      const dd = document.createElement('dd');
      dd.textContent = state;
      if (cls) dd.className = cls;
      box.append(dt, dd);
    };
    let stats = null;
    for (const t of await gameTabs()) {
      const r = await askTab(t.id, { type: 'tskin:stats' });
      if (r && r.stats && r.stats.img) { stats = r.stats; break; }
    }
    if (!stats) {
      $('statsNote').textContent = 'No open TETR.IO found. Open or reload the game first.';
      return;
    }
    const on = FEATURES.filter(([, isOn]) => isOn(stats.on || {}));
    for (const [name, , count] of on) {
      const n = count(stats) || 0;
      line(name, n ? `Working (${n})` : 'Not used yet', n ? 'good' : '');
    }
    for (const e of stats.errors || []) line('Problem', e, 'bad');
    $('statsNote').textContent = on.length
      ? 'Some features only start in a match. If one stays at "Not used yet" after playing, a TETR.IO update may have broken it.'
      : 'No feature is on in the open game.';
  };
  $('statsShow').addEventListener('click', showStats);

  // Texts the open game showed without a translation (gamelang.js, inject.js)
  $('trMissed').addEventListener('click', async () => {
    const all = new Set();
    let asked = false;
    for (const t of await gameTabs()) {
      const r = await askTab(t.id, { type: 'tskin:trmiss' });
      if (!r || !r.texts) continue;
      asked = true;
      for (const s of r.texts.menu || []) all.add(s);
      for (const s of r.texts.match || []) all.add('[match] ' + s);
    }
    if (!all.size) {
      setMsg(asked ? 'No untranslated text seen yet. Play a match and try again.' : 'Turn the translation on and open the game first.');
      return;
    }
    try {
      const text = [...all].join('\n');
      await navigator.clipboard.writeText(text).catch((e) => { // some windows don't allow it: the older way
        const box = document.createElement('textarea');
        box.value = text;
        document.body.append(box);
        box.select();
        const done = document.execCommand('copy');
        box.remove();
        if (!done) throw e;
      });
      setMsg(`${all.size} texts copied. Check for player names before you share them.`, 'ok');
    } catch (e) {
      setMsg('Couldn\'t copy: ' + (e.message || e), 'err');
    }
  });

  $('centerSelf').addEventListener('change', async () => {
    game.centerSelf = $('centerSelf').checked;
    await saveGame();
    setMsg(game.centerSelf
      ? 'In Tetra League and custom rooms your board will be in the center, opponents small at the sides.'
      : 'The multiplayer screen goes back to the game\'s own layout.', 'ok');
  });

  $('calmFx').addEventListener('change', async () => {
    game.calmFx = $('calmFx').value;
    await saveGame();
    setMsg(game.calmFx === 'off' ? 'The game\'s effects are back to your own settings.' : 'The game\'s effects will be calmer.', 'ok');
  });

  // Log: off by default. On: console messages in game; on desktop also log.txt
  $('logOn').addEventListener('change', async () => {
    game.log = $('logOn').checked;
    await saveGame();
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
    await saveGame();
    setMsg(cap
      ? `FPS limit set to ${cap}${Number(raw) !== cap ? ' (must be 10–1000)' : ''}. If your monitor is slower, frames are drawn at the monitor rate.`
      : 'FPS limit removed (monitor rate).', 'ok');
  };

  $('fpsCap').addEventListener('change', () => setFpsCap($('fpsCap').value));
  $('fpsCap').addEventListener('keydown', (e) => { if (e.key === 'Enter') setFpsCap($('fpsCap').value); });
  document.querySelectorAll('.fpsQuick').forEach((b) => b.addEventListener('click', () => setFpsCap(b.dataset.fps)));

  firstRead.then(({ master, game: saved }) => {
    adoptGame(saved);
    renderMaster(master !== false);
  });
  function adoptGame(saved) {
    game = { skipEnd: false, ...(saved || {}) };
    $('skipEnd').checked = !!game.skipEnd; // off by default
    $('reloadGuard').checked = game.reloadGuard !== false; // on by default
    $('centerSelf').checked = !!game.centerSelf;
    $('calmFx').value = game.calmFx === 'soft' || game.calmFx === 'strong' ? game.calmFx : 'off';
    $('logOn').checked = !!game.log; // off by default
    renderFps();
  }
  // Changed in another open panel
  PanelSync.follow('game', adoptGame);
  PanelSync.follow('master', (v) => renderMaster(v !== false));
})();
