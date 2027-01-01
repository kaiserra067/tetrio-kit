// Profiles: the whole setup under a name, to switch back to with one click ("Profiles" tab), and the same for the Sounds tab
// only ("Sound profiles"). A profile is a copy: changing or deleting a skin, a background or a sound afterwards doesn't touch it.
// chrome.storage.local.profiles = {
//   list: [{ id, kind: 'all' | 'sfx', name, savedAt, sig, info: { skin, bg, sounds, music, thumb, live, video } }],
//   active: { all: id, sfx: id }, undo: { all: { at, video, active }, sfx: { at, active } }
// }
// prof_<id> = { settings, files }: the settings named in clean.js PROFILE_KEYS and the sound files (sfxf_*) they use.
// prof_undo-all / prof_undo-sfx: the settings from before the last switch. Songs aren't copied, only how they are used.
(() => {
  const KEYS = TSkinClean.PROFILE_KEYS;
  const store = chrome.storage.local;
  const MAX = 40;
  let data = { list: [], active: {}, undo: {} };
  const adopt = (v) => { data = { list: (v && v.list) || [], active: (v && v.active) || {}, undo: (v && v.undo) || {} }; };
  const saveList = async (more) => { PanelSync.mine('profiles', data); await store.set({ ...more, profiles: data }); };
  const readList = async () => adopt((await store.get('profiles')).profiles); // another panel may have changed it

  // ---- Reading and putting back settings ----
  const soundIds = (sfx) => [...new Set(Object.values((sfx && sfx.map) || {}).map((e) => e && e.file).filter(Boolean))];
  const read = async (kind) => {
    const s = await store.get(KEYS[kind]);
    if (s.music) s.music = TSkinClean.musicPart({ ...s.music, vol: Object.fromEntries(Object.entries(s.music.files || {}).map(([id, f]) => [id, (f && f.vol) ?? 1])) });
    return s;
  };
  const withFiles = async (settings) => {
    const keys = soundIds(settings.sfx).map((id) => 'sfxf_' + id);
    return { settings, files: keys.length ? await store.get(keys) : {} };
  };
  // Fingerprint of settings: is this profile the one in use? When something was saved doesn't count.
  const sigOf = (settings) => {
    const plain = Object.fromEntries(Object.entries(settings).map(([k, v]) => {
      if (!v || typeof v !== 'object') return [k, v];
      const { savedAt, ...rest } = v;
      return [k, rest];
    }));
    const s = stable(plain);
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36) + '-' + s.length.toString(36);
  };
  // The songs here stay; a profile only says how they are used. Songs that were deleted since are left out.
  const musicNow = (part, cur) => {
    if (!cur || !cur.files) return null;
    if (!part) return { ...cur, enabled: false };
    const files = Object.fromEntries(Object.entries(cur.files).map(([id, f]) => [id, part.vol[id] === undefined ? f : { ...f, vol: part.vol[id] }]));
    const playlist = part.playlist.filter((id) => files[id]);
    for (const id of Object.keys(files)) if (!playlist.includes(id)) playlist.push(id);
    return {
      ...cur, enabled: part.enabled, mode: part.mode, shuffle: part.shuffle, keepMenu: part.keepMenu, files, playlist,
      map: Object.fromEntries(Object.entries(part.map).filter(([, id]) => files[id]))
    };
  };
  // New values first, then what is no longer needed: if something fails on the way (disk full), nothing is lost
  const put = async (kind, { settings, files }) => {
    const before = await store.get(['music', 'sfx']);
    const next = { ...files, ...settings };
    delete next.music;
    const music = musicNow(settings.music, before.music);
    if (music) next.music = music;
    if (Object.keys(next).length) await store.set(next);
    const kept = new Set(Object.keys((settings.sfx && settings.sfx.files) || {}));
    const gone = KEYS[kind].filter((k) => k !== 'music' && !(k in settings));
    for (const id of Object.keys((before.sfx && before.sfx.files) || {})) if (!kept.has(id)) gone.push('sfxf_' + id);
    if (gone.length) await store.remove(gone);
  };
  const videoOf = (settings) => (settings.bg && settings.bg.video && settings.bg.video.id) || null;
  // active: the profile that is in use from now on; the one before belongs to what "undo" brings back
  const keepUndo = async (kind, copy, active) => {
    const old = data.undo[kind];
    data.undo = { ...data.undo, [kind]: { at: Date.now(), video: videoOf(copy.settings), active: data.active[kind] || null } };
    if (active !== undefined) data.active = { ...data.active, [kind]: active };
    await saveList({ ['prof_undo-' + kind]: copy });
    if (old && old.video) await dropVideo({ id: old.video });
  };
  // The panel is drawn anew with the settings that are there now; the message is shown after that
  const restart = (msg) => {
    try { sessionStorage.setItem('tskinAfter', JSON.stringify({ msg, y: scrollY })); } catch (_) { /* ignore */ }
    setTimeout(() => location.reload(), 500);
  };
  try {
    const after = JSON.parse(sessionStorage.getItem('tskinAfter') || 'null');
    sessionStorage.removeItem('tskinAfter');
    if (after) { setTimeout(() => { setMsg(after.msg, 'ok'); scrollTo(0, after.y); }, 60); }
  } catch (_) { /* ignore */ }

  // ---- What the buttons do ----
  const ownScene = (live) => !!live && !live.startsWith('resim-'); // draws something of its own, not the player's picture
  const infoOf = async (kind, s) => {
    const live = s.live && s.live.on ? s.live.id : null, bg = s.bg && s.bg.enabled !== false ? s.bg : null;
    return {
      skin: (s.skin && s.skin.enabled !== false && s.skin.name) || '', bg: (bg && bg.name) || '', sounds: s.sfx && s.sfx.enabled !== false ? Object.keys(s.sfx.map || {}).length : 0,
      music: !!(s.music && s.music.enabled), live, video: videoOf(s), thumb: kind === 'all' && bg && !ownScene(live) ? await makeThumb(bg.url, 160) : null
    };
  };
  const cleanName = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const freeName = (kind) => {
    const names = new Set(data.list.filter((p) => p.kind === kind).map((p) => p.name));
    for (let n = 1; ; n++) { const name = window.tskinT(kind === 'sfx' ? 'Sound profile {0}' : 'Profile {0}', String(n)); if (!names.has(name)) return name; }
  };
  const fail = (e) => setMsg('Couldn\'t save: ' + (e.message || e), 'err');
  let busy = false, line = Promise.resolve();
  const inLine = (fn) => (line = line.then(fn)); // never two writing a profile at the same time
  const once = (fn) => async (...a) => { // one at a time: a double click must not switch twice
    if (busy) return;
    busy = true;
    await inLine(async () => { try { await readList(); await fn(...a); } catch (e) { fail(e); } finally { busy = false; } });
    render();
  };

  // A wallpaper that is picked, added or adjusted while a profile is in use belongs to that profile: it is saved there right
  // away, so it is still there after switching to another profile and back. Everything else waits for "Update". Turning the
  // background off or deleting it isn't saved by itself: a profile never loses its wallpaper unasked.
  const WALL = ['bg', 'live'];
  const wallOf = (s) => Object.fromEntries(WALL.map((k) => [k, s[k]]));
  let wallWaits = false;
  const keepWall = () => {
    if (wallWaits) return; // that one will save what is there by then
    wallWaits = true;
    inLine(async () => {
      wallWaits = false;
      try {
        await readList();
        const p = data.list.find((x) => x.id === data.active.all), key = p && 'prof_' + p.id;
        const saved = p && (await store.get(key))[key];
        if (!saved || !saved.settings) return;
        const now = await read('all');
        if (sigOf(wallOf(saved.settings)) === sigOf(wallOf(now))) return;
        const inUse = sigOf({ ...now, ...wallOf(saved.settings) }) === p.sig; // nothing but the wallpaper was different
        const settings = { ...saved.settings }, video = p.info && p.info.video;
        for (const k of WALL) if (now[k] === undefined) delete settings[k]; else settings[k] = now[k];
        Object.assign(p, { savedAt: Date.now(), sig: sigOf(inUse ? now : settings), info: await infoOf('all', settings) });
        await saveList({ [key]: { ...saved, settings } });
        if (video && video !== p.info.video) await dropVideo({ id: video });
      } catch (e) { fail(e); }
      render();
    });
  };
  document.addEventListener('tskin:wallpaper', keepWall);

  const create = once(async (kind, raw) => {
    if (data.list.length >= MAX) { setMsg('That\'s the limit of 40 profiles. Delete one you no longer use.', 'err'); return; }
    const name = cleanName(raw) || freeName(kind), settings = await read(kind);
    const id = 'p' + newId();
    data.list.push({ id, kind, name, savedAt: Date.now(), sig: sigOf(settings), info: await infoOf(kind, settings) });
    data.active = { ...data.active, [kind]: id };
    await saveList({ ['prof_' + id]: await withFiles(settings) });
    setMsg(`Profile "${name}" saved.`, 'ok');
  });
  const update = once(async (id) => {
    const p = data.list.find((x) => x.id === id);
    if (!p) return;
    const settings = await read(p.kind), video = p.info && p.info.video;
    Object.assign(p, { savedAt: Date.now(), sig: sigOf(settings), info: await infoOf(p.kind, settings) });
    data.active = { ...data.active, [p.kind]: id };
    await saveList({ ['prof_' + id]: await withFiles(settings) });
    if (video) await dropVideo({ id: video });
    setMsg(`Profile "${p.name}" now has your current settings.`, 'ok');
  });
  const use = once(async (id) => {
    const p = data.list.find((x) => x.id === id), key = 'prof_' + id;
    const saved = p && (await store.get(key))[key];
    if (!saved || !saved.settings) { setMsg('This profile\'s settings can\'t be read any more. Delete it and save a new one.', 'err'); return; }
    await keepUndo(p.kind, await withFiles(await read(p.kind)));
    await put(p.kind, saved);
    // What counts as "in use" is what is there now (e.g. without the songs that were deleted since)
    p.sig = sigOf(await read(p.kind));
    data.active = { ...data.active, [p.kind]: id };
    await saveList({ needsReload: true });
    restart(`Switched to "${p.name}".`);
  });
  const undo = once(async (kind) => {
    const key = 'prof_undo-' + kind, saved = (await store.get(key))[key];
    if (!saved || !saved.settings) { setMsg('There is nothing to go back to.', 'err'); return; }
    const copy = await withFiles(await read(kind)), before = data.undo[kind];
    await put(kind, saved);
    await keepUndo(kind, copy, (before && before.active) || null); // swaps the two: a second press switches forward again
    await store.set({ needsReload: true });
    restart('Your settings from before the switch are back.');
  });
  const rename = once(async (id, raw) => {
    const p = data.list.find((x) => x.id === id), name = cleanName(raw);
    if (!p || !name || name === p.name) return;
    p.name = name;
    await saveList();
  });
  const remove = once(async (id) => {
    const p = data.list.find((x) => x.id === id);
    if (!p) return;
    data.list = data.list.filter((x) => x.id !== id);
    await saveList();
    await store.remove('prof_' + id);
    if (p.info && p.info.video) await dropVideo({ id: p.info.video });
    setMsg(`Profile "${p.name}" deleted. Your current settings stay.`, 'ok');
  });

  // ---- Ready profiles: only the look (skin, background, design, grid); ghost, garbage, board size, sounds and game settings stay ----
  const READY = [
    { id: 'sweet', name: 'Sweet', sub: 'Smiling blocks, pandas, pastel grid', skin: 'sevimli', bg: ['panda', 'Bamboo pandas'], theme: 'sakura', grid: { style: 'mix-pets', coloring: 'pastel' } },
    { id: 'calm', name: 'Atmosphere', sub: 'Glass blocks under the northern lights', skin: 'cam', bg: ['kutup-isik', 'Northern lights'], theme: 'default', grid: { style: 'dots', color: '#5dbbd3' } },
    { id: 'war', name: 'War', sub: 'Lava blocks on the battlefield', skin: 'lav', bg: ['savas-alani', 'Field of swords'], theme: 'default', grid: { style: 'rivets', color: '#d9545b' } }
  ];
  const useReady = once(async (r) => {
    const { live, board } = await store.get(['live', 'board']);
    await keepUndo('all', await withFiles(await read('all')));
    await applyPreset(r.skin);
    await store.set({
      bg: await readyBg(...r.bg), live: { ...(live || {}), on: false },
      theme: await ThemeApi.build(r.theme), board: { ...(board || {}), bgColor: null, invert: false, blackBorder: false, grid: GridCells.look(r.grid) }, needsReload: true
    });
    data.active = { ...data.active, all: null };
    await saveList();
    restart(`Ready profile "${window.tskinT(r.name)}" is on. Your sounds and game settings stayed as they were.`);
  });

  // ---- Drawing ----
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const describe = (p) => {
    const i = p.info || {}, out = [];
    if (p.kind === 'all') out.push(window.tskinT(i.skin || 'Default skin'));
    if (p.kind === 'all' && i.bg && !ownScene(i.live)) out.push(window.tskinT(i.bg));
    if (p.kind === 'all' && i.live && (ownScene(i.live) || !i.bg)) out.push(window.tskinT('Live background'));
    out.push(i.sounds ? window.tskinT('{0} sounds changed', String(i.sounds)) : window.tskinT('Game\'s sounds'));
    if (i.music) out.push(window.tskinT('Custom music'));
    return out.join(' · ');
  };
  let editing = null; // id of the profile being renamed
  const row = (p, now) => {
    const active = data.active[p.kind] === p.id, inUse = p.sig === now, changed = active && !inUse;
    const name = el('div', { className: 'name' });
    if (editing === p.id) {
      const input = el('input', { type: 'text', value: p.name, maxLength: 40, className: 'textIn' });
      input.setAttribute('aria-label', 'Name of the profile');
      const done = (keep) => { if (editing !== p.id) return; editing = null; if (keep) rename(p.id, input.value); else render(); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') { e.preventDefault(); done(false); } });
      input.addEventListener('blur', () => done(true));
      name.append(input);
      setTimeout(() => { input.focus(); input.select(); });
    } else {
      const title = el('b', { textContent: p.name });
      title.setAttribute('data-noi18n', '');
      name.append(title);
      if (inUse || changed) name.append(el('span', { className: 'profTag' + (changed ? ' changed' : ''), textContent: inUse ? 'In use' : 'Changed since' }));
    }
    const info = el('small', { textContent: describe(p) });
    info.setAttribute('data-noi18n', '');
    name.append(info);
    const btn = (text, title, fn, cls = '') => { const b = el('button', { type: 'button', textContent: text, title, className: cls }); b.addEventListener('click', fn); return b; };
    const del = btn('✕', 'Delete', () => {
      if (del.classList.contains('sure')) { remove(p.id); return; }
      del.classList.add('sure');
      del.textContent = 'Delete?';
      setTimeout(() => { del.classList.remove('sure'); del.textContent = '✕'; }, 3000);
    }, 'del');
    const pen = btn('✎', 'Rename', () => { editing = p.id; render(); });
    for (const b of [del, pen]) b.setAttribute('aria-label', `${window.tskinT(b.title)}: ${p.name}`);
    const btns = el('div', { className: 'btns' },
      btn('Use', 'Switch to this profile', () => use(p.id), inUse ? '' : 'primary'), btn('Update', 'Save your current settings into this profile', () => update(p.id)), pen, del);
    btns.firstChild.disabled = inUse;
    btns.children[1].disabled = inUse;
    const out = el('div', { className: 'sfxRow profRow' + (inUse ? ' changed' : '') });
    if (p.kind === 'all') {
      const i = p.info || {}, src = i.thumb || (i.live && `presets/live/${i.live}.webp`);
      const pic = el('div', { className: 'profPic' });
      if (src) pic.append(el('img', { alt: '', src, decoding: 'async', loading: 'lazy' }));
      out.append(pic);
      out.classList.add('withPic');
    }
    out.append(name, btns);
    return out;
  };

  let drawNo = 0;
  async function render() {
    const no = ++drawNo;
    const used = data.list.find((p) => p.id === data.active.all), note = $('wallProfile');
    note.hidden = !used;
    if (used) note.textContent = `Profile in use: ${used.name}. The wallpaper you pick here is saved in it.`;
    for (const [kind, tab, box, empty, back] of [['all', 'profiles', 'profAll', 'profAllEmpty', 'profAllUndo'], ['sfx', 'sfx', 'profSfx', 'profSfxEmpty', 'profSfxUndo']]) {
      if (!tabOpened.has(tab)) continue; // done when the tab is opened
      const mine = data.list.filter((p) => p.kind === kind);
      const now = mine.length ? sigOf(await read(kind)) : '';
      if (no !== drawNo) return;
      $(empty).hidden = !!mine.length;
      $(back).hidden = !data.undo[kind];
      $(box).replaceChildren(...mine.map((p) => row(p, now)));
    }
  }
  for (const [kind, input, button, back] of [['all', 'profAllName', 'profAllSave', 'profAllUndo'], ['sfx', 'profSfxName', 'profSfxSave', 'profSfxUndo']]) {
    const go = () => { const v = $(input).value; $(input).value = ''; create(kind, v); };
    $(button).addEventListener('click', go);
    $(input).addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    $(back).addEventListener('click', () => undo(kind));
  }
  for (const r of READY) {
    const b = el('button', { type: 'button', className: 'preset profReady' },
      el('img', { alt: '', src: `presets/bg/${r.bg[0]}-s.webp`, loading: 'lazy', decoding: 'async' }), el('b', { textContent: r.name }), el('small', { textContent: r.sub }));
    b.addEventListener('click', () => useReady(r));
    $('profReady').append(b);
  }

  // Which one is in use changes with every setting
  let timer = 0;
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local' || busy || !KEYS.all.some((k) => ch[k])) return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (!editing) render(); }, 300);
  });
  PanelSync.follow('profiles', (v) => { adopt(v); render(); });
  for (const tab of ['profiles', 'sfx']) onTab(tab, render);
  readList().then(render);
})();
