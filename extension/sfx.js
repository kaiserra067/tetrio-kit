// "Sounds" tab: replace the game's sound effects with your own files or adjust their volume.
// chrome.storage.local.sfx = {
//   enabled: bool,
//   files: { id: { url: dataURL, name, duration } },
//   map:   { gameSoundName: { file: id | null, vol: 0..2 } }
// }
(() => {
  const MAX_BYTES = 3 * 1024 * 1024;
  const range = (prefix, from, to, suffix = '') =>
    Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}${suffix}`);

  // Common sounds (some of them change several game sounds together)
  const GROUPS = [
    { key: 'move', label: 'Move', names: ['move'] },
    { key: 'rotate', label: 'Rotate', names: ['rotate'] },
    { key: 'hold', label: 'Hold', names: ['hold'] },
    { key: 'harddrop', label: 'Hard drop', names: ['harddrop'] },
    { key: 'softdrop', label: 'Soft drop', names: ['softdrop'] },
    { key: 'spin', label: 'Spin detected', names: ['spin'] },
    { key: 'clearline', label: 'Line clear (1-3 lines)', names: ['clearline'], combo: true },
    { key: 'clearquad', label: 'Quad (4 lines)', names: ['clearquad'], sub: 'without a B2B chain', combo: true },
    { key: 'clearbtb', label: 'B2B Quad (4 lines)', names: ['clearbtb'], sub: 'while a B2B chain is going', combo: true },
    { key: 'clearspin', label: 'Spin clear', names: ['clearspin'], combo: true },
    { key: 'allclear', label: 'All clear', names: ['allclear'], combo: true },
    { key: 'combo', label: 'Combo (1-16)', names: range('combo_', 1, 16) },
    { key: 'combo_power', label: 'Combo – power', names: range('combo_', 1, 16, '_power') },
    { key: 'combobreak', label: 'Combo break', names: ['combobreak'] },
    { key: 'btb', label: 'B2B chain', names: range('btb_', 1, 3) },
    { key: 'btb_break', label: 'B2B break', names: ['btb_break'] },
    { key: 'surge', label: 'Surge (B2B charge blast)', names: range('b2bcharge_blast_', 1, 4), sub: 'when a long B2B chain breaks' },
    { key: 'thunder', label: 'Spike thunder', names: range('thunder', 1, 6), sub: 'One plays at random on big spikes' },
    { key: 'garbage_in', label: 'Incoming garbage', names: ['garbage_in_small', 'garbage_in_medium', 'garbage_in_large'] },
    { key: 'garbagerise', label: 'Garbage rising', names: ['garbagerise'] },
    { key: 'garbage_out', label: 'Sending garbage', names: ['garbage_out_small', 'garbage_out_medium', 'garbage_out_large'] },
    { key: 'damage', label: 'Taking damage', names: ['damage_small', 'damage_medium', 'damage_large'] },
    { key: 'counter', label: 'Countering garbage', names: ['offset', 'counter'] },
    { key: 'damage_alert', label: 'Danger warning', names: ['damage_alert'] },
    { key: 'topout', label: 'Top out', names: ['topout'] },
    { key: 'finessefault', label: 'Finesse fault', names: ['finessefault'] },
    { key: 'countdown', label: 'Countdown', names: range('countdown', 1, 5) },
    { key: 'go', label: 'GO (start)', names: ['go'] },
    { key: 'finish', label: 'Finish', names: ['finish'] },
    { key: 'levelup', label: 'Level up', names: ['levelup'] }
  ];
  const GROUPED = new Set(GROUPS.flatMap((g) => g.names));

  // We split the sounds into categories on screen (breaks the long list into collapsible sections)
  const CATEGORIES = [
    { id: 'clear', label: 'Line clears', keys: ['clearline', 'clearquad', 'clearbtb', 'clearspin', 'allclear'] },
    { id: 'combo', label: 'Combo and B2B', keys: ['combo', 'combo_power', 'combobreak', 'btb', 'btb_break', 'surge'] },
    { id: 'piece', label: 'Piece movement', keys: ['move', 'rotate', 'hold', 'harddrop', 'softdrop', 'spin'] },
    { id: 'attack', label: 'Attacks and warnings', keys: ['thunder', 'garbage_out', 'garbage_in', 'garbagerise', 'damage', 'counter', 'damage_alert', 'topout', 'finessefault'] },
    { id: 'flow', label: 'Game flow', keys: ['countdown', 'go', 'finish', 'levelup'] }
  ];
  const GROUP_BY_KEY = new Map(GROUPS.map((g) => [g.key, g]));
  let openCats = new Set(['clear']);
  try { openCats = new Set(JSON.parse(localStorage.getItem('tskinOpenCats') || '["clear"]')); } catch (_) { /* ignore */ }

  let sfx = { enabled: true, duck: true, files: {}, map: {} };
  let allNames = [];
  let otherSelected = '';
  let pickTarget = null; // which sounds the chosen file is applied to
  let actx = null;

  const newId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // Sound files are kept under separate keys (sfxf_<id>); the "sfx" key only holds the light settings.
  // That way moving a slider doesn't rewrite megabytes of data.
  const fileKey = (id) => 'sfxf_' + id;

  async function save(msg) {
    try {
      // Delete files that are no longer used
      const used = new Set(Object.values(sfx.map).map((e) => e && e.file).filter(Boolean));
      const removeKeys = [];
      for (const id of Object.keys(sfx.files)) {
        if (!used.has(id)) { delete sfx.files[id]; removeKeys.push(fileKey(id)); }
      }
      // Write the contents of newly added files to their own keys and take them out of the settings
      const fileWrites = {};
      const meta = {};
      for (const [id, f] of Object.entries(sfx.files)) {
        const { url, ...rest } = f;
        if (url) fileWrites[fileKey(id)] = url;
        meta[id] = rest;
      }
      const next = { enabled: sfx.enabled, duck: sfx.duck, map: sfx.map, files: meta };
      PanelSync.mine('sfx', next);
      await chrome.storage.local.set({ ...fileWrites, sfx: next });
      for (const [id, f] of Object.entries(sfx.files)) delete f.url; // don't keep it in memory either
      if (removeKeys.length) await chrome.storage.local.remove(removeKeys);
      if (msg) setMsg(msg, 'ok');
    } catch (e) {
      setMsg('Couldn\'t save: ' + (e.message || e), 'err');
    }
  }

  async function fileUrl(id) {
    const f = sfx.files[id];
    if (f && f.url) return f.url;
    const k = fileKey(id);
    return (await chrome.storage.local.get(k))[k] || null;
  }

  // A group's shared setting: that value if all are the same, otherwise 'mixed'
  function groupState(names) {
    const entries = names.map((n) => sfx.map[n] || null);
    const key = (e) => (e ? `${e.file || ''}|${typeof e.vol === 'number' ? e.vol : 1}|${!!e.combo}` : '|1|false');
    const first = key(entries[0]);
    const same = entries.every((e) => key(e) === first);
    return { entry: entries[0], mixed: !same, changed: entries.some((e) => e && (e.file || (e.vol ?? 1) !== 1 || e.combo)) };
  }

  function setEntries(names, patch) {
    for (const n of names) {
      const cur = sfx.map[n] || { file: null, vol: 1 };
      const next = { ...cur, ...patch };
      if (!next.file && (next.vol ?? 1) === 1 && !next.combo) delete sfx.map[n];
      else sfx.map[n] = next;
    }
  }

  // ---- Built-in sound packs (from the add-on's presets/ folder) ----
  // Ready-made sound packs, e.g. { id, label, desc, file: 'presets/x.wav', fileName, map: { clearquad: { vol: 1, combo: true } } }.
  // The public release ships none (only sounds you are allowed to share may go here); the "Sound packs"
  // box is hidden while this list is empty.
  const SOUND_PRESETS = [];

  async function presetDataUrl(path) {
    const blob = await (await fetch(chrome.runtime.getURL(path))).blob();
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }

  async function applySoundPreset(p) {
    setMsg('Loading pack…');
    try {
      // A pack may have a separate file per sound (e.file) or all may use one file (p.file)
      const ids = new Map();
      for (const [n, e] of Object.entries(p.map)) {
        const path = e.file || p.file;
        if (!ids.has(path)) {
          const id = 'preset-' + p.id + (e.file ? '-' + path.split('/').pop().replace(/\.[^.]+$/, '') : '');
          sfx.files[id] = { url: await presetDataUrl(path), name: (e.fileName || p.fileName) + ' (built-in)' };
          ids.set(path, id);
        }
        sfx.map[n] = { file: ids.get(path), vol: e.vol, combo: !!e.combo };
      }
      sfx.enabled = true;
      await save(`"${p.label}" applied.`);
      render();
    } catch (e) {
      setMsg('Couldn\'t load the pack: ' + (e.message || e), 'err');
    }
  }

  async function playPreset(p) {
    try {
      actx = actx || new AudioContext();
      // For the combo set, play steps 1, 5, 10 and 16 back to back as a sample
      const paths = p.file ? [p.file]
        : ['combo_1', 'combo_5', 'combo_10', 'combo_16'].map((n) => p.map[n] && p.map[n].file).filter(Boolean);
      const bufs = [];
      for (const path of paths) {
        const ab = await (await fetch(chrome.runtime.getURL(path))).arrayBuffer();
        bufs.push(await actx.decodeAudioData(ab));
      }
      let t = actx.currentTime + 0.02;
      for (const b of bufs) {
        const src = actx.createBufferSource();
        src.buffer = b;
        src.connect(actx.destination);
        src.start(t);
        t += Math.max(0.32, b.duration + 0.05);
      }
      if (bufs.length > 1) setMsg('Playing: combo 1, 5, 10 and 16', 'ok');
    } catch (e) {
      setMsg('Couldn\'t play the preview: ' + (e.message || e), 'err');
    }
  }

  function renderPresets() {
    const box = $('sfxPresets');
    if (!box) return;
    const group = box.closest('.group');
    if (group) group.hidden = !SOUND_PRESETS.length;
    box.innerHTML = '';
    for (const p of SOUND_PRESETS) {
      const active = Object.keys(p.map).every((n) => sfx.map[n] && sfx.map[n].file &&
        (sfx.map[n].file === 'preset-' + p.id || sfx.map[n].file.startsWith('preset-' + p.id + '-')));
      const row = document.createElement('div');
      row.className = 'sfxRow' + (active ? ' changed' : '');
      const nameEl = document.createElement('div');
      nameEl.className = 'name';
      const b = document.createElement('b');
      b.textContent = p.label;
      const small = document.createElement('small');
      small.style.whiteSpace = 'normal';
      small.textContent = (active ? 'Applied. ' : '') + p.desc;
      nameEl.append(b, small);
      const btns = document.createElement('div');
      btns.className = 'btns';
      const play = document.createElement('button');
      play.textContent = '▶';
      play.title = 'Listen';
      play.setAttribute('aria-label', 'Listen to ' + p.label);
      play.addEventListener('click', () => playPreset(p));
      const apply = document.createElement('button');
      apply.textContent = active ? 'Apply again' : 'Apply';
      apply.className = active ? '' : 'primary';
      apply.addEventListener('click', () => applySoundPreset(p));
      btns.append(play, apply);
      row.append(nameEl, btns);
      box.appendChild(row);
    }
  }

  // ---- The game's own sounds (we open the sound atlas inside the add-on for previews) ----
  let atlasUrl = '';
  let atlasPromise = null;
  const cycle = new Map(); // group -> next sound

  function loadAtlas() {
    if (atlasPromise) return atlasPromise;
    atlasPromise = (async () => {
      const url = atlasUrl || 'https://tetr.io/sfx/tetrio.opus.rsd';
      const res = await fetch(url);
      if (!res.ok) throw new Error("couldn't download the sound file (" + res.status + ')');
      const buf = await res.arrayBuffer();
      const dv = new DataView(buf);
      const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
      if (magic !== 'tRSD') throw new Error('sound file not recognized');
      let p = 12;
      const td = new TextDecoder();
      const list = [];
      for (;;) {
        const off = dv.getFloat32(p, true); p += 4;
        const n = dv.getUint32(p, true); p += 4;
        if (n === 0) break;
        list.push({ name: td.decode(new Uint8Array(buf, p, n)), off });
        p += n;
      }
      const alen = dv.getUint32(p, true);
      actx = actx || new AudioContext();
      const audio = await actx.decodeAudioData(buf.slice(p + 4, p + 4 + alen));
      const map = new Map();
      list.forEach((e, i) => {
        const end = i + 1 < list.length ? list[i + 1].off : audio.duration;
        map.set(e.name, { off: e.off, len: Math.max(0, end - e.off) });
      });
      return { audio, map };
    })();
    atlasPromise.catch(() => { atlasPromise = null; });
    return atlasPromise;
  }

  // Plays the group's sounds in turn on each click (combo_1, combo_2, …)
  function nextName(names) {
    const key = names.join(',');
    const i = cycle.get(key) || 0;
    cycle.set(key, (i + 1) % names.length);
    return names[i];
  }

  async function playOriginal(names) {
    const name = nextName(names);
    setMsg('Loading the game\'s sound…');
    try {
      const { audio, map } = await loadAtlas();
      const e = map.get(name);
      if (!e) {
        setMsg(`"${name}" isn't in the game's sound file.`, 'err');
        return;
      }
      const src = actx.createBufferSource();
      src.buffer = audio;
      src.connect(actx.destination);
      src.start(0, e.off, e.len);
      setMsg(names.length > 1
        ? `Playing: ${name} (${names.indexOf(name) + 1}/${names.length}). Press again for the next one.`
        : `Playing: ${name}`, 'ok');
    } catch (err) {
      setMsg('Couldn\'t play the game\'s sound: ' + (err.message || err) + '. Open TETR.IO once and try again.', 'err');
    }
  }

  async function preview(names) {
    const e = sfx.map[names[0]];
    if (!e || !e.file || !sfx.files[e.file]) {
      setMsg('No file chosen for this sound; the game\'s own sound is used.', '');
      return;
    }
    try {
      actx = actx || new AudioContext();
      const url = await fileUrl(e.file);
      if (!url) throw new Error('file not found');
      const ab = await (await fetch(url)).arrayBuffer();
      const buf = await actx.decodeAudioData(ab);
      const src = actx.createBufferSource();
      const g = actx.createGain();
      g.gain.value = typeof e.vol === 'number' ? e.vol : 1;
      src.buffer = buf;
      src.connect(g).connect(actx.destination);
      src.start();
    } catch (err) {
      setMsg('Couldn\'t play the preview: ' + (err.message || err), 'err');
    }
  }

  function makeRow(label, names, sub, comboable) {
    const st = groupState(names);
    const e = st.entry;
    const file = e && e.file ? sfx.files[e.file] : null;
    const vol = e && typeof e.vol === 'number' ? e.vol : 1;

    const rowEl = document.createElement('div');
    rowEl.className = 'sfxRow' + (st.changed ? ' changed' : '');

    const nameEl = document.createElement('div');
    nameEl.className = 'name';
    const b = document.createElement('b');
    b.textContent = label;
    const small = document.createElement('small');
    small.textContent = st.mixed ? 'Mixed settings' : file ? file.name : vol === 0 ? 'Muted' : 'Game\'s sound';
    small.title = names.join(', ');
    nameEl.append(b, small);

    const btns = document.createElement('div');
    btns.className = 'btns';
    const pick = document.createElement('button');
    pick.textContent = file ? 'Change' : 'File';
    pick.title = 'Pick your own sound file';
    pick.addEventListener('click', () => {
      pickTarget = { names, label };
      $('sfxFile').value = '';
      $('sfxFile').click();
    });
    const orig = document.createElement('button');
    orig.textContent = 'Orig ▶';
    orig.title = names.length > 1 ? 'Listen to the game\'s sound (next one on each press)' : 'Listen to the game\'s sound';
    orig.addEventListener('click', () => playOriginal(names));
    const play = document.createElement('button');
    play.textContent = 'New ▶';
    play.title = 'Listen to your sound';
    play.disabled = !file;
    play.addEventListener('click', () => preview(names));
    const reset = document.createElement('button');
    reset.textContent = '✕';
    reset.title = 'Back to the game\'s sound';
    reset.disabled = !st.changed;
    reset.addEventListener('click', async () => {
      for (const n of names) delete sfx.map[n];
      await save(`"${label}" is back to the game's sound. Reload the TETR.IO tab.`);
      render();
    });
    btns.append(pick, orig, play, reset);

    const volEl = document.createElement('div');
    volEl.className = 'vol';
    const volLabel = document.createElement('span');
    volLabel.textContent = 'Volume';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '200';
    slider.step = '5';
    slider.value = String(Math.round(vol * 100));
    slider.setAttribute('aria-label', `${window.tskinT(label)}: ${window.tskinT('Volume')}`);
    const out = document.createElement('output');
    out.textContent = slider.value + '%';
    slider.addEventListener('input', () => { out.textContent = slider.value + '%'; });
    slider.addEventListener('change', async () => {
      setEntries(names, { vol: Number(slider.value) / 100 });
      await save(`"${label}" volume ${slider.value}%. Reload the TETR.IO tab.`);
      render();
    });
    volEl.append(volLabel, slider, out);

    if (sub) {
      const s = document.createElement('small');
      s.textContent = sub;
      s.style.whiteSpace = 'normal';
      nameEl.appendChild(s);
    }
    rowEl.append(nameEl, btns, volEl);
    if (comboable) {
      const cl = document.createElement('label');
      cl.className = 'vol comboToggle';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!(e && e.combo);
      cb.addEventListener('change', async () => {
        setEntries(names, { combo: cb.checked });
        await save(cb.checked
          ? `"${label}" will rise in pitch with combo (harder on power combos). Reload the TETR.IO tab.`
          : `"${label}" won't change with combo. Reload the TETR.IO tab.`);
        render();
      });
      cl.append(cb, document.createTextNode(' Rise with combo (higher pitch as the combo grows)'));
      rowEl.appendChild(cl);
    }
    return rowEl;
  }

  function render() {
    $('sfxEnabled').checked = sfx.enabled !== false;
    $('sfxDuck').checked = sfx.duck !== false;

    renderPresets();
    const main = $('sfxMain');
    main.innerHTML = '';
    for (const cat of CATEGORIES) {
      const groups = cat.keys.map((k) => GROUP_BY_KEY.get(k)).filter(Boolean);
      const changed = groups.filter((g) => groupState(g.names).changed).length;
      const det = document.createElement('details');
      det.className = 'cat';
      det.open = openCats.has(cat.id);
      const sum = document.createElement('summary');
      sum.textContent = cat.label;
      const count = document.createElement('span');
      count.className = 'count';
      if (changed) {
        const b = document.createElement('b');
        b.textContent = changed;
        count.append(b, `/ ${groups.length} changed`);
      } else {
        count.textContent = `${groups.length} sounds`;
      }
      sum.appendChild(count);
      const list = document.createElement('div');
      list.className = 'sfxList';
      for (const g of groups) list.appendChild(makeRow(g.label, g.names, g.sub, g.combo));
      det.append(sum, list);
      det.addEventListener('toggle', () => {
        if (det.open) openCats.add(cat.id); else openCats.delete(cat.id);
        try { localStorage.setItem('tskinOpenCats', JSON.stringify([...openCats])); } catch (_) { /* ignore */ }
      });
      main.appendChild(det);
    }

    // Other sounds: the selected one + those changed before
    const sel = $('sfxOtherSelect');
    const names = (allNames.length ? allNames : [...GROUPED].sort()).filter((n) => !GROUPED.has(n));
    if (sel.options.length !== names.length + 1) {
      sel.innerHTML = '';
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = `Choose a sound… (${names.length} sounds)`;
      sel.appendChild(ph);
      for (const n of names) {
        const o = document.createElement('option');
        o.value = n;
        o.textContent = n;
        sel.appendChild(o);
      }
    }
    sel.value = otherSelected;
    $('sfxOtherHint').textContent = allNames.length
      ? ''
      : 'For the full list, open TETR.IO once with the add-on on; the list is read from the game\'s own sound file.';

    const other = $('sfxOther');
    other.innerHTML = '';
    const shown = new Set();
    const add = (n) => {
      if (!n || shown.has(n) || GROUPED.has(n)) return;
      shown.add(n);
      other.appendChild(makeRow(n, [n]));
    };
    add(otherSelected);
    Object.keys(sfx.map).sort().forEach(add);
  }

  async function handleFile(file) {
    if (!file || !pickTarget) return;
    const target = pickTarget;
    pickTarget = null;
    if (file.size > MAX_BYTES) {
      setMsg(`File too large (${(file.size / 1048576).toFixed(1)} MB). Keep it under 3 MB; a short sound effect is enough.`, 'err');
      return;
    }
    setMsg('Processing sound…');
    try {
      const ab = await file.arrayBuffer();
      actx = actx || new AudioContext();
      const buf = await actx.decodeAudioData(ab.slice(0)); // can it be decoded?
      const url = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        r.readAsDataURL(file);
      });
      const id = newId();
      sfx.files[id] = { url, name: file.name, duration: Math.round(buf.duration * 100) / 100 };
      setEntries(target.names, { file: id });
      await save(`${file.name} chosen for "${target.label}" (${buf.duration.toFixed(2)} s). Reload the TETR.IO tab.`);
      render();
    } catch (e) {
      setMsg('This file can\'t be played. Try MP3, OGG or WAV.', 'err');
    }
  }

  $('sfxFile').addEventListener('change', () => handleFile($('sfxFile').files[0]));

  $('sfxOtherSelect').addEventListener('change', () => {
    otherSelected = $('sfxOtherSelect').value;
    render();
    if (otherSelected) playOriginal([otherSelected]); // play it right away when picked
  });

  $('sfxDuck').addEventListener('change', async () => {
    sfx.duck = $('sfxDuck').checked;
    await save(sfx.duck
      ? 'Hard drop/hit/floor will be muted on line clears. Reload the TETR.IO tab.'
      : 'The game\'s piece sounds will also play on line clears. Reload the TETR.IO tab.');
  });

  $('sfxEnabled').addEventListener('change', async () => {
    sfx.enabled = $('sfxEnabled').checked;
    await save(sfx.enabled ? 'Custom sounds turned on. Reload the TETR.IO tab.' : 'Custom sounds turned off. Reload the TETR.IO tab.');
  });

  $('sfxResetAll').addEventListener('click', async () => {
    if (!Object.keys(sfx.map).length) {
      setMsg('All sounds are already the game\'s own.', '');
      return;
    }
    if (!confirm(window.tskinT('Delete all sound changes? The files you picked are removed from the add-on too.'))) return;
    sfx.map = {};
    await save('All sounds are back to the game\'s own. Reload the TETR.IO tab.');
    render();
  });

  // Changed in another open panel
  PanelSync.follow('sfx', (saved) => {
    const s = saved || {};
    sfx = { enabled: s.enabled !== false, duck: s.duck !== false, files: s.files || {}, map: s.map || {} };
    render();
  });

  chrome.storage.local.get(['sfx', 'sfxNames', 'sfxAtlasUrl']).then(({ sfx: saved, sfxNames, sfxAtlasUrl }) => {
    if (saved) sfx = { enabled: saved.enabled !== false, duck: saved.duck !== false, files: saved.files || {}, map: saved.map || {} };
    // Old versions kept the files inside "sfx": move them to separate keys once
    if (Object.values(sfx.files).some((f) => f && f.url)) save();
    if (Array.isArray(sfxNames)) allNames = sfxNames;
    if (typeof sfxAtlasUrl === 'string' && /^https:\/\/tetr\.io\//.test(sfxAtlasUrl)) atlasUrl = sfxAtlasUrl;
    render();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.sfxNames && Array.isArray(changes.sfxNames.newValue)) {
      allNames = changes.sfxNames.newValue;
      render();
    }
  });

  // So the combo set generator (combogen.js) can reach the settings here
  window.SfxApi = {
    get: () => sfx,
    save,
    render,
    audioContext: () => (actx = actx || new AudioContext())
  };
})();
