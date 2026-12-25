// "Sounds" tab > Music: play your own music instead of the game's.
// chrome.storage.local.music = {
//   enabled: bool,
//   mode: 'playlist' (every song the game plays becomes one of yours) | 'replace' (chosen song by song),
//   files: { id: { name, duration, lufs, vol } }   the contents are stored apart, see "file contents" below
//   playlist: [id],  map: { gameSong: id },  shuffle: bool,  keepMenu: bool,  skip: [gameSong]
// }
// Loudness: each file's integrated loudness (ITU BS.1770) is measured here; in game it is played as loud as
// the game's own music (inject.js, MUSIC_REF_LUFS).
(() => {
  const MAX_BYTES = 25 * 1024 * 1024;
  const SR = 48000;
  const REF_LUFS = -25; // the game's music after its own per-song gain (same as inject.js)

  // The game's songs: [id, name, artist, group]. The dynamic "zenith tower" music isn't here: it is built from
  // several layers that are loaded another way, so it can't be replaced.
  const SONGS = [
    ['kuchu-toshi', 'aerial city', 'CHIKA', 'menu'],
    ['christmas-city-2024', 'christmas city (2024 version)', 'DR OCELOT', 'menu'],
    ['gin-toshi', 'silver city', 'DR OCELOT', 'menu'],
    ['shikiichi-made-mousukoshi', 'to the limit', 'KAMIYA', 'menu'],
    ['touhoudaiensei', 'the great eastern expedition', 'TAKAYUKI', 'menu'],
    ['asayake-no-taiyou', 'morning sun', 'KAMOKING', 'menu'],
    ['in-sorrow-and-pains', 'in sorrow and pains', 'MIRERA', 'menu'],
    ['success-story', 'success story', 'AKIKO SHIOYAMA', 'menu'],
    ['kaiser-hige-na-neko', 'classy cat', 'KAMOKING', 'menu'],
    ['philosophy', 'philosophy', 'L-side', 'menu'],
    ['smoke', 'smoke', 'FUJINAWA KAZUHIKO', 'menu'],
    ['aijin-sanka', 'lover\'s song', 'OMEGANE', 'menu'],
    ['honemi-ni-shimiiru-karasukaze', 'piercing wind', 'KVK', 'calm'],
    ['inorimichite', 'inorimichite', 'CHIKA', 'calm'],
    ['kaze-no-sanpomichi', 'wind trail', 'CHIKA', 'calm'],
    ['muscat-to-shiroi-osara', 'muscat and white dishes', 'TAKAHASHI TAKASHI', 'calm'],
    ['natsuzora-to-syukudai', 'summer sky and homework', 'TAKAHASHI TAKASHI', 'calm'],
    ['akindo', 'akindo', 'CHIKA', 'calm'],
    ['yoru-no-niji', 'rainbow of the night', 'AIBA MAKOTO', 'calm'],
    ['akai-tsuchi-wo-funde', 'step on the scarlet soil', 'KAMOKING', 'calm'],
    ['burari-tokyo', 'hanging out in tokyo', 'MEESAN', 'calm'],
    ['prism', 'prism', 'AIBA MAKOTO', 'calm'],
    ['fuyu-no-jinkoueisei', 'winter satellite', 'SUDO MIKADUKI', 'calm'],
    ['hatsuyuki', 'first snow', 'YOSHI', 'calm'],
    ['kansen-gairo', 'main street', 'CHIKA', 'calm'],
    ['21seiki-no-hitobito', 'twenty-first century people', 'OMEGANE', 'calm'],
    ['haru-wo-machinagara', 'waiting for spring to come', 'OMEGANE', 'calm'],
    ['go-go-go-summer', 'go go go summer', 'NOBUHAMU', 'calm'],
    ['sasurai-no-hitoritabi', 'lonely journey', 'NAOKI HIRAI', 'calm'],
    ['wakana', 'young leaves', 'CHIKA', 'calm'],
    ['zange-no-ma', 'confession', 'OMEGANE', 'calm'],
    ['subarashii-nichijou', 'amazing everyday', 'TSUTOMU', 'calm'],
    ['asphalt', 'asphalt', 'CHIKA', 'calm'],
    ['madobe-no-hidamari', 'by the sunlit window', 'CHIKA', 'calm'],
    ['minamoto', 'origin', 'CHIKA', 'calm'],
    ['sora-no-sakura', 'cherry blossom season', 'CHIKA', 'calm'],
    ['suiu', 'raindrops', 'CHIKA', 'calm'],
    ['freshherb-wreath-wo-genkan-ni', 'entrance wreath', 'CHIKA', 'calm'],
    ['back-water', 'backwater', 'KAMOKING', 'battle'],
    ['burning-heart', 'burning heart', 'KAMOKING', 'battle'],
    ['hayate-no-sei', 'storm spirit', 'KAMOKING', 'battle'],
    ['ice-eyes', 'ice eyes', 'KAMOKING', 'battle'],
    ['ima-koso', 'the time is now', 'TOMOKI', 'battle'],
    ['risky-area', 'risky area', 'MIKIYA KOMABA', 'battle'],
    ['chiheisen-wo-koete', 'over the horizon', 'KAMOKING', 'battle'],
    ['moyase-toushi-yobisamase-tamashii', 'burning spirit, awakening soul', 'KAMOKING', 'battle'],
    ['naraku-heno-abyssmaze', 'maze of the abyss', 'KAMOKING', 'battle'],
    ['samurai-sword', 'samurai sword', 'KAMOKING', 'battle'],
    ['super-machine-soul', 'super machine soul', 'KAMOKING', 'battle'],
    ['uchuu-5239', 'universe 5239', 'KAMOKING', 'battle'],
    ['ultra-super-heros', 'ultra super heroes', 'KAMOKING', 'battle'],
    ['hyper-velocity', 'hyper velocity', 'KAMOKING', 'special'],
    ['carol-of-the-blocks-2024', 'carol of the blocks (2024 version)', 'DR OCELOT', 'special'],
    ['cross-strike-dispatch', 'cross-strike dispatch', 'DR OCELOT', 'special'],
    ['shiroi-hyoutan', 'white calabash', 'CHIKA', 'special']
  ];
  const GROUPS = [
    { id: 'menu', label: 'Menu music' },
    { id: 'calm', label: 'Calm songs' },
    { id: 'battle', label: 'Battle songs' },
    { id: 'special', label: 'Special songs' }
  ];
  const MENU_SONGS = SONGS.filter((s) => s[3] === 'menu').map((s) => s[0]);

  let music = { enabled: false, mode: 'playlist', files: {}, playlist: [], map: {}, shuffle: true, keepMenu: false };
  let openGroups = new Set();
  try { openGroups = new Set(JSON.parse(localStorage.getItem('tskinOpenMusic') || '[]')); } catch (_) { /* ignore */ }
  let player = null; // { id, src, g } while a preview plays
  let actx = null;

  const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fileKey = (id) => 'musf_' + id;
  const fmtTime = (s) => { const t = Math.round(s || 0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const fileIds = () => music.playlist.filter((id) => music.files[id]);

  // ---------------------------------------------------------------- file contents
  // Browser: pieces of 1 MB, so the game page can read a song little by little (bridge.js):
  //   musf_<id> = { parts, size },  musf_<id>.0, musf_<id>.1 … = base64
  // Desktop: one data URL under musf_<id>; main.js turns it into a file. The browser version did the same before 1.14.
  const PIECE = 1024 * 1024;
  const store = chrome.storage.local;
  const asDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  const partKeys = (id, head) => Array.from({ length: (head && head.parts) || 0 }, (_, n) => fileKey(id) + '.' + n);
  async function writeFile(id, blob) {
    if (window.tskinDesktop) { await store.set({ [fileKey(id)]: await asDataUrl(blob) }); return; }
    const head = { parts: Math.ceil(blob.size / PIECE), size: blob.size };
    const keys = partKeys(id, head);
    try {
      for (const [n, k] of keys.entries()) {
        const url = await asDataUrl(blob.slice(n * PIECE, (n + 1) * PIECE));
        await store.set({ [k]: url.slice(url.indexOf(',') + 1) });
      }
      await store.set({ [fileKey(id)]: head }); // last: a half-written song is never used
    } catch (e) {
      await store.remove(keys).catch(() => {});
      throw e;
    }
  }
  async function readFile(id) { // ArrayBuffer or null
    const head = (await store.get(fileKey(id)))[fileKey(id)];
    if (typeof head === 'string') return (await fetch(head)).arrayBuffer();
    if (!head) return null;
    const blobs = [];
    for (const k of partKeys(id, head)) blobs.push(await (await fetch('data:;base64,' + (await store.get(k))[k])).blob());
    return new Blob(blobs).arrayBuffer();
  }
  async function deleteFile(id) {
    const head = (await store.get(fileKey(id)))[fileKey(id)];
    await store.remove([fileKey(id), ...partKeys(id, head)]);
  }
  window.TSkinFiles = { write: writeFile, read: readFile, remove: deleteFile }; // also for moving wallpapers (popup.js, ids video-*)
  // Songs added before 1.14 (browser): store them in pieces once
  async function splitOldFiles() {
    if (window.tskinDesktop) return;
    for (const id of fileIds()) {
      const head = (await store.get(fileKey(id)))[fileKey(id)];
      if (typeof head !== 'string') continue;
      await writeFile(id, await (await fetch(head)).blob());
      if (!music.files[id]) await deleteFile(id); // removed meanwhile
    }
  }

  async function save(msg) {
    try {
      for (const id of Object.keys(music.files)) if (!music.playlist.includes(id)) music.playlist.push(id);
      music.playlist = music.playlist.filter((id) => music.files[id]);
      for (const [song, id] of Object.entries(music.map)) if (!music.files[id]) delete music.map[song];
      music.skip = music.keepMenu ? MENU_SONGS.slice() : [];
      PanelSync.mine('music', music);
      await chrome.storage.local.set({ music });
      if (msg) setMsg(msg, 'ok');
    } catch (e) {
      setMsg('Couldn\'t save: ' + (e.message || e), 'err');
    }
  }

  // ---------------------------------------------------------------- loudness (ITU BS.1770 integrated, 48 kHz)
  // One pass over the samples: a whole song is too long to keep filtered copies of it.
  function integratedLufs(buffer) {
    const chs = [];
    for (let c = 0; c < Math.min(2, buffer.numberOfChannels); c++) chs.push(buffer.getChannelData(c));
    const blk = Math.round(0.1 * SR); // 100 ms pieces; a 400 ms block is 4 of them (75% overlap)
    const nSub = Math.floor(chs[0].length / blk);
    if (nSub < 4) return null;
    const sub = new Float64Array(nSub);
    for (const x of chs) {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      for (let k = 0; k < nSub; k++) {
        let s = 0;
        for (let i = k * blk, end = i + blk; i < end; i++) {
          const v = x[i];
          // K-weighting: high shelf, then high-pass (same filters as combogen.js)
          const y = 1.53512485958697 * v - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2;
          x2 = x1; x1 = v;
          const z = y - 2 * y1 + y2 + 1.99004745483398 * z1 - 0.99007225036621 * z2;
          y2 = y1; y1 = y;
          z2 = z1; z1 = z;
          s += z * z;
        }
        sub[k] += s;
      }
    }
    const mono = chs.length === 1 ? 2 : 1; // a mono file plays on both speakers
    const blocks = [];
    for (let k = 0; k + 4 <= nSub; k++) blocks.push(mono * (sub[k] + sub[k + 1] + sub[k + 2] + sub[k + 3]) / (4 * blk));
    const L = (z) => -0.691 + 10 * Math.log10(z || 1e-12);
    const abs = blocks.filter((z) => L(z) > -70);
    if (!abs.length) return null;
    const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
    const kept = abs.filter((z) => L(z) > rel);
    return Math.round(L(kept.reduce((a, b) => a + b, 0) / kept.length) * 100) / 100;
  }

  const playGain = (f) => Math.min(4, Math.pow(10, (REF_LUFS - (typeof f.lufs === 'number' ? f.lufs : REF_LUFS)) / 20)) *
    (typeof f.vol === 'number' ? f.vol : 1);

  // ---------------------------------------------------------------- preview
  function stop() {
    if (!player) return;
    try { player.src.stop(); } catch (_) { /* ignore */ }
    player = null;
    render();
  }

  async function play(id) {
    if (player && player.id === id) { stop(); return; }
    stop();
    const f = music.files[id];
    if (!f) return;
    setMsg('Loading…');
    try {
      const bytes = await readFile(id);
      if (!bytes) throw new Error('file not found');
      actx = actx || new AudioContext();
      const buf = await actx.decodeAudioData(bytes);
      const src = actx.createBufferSource();
      const g = actx.createGain();
      g.gain.value = playGain(f); // matched to the game's music, like in game
      src.buffer = buf;
      src.connect(g).connect(actx.destination);
      src.onended = () => { if (player && player.src === src) { player = null; render(); } };
      src.start();
      player = { id, src, g };
      setMsg('Playing: ' + f.name, 'ok');
      render();
    } catch (e) {
      setMsg('Couldn\'t play it: ' + (e.message || e), 'err');
    }
  }

  // ---------------------------------------------------------------- adding / removing files
  async function addFiles(list) {
    const files = [...list];
    let added = 0;
    for (const file of files) {
      if (file.size > MAX_BYTES) {
        setMsg(`${file.name} is too large (${(file.size / 1048576).toFixed(1)} MB). Keep each file under 25 MB.`, 'err');
        continue;
      }
      setMsg(`Measuring ${file.name}…`);
      try {
        const ab = await file.arrayBuffer();
        const buf = await new OfflineAudioContext(2, 1, SR).decodeAudioData(ab.slice(0)); // 48 kHz for the measurement
        const lufs = integratedLufs(buf);
        const id = newId();
        await writeFile(id, file);
        music.files[id] = { name: file.name, duration: Math.round(buf.duration * 10) / 10, lufs, vol: 1 };
        music.playlist.push(id);
        added++;
      } catch (e) {
        setMsg(`${file.name} can't be played. Try MP3, OGG, WAV or M4A.`, 'err');
        return finishAdd(added);
      }
    }
    return finishAdd(added);
  }

  async function finishAdd(added) {
    if (!added) { render(); return; }
    music.enabled = true;
    await save(added === 1 ? 'Music added. Reload the TETR.IO tab.' : `${added} songs added. Reload the TETR.IO tab.`);
    render();
  }

  async function removeFile(id) {
    const f = music.files[id];
    if (!f) return;
    if (player && player.id === id) stop();
    delete music.files[id];
    await deleteFile(id);
    await save(`${f.name} removed. Reload the TETR.IO tab.`);
    render();
  }

  async function move(id, dir) {
    const i = music.playlist.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= music.playlist.length) return;
    [music.playlist[i], music.playlist[j]] = [music.playlist[j], music.playlist[i]];
    await save();
    render();
  }

  // ---------------------------------------------------------------- screen
  function fileRow(id, idx, count) {
    const f = music.files[id];
    const row = document.createElement('div');
    row.className = 'sfxRow';
    const nameEl = document.createElement('div');
    nameEl.className = 'name';
    const b = document.createElement('b');
    b.textContent = f.name;
    b.title = f.name;
    b.style.cssText = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';
    const small = document.createElement('small');
    const used = Object.values(music.map).filter((x) => x === id).length;
    small.textContent = fmtTime(f.duration) + (music.mode === 'replace' ? ` · replaces ${used}` : '');
    nameEl.append(b, small);

    const btns = document.createElement('div');
    btns.className = 'btns';
    const playing = player && player.id === id;
    const pl = document.createElement('button');
    pl.textContent = playing ? '■' : '▶';
    pl.title = playing ? 'Stop' : 'Listen (level matched to the game\'s music)';
    pl.setAttribute('aria-label', pl.title);
    pl.addEventListener('click', () => play(id));
    btns.appendChild(pl);
    if (music.mode === 'playlist' && !music.shuffle) {
      const up = document.createElement('button');
      up.textContent = '↑';
      up.title = 'Move up';
      up.disabled = idx === 0;
      up.addEventListener('click', () => move(id, -1));
      const down = document.createElement('button');
      down.textContent = '↓';
      down.title = 'Move down';
      down.disabled = idx === count - 1;
      down.addEventListener('click', () => move(id, 1));
      btns.append(up, down);
    }
    const del = document.createElement('button');
    del.textContent = '✕';
    del.title = 'Remove this song';
    del.setAttribute('aria-label', 'Remove this song');
    del.addEventListener('click', () => removeFile(id));
    btns.appendChild(del);

    const volEl = document.createElement('div');
    volEl.className = 'vol';
    const volLabel = document.createElement('span');
    volLabel.textContent = 'Volume';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '200';
    slider.step = '5';
    slider.value = String(Math.round((typeof f.vol === 'number' ? f.vol : 1) * 100));
    slider.setAttribute('aria-label', `${f.name}: ${window.tskinT('Volume')}`);
    const out = document.createElement('output');
    out.textContent = slider.value + '%';
    slider.addEventListener('input', () => {
      out.textContent = slider.value + '%';
      f.vol = Number(slider.value) / 100;
      if (player && player.id === id) player.g.gain.value = playGain(f); // hear the change right away
    });
    slider.addEventListener('change', async () => {
      f.vol = Number(slider.value) / 100;
      await save(`${f.name}: volume ${slider.value}%. Reload the TETR.IO tab.`);
    });
    volEl.append(volLabel, slider, out);
    row.append(nameEl, btns, volEl);
    return row;
  }

  function fileSelect(value, includeMixed) {
    const sel = document.createElement('select');
    const add = (v, text) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = text;
      sel.appendChild(o);
    };
    if (includeMixed) add('*', 'Change all…');
    add('', 'Game\'s song');
    for (const id of fileIds()) add(id, music.files[id].name);
    sel.value = value;
    return sel;
  }

  function renderMap() {
    const box = $('musMap');
    box.innerHTML = '';
    for (const g of GROUPS) {
      const songs = SONGS.filter((s) => s[3] === g.id);
      const changed = songs.filter((s) => music.map[s[0]]).length;
      const det = document.createElement('details');
      det.className = 'cat';
      det.open = openGroups.has(g.id);
      const sum = document.createElement('summary');
      sum.textContent = g.label;
      const count = document.createElement('span');
      count.className = 'count';
      if (changed) {
        const b = document.createElement('b');
        b.textContent = changed;
        count.append(b, `/ ${songs.length} replaced`);
      } else {
        count.textContent = `${songs.length} songs`;
      }
      sum.appendChild(count);
      const list = document.createElement('div');
      list.className = 'sfxList';

      // The whole group at once
      const allRow = document.createElement('div');
      allRow.className = 'musSong all';
      const allName = document.createElement('span');
      allName.textContent = 'All songs in this group';
      const allSel = fileSelect('*', true);
      allSel.setAttribute('aria-label', 'All songs in this group');
      allSel.addEventListener('change', async () => {
        const v = allSel.value;
        if (v === '*') return;
        for (const s of songs) { if (v) music.map[s[0]] = v; else delete music.map[s[0]]; }
        await save(v ? `${g.label}: all songs now play ${music.files[v].name}. Reload the TETR.IO tab.`
          : `${g.label}: all songs are back to the game's. Reload the TETR.IO tab.`);
        render();
      });
      allRow.append(allName, allSel);
      list.appendChild(allRow);

      for (const [song, name, artist] of songs) {
        const row = document.createElement('div');
        row.className = 'musSong' + (music.map[song] ? ' changed' : '');
        const label = document.createElement('span');
        const b = document.createElement('b');
        b.textContent = name;
        const small = document.createElement('small');
        small.textContent = artist;
        label.append(b, small);
        const sel = fileSelect(music.map[song] || '', false);
        sel.setAttribute('aria-label', name);
        sel.addEventListener('change', async () => {
          if (sel.value) music.map[song] = sel.value; else delete music.map[song];
          await save(sel.value ? `"${name}" now plays ${music.files[sel.value].name}. Reload the TETR.IO tab.`
            : `"${name}" is back to the game's song. Reload the TETR.IO tab.`);
          render();
        });
        row.append(label, sel);
        list.appendChild(row);
      }
      det.append(sum, list);
      det.addEventListener('toggle', () => {
        if (det.open) openGroups.add(g.id); else openGroups.delete(g.id);
        try { localStorage.setItem('tskinOpenMusic', JSON.stringify([...openGroups])); } catch (_) { /* ignore */ }
      });
      box.appendChild(det);
    }
  }

  function render() {
    const ids = fileIds();
    $('musEnabled').checked = !!music.enabled;
    $('musMode').value = music.mode === 'replace' ? 'replace' : 'playlist';
    $('musShuffle').checked = music.shuffle !== false;
    $('musKeepMenu').checked = !!music.keepMenu;
    $('musPlaylistOpts').hidden = music.mode === 'replace';
    $('musMapBox').hidden = music.mode !== 'replace';
    $('musModeHint').textContent = music.mode === 'replace'
      ? 'Pick a song of yours for each game song you want to replace. The others stay the game\'s.'
      : 'Every song the game plays is replaced by one of yours, taking turns. Each game song keeps the same song of yours until TETR.IO is reloaded.';
    const list = $('musFiles');
    list.innerHTML = '';
    ids.forEach((id, i) => list.appendChild(fileRow(id, i, ids.length)));
    $('musEmpty').hidden = ids.length > 0;
    $('musOptions').hidden = ids.length === 0;
    if (music.mode === 'replace') renderMap();
  }

  $('musAdd').addEventListener('click', () => { $('musFile').value = ''; $('musFile').click(); });
  $('musFile').addEventListener('change', () => addFiles($('musFile').files));

  $('musEnabled').addEventListener('change', async () => {
    music.enabled = $('musEnabled').checked;
    await save(music.enabled ? 'Custom music turned on. Reload the TETR.IO tab.' : 'Custom music turned off. Reload the TETR.IO tab.');
  });
  $('musMode').addEventListener('change', async () => {
    music.mode = $('musMode').value === 'replace' ? 'replace' : 'playlist';
    await save(music.mode === 'replace' ? 'Music: song by song. Reload the TETR.IO tab.' : 'Music: playlist. Reload the TETR.IO tab.');
    render();
  });
  $('musShuffle').addEventListener('change', async () => {
    music.shuffle = $('musShuffle').checked;
    await save(music.shuffle ? 'Your songs play in random order. Reload the TETR.IO tab.' : 'Your songs play in list order. Reload the TETR.IO tab.');
    render();
  });
  $('musKeepMenu').addEventListener('change', async () => {
    music.keepMenu = $('musKeepMenu').checked;
    await save(music.keepMenu ? 'Menus keep the game\'s music. Reload the TETR.IO tab.' : 'Menus play your music too. Reload the TETR.IO tab.');
  });

  const adopt = (saved) => {
    if (saved && typeof saved === 'object') {
      music = {
        enabled: !!saved.enabled,
        mode: saved.mode === 'replace' ? 'replace' : 'playlist',
        files: saved.files || {},
        playlist: Array.isArray(saved.playlist) ? saved.playlist : [],
        map: saved.map || {},
        shuffle: saved.shuffle !== false,
        keepMenu: !!saved.keepMenu
      };
      for (const id of Object.keys(music.files)) if (!music.playlist.includes(id)) music.playlist.push(id);
    }
    render();
  };
  PanelSync.follow('music', adopt); // changed in another open panel
  chrome.storage.local.get('music').then(({ music: saved }) => { adopt(saved); return splitOldFiles(); }).catch(() => { /* next time */ });
})();
