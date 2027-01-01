// "Skin" tab > Live backgrounds: moving backgrounds that react to the match. The scenes are drawn by livebg.js (TSkinLive);
// the same file draws them in the game. A scene's code (scenes/<id>.js) is loaded when it is played for the first time;
// the cards only show ready pictures (presets/live/<id>.webp, made by tools/stills.js).
// Settings are kept in chrome.storage.local.live:
// { on, id, react, reactIn, reactOut, reactClear, reactDanger, reactDrop, strength, bright, speed, soft, dim, sat, quality, color }
//   react     reacts at all; reactIn: damage that lands on you, reactOut: attacks you send,
//             reactClear: lines, combos, all clears, reactDanger: high stack, reactDrop: every piece
//   strength  0..1, how strongly it reacts; bright 0.2..1
//   speed, soft, dim, sat   easy on the eyes: motion 0.2..1, softer flashes 0..1, darker behind the board 0..1, colors 0..1
//   color     '#rrggbb' or null (the scene's own)
(() => {
  const box = $('liveCards');
  const Live = window.TSkinLive;
  if (!Live || !Live.LIST.length) { $('liveGroup').hidden = true; return; }

  const DEFAULTS = {
    on: false, id: Live.LIST[0].id, react: true, reactIn: true, reactOut: true, reactClear: true, reactDanger: true, reactDrop: false,
    strength: 0.7, bright: 0.8, speed: 1, soft: 0, dim: 0, sat: 1, quality: 'normal', color: null
  };
  // "Easy on the eyes": one press sets them all
  const EASE = {
    full: { strength: 0.7, bright: 0.8, speed: 1, soft: 0, dim: 0, sat: 1 },
    soft: { strength: 0.45, bright: 0.65, speed: 0.7, soft: 0.5, dim: 0.4, sat: 0.85 },
    calm: { strength: 0.2, bright: 0.7, speed: 0.4, soft: 0.9, dim: 0.6, sat: 0.65 }
  };
  const SLIDERS = [['liveStrength', 'strength'], ['liveBright', 'bright'], ['liveSpeed', 'speed'], ['liveSoft', 'soft'], ['liveDim', 'dim'], ['liveSat', 'sat']];
  let live = { ...DEFAULTS };
  const sceneOf = (id) => Live.LIST.find((s) => s.id === id) || Live.LIST[0];
  const usesPicture = (id) => id.startsWith('resim-');
  const picture = () => window.TSkinPicture || null; // { url, thumb, video, fx, name } of the player's background (popup.js renderBg)
  // "Special wallpaper": its effects, name and color come from the wallpaper file (.rakbg); without one it isn't offered
  const OWN = 'resim-ozel';
  const fxOf = (id) => (id === OWN && picture() && picture().fx) || undefined;
  const offered = (s) => s.id !== OWN || !!fxOf(OWN) || (live.on && live.id === OWN);

  const save = async (msg) => {
    PanelSync.mine('live', live);
    await chrome.storage.local.set({ live });
    render();
    if (live.on) wallPicked(); // turning it off is no choice of a wallpaper (popup.js)
    if (msg) setMsg(msg + ' Reload the TETR.IO tab.', 'ok');
  };
  const select = (id, msg) => {
    if (live.on && live.id === id) return; // nothing changes
    live = { ...live, on: true, id };
    save(msg || 'Live background selected.');
  };

  // A moving wallpaper was uploaded or picked (popup.js): show it
  document.addEventListener('tskin:live-video', (e) => {
    const d = e.detail || {};
    if (d.keep && !d.fx && live.on && usesPicture(live.id) && live.id !== OWN) return;
    select(d.fx ? OWN : 'resim-sade', d.msg);
  });

  // ---- Playing a scene ----
  const files = new Map(); // id -> promise: is the scene's code there
  const loadScene = (id) => {
    if (Live.has(id)) return Promise.resolve(true);
    if (!files.has(id)) {
      files.set(id, new Promise((resolve) => {
        const el = document.createElement('script');
        el.src = `scenes/${id}.js`;
        const end = () => { el.remove(); if (!Live.has(id)) files.delete(id); resolve(Live.has(id)); };
        el.onload = el.onerror = end;
        document.head.appendChild(el);
      }));
    }
    return files.get(id);
  };
  // Runs a scene on a canvas at about 30 frames a second; first: called after the first picture. null without WebGL.
  const run = (canvas, id, options, first) => {
    const scene = Live.create(canvas, id, { ...options, async: true });
    if (!scene) return null;
    let raf = 0, last = 0, shown = false;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 30) return;
      last = now;
      if (scene.frame(now / 1000) && !shown) { shown = true; if (first) first(); }
    };
    raf = requestAnimationFrame(tick);
    return { id, set: scene.set, hit: scene.hit, chain: scene.chain, chained: scene.chained, stop() { cancelAnimationFrame(raf); scene.destroy(); } };
  };

  // ---- Cards ----
  const cards = new Map(); // id -> { b, w, img, s }; w: the box with the card and its star
  for (const s of Live.LIST) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'liveCard';
    b.title = s.desc;
    const tile = document.createElement('span');
    tile.className = 'liveTile';
    tile.style.setProperty('--c', s.color); // seen when there is no picture
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.addEventListener('error', () => { img.hidden = true; });
    img.src = `presets/live/${s.id}.webp`;
    tile.appendChild(img);
    const nm = document.createElement('b');
    nm.textContent = s.name;
    b.append(tile, nm);
    b.addEventListener('click', () => select(s.id));
    let w = b;
    if (s.id !== OWN) { // the special ones are in the player's own list, with a star there
      const key = 'live-' + s.id;
      w = withStar('bgs', key, b);
      favItems.bgs.set(key, { on: () => live.on && live.id === s.id, make: () => movingCard(s) });
    }
    box.appendChild(w);
    cards.set(s.id, { b, w, img, s, nm });
    hoverPlay(b, tile, s.id);
  }
  // A scene as a card among the wallpapers: ready wallpapers and favorites
  function movingCard(s) {
    const b = document.createElement('button'), tile = document.createElement('span'), img = document.createElement('img'), tag = document.createElement('span');
    b.type = 'button';
    b.className = 'pick';
    b.title = s.desc;
    b.setAttribute('aria-label', s.name);
    tile.className = 'liveTile';
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = `presets/live/${s.id}.webp`;
    tag.className = 'movingTag';
    tag.textContent = 'Moving';
    tile.append(img);
    b.append(tile, tag);
    b.addEventListener('click', () => select(s.id));
    hoverPlay(b, tile, s.id, true);
    return b;
  }

  // The moving ones in the ready wallpapers (popup.js READY_BGS): first in each of its groups
  const MOVING = { Sweet: ['pandalar', 'ahtapotlar', 'ordekler'], Atmosphere: ['sisli-vadi', 'deniz-feneri', 'samanyolu-gol'], War: ['kusatma', 'ejder-atesi', 'cephe'] };
  const moving = [];
  for (const [group, ids] of Object.entries(MOVING)) {
    const before = [...$('readyBgs').children].find((w) => w.dataset.group === group);
    for (const s of ids.map((id) => Live.LIST.find((x) => x.id === id)).filter(Boolean)) {
      const b = movingCard(s), wrap = withStar('bgs', 'live-' + s.id, b);
      wrap.dataset.group = group;
      wrap.hidden = before.hidden;
      before.before(wrap);
      moving.push({ b, id: s.id });
    }
  }

  // Filter and "Show all": a short grid at first, the selected scene is always in it
  const GROUPS = ['Dizgi', 'Cute', 'Atmosphere', 'War', 'Nature', 'City and tech', 'Arcade', 'Japan', 'Your picture'];
  const groups = GROUPS.filter((g) => Live.LIST.some((s) => s.group === g));
  const wide = matchMedia('(min-width: 520px)');
  let filter = '', open = false;
  try { filter = localStorage.getItem('tskinLiveGroup') || ''; } catch (_) { /* ignore */ }
  if (!groups.includes(filter)) filter = '';
  const chips = ['', ...groups].map((g) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = g || 'All';
    b.addEventListener('click', () => {
      filter = g;
      open = false;
      try { localStorage.setItem('tskinLiveGroup', g); } catch (_) { /* ignore */ }
      layout();
    });
    $('liveFilter').appendChild(b);
    return { b, g };
  });
  $('liveFilter').hidden = groups.length < 2;
  const inFilter = (s) => offered(s) && (!filter || s.group === filter);
  function layout() {
    const first = wide.matches && document.body.classList.contains('wide') ? 10 : 9;
    const total = Live.LIST.filter(inFilter).length, fold = total > first + 1;
    let n = 0;
    for (const { w, s } of cards.values()) w.hidden = !inFilter(s) || (++n > first && fold && !open && !(live.on && live.id === s.id));
    for (const { b, g } of chips) { b.classList.toggle('active', g === filter); b.setAttribute('aria-pressed', String(g === filter)); }
    const more = $('liveMore');
    more.hidden = !fold;
    more.textContent = open ? 'Show less' : `Show all (${total})`;
    more.setAttribute('aria-expanded', String(open));
  }
  $('liveMore').addEventListener('click', () => {
    open = !open;
    layout();
    if (!open) $('liveGroup').scrollIntoView({ block: 'nearest' });
  });
  wide.addEventListener('change', layout);
  $('liveRandom').addEventListener('click', () => {
    const list = Live.LIST.filter((s) => inFilter(s) && s.id !== live.id && (picture() || filter === 'Your picture' || !usesPicture(s.id)));
    if (list.length) select(list[Math.floor(Math.random() * list.length)].id);
  });

  // Resting the mouse on a card (or reaching it with the keyboard) plays its scene there, one card at a time
  function hoverPlay(b, tile, id, elsewhere) { // elsewhere: not one of this group's cards, "seen" says nothing about it
    let timer = 0, turn = 0, player = null, canvas = null;
    const leave = () => {
      clearTimeout(timer);
      turn++;
      if (player) player.stop();
      if (canvas) canvas.remove();
      player = canvas = null;
      if (hoverPlay.leave === leave) hoverPlay.leave = null;
    };
    const enter = () => {
      if (hoverPlay.leave) hoverPlay.leave();
      if (live.on && live.id === id) return; // already moving in the large preview
      if (usesPicture(id) && !picture()) return; // nothing to draw yet: the example picture stays
      if (!live.on && matchMedia('(prefers-reduced-motion: reduce)').matches) return; // with it on, motion is wanted
      hoverPlay.leave = leave;
      const mine = ++turn;
      timer = setTimeout(async () => {
        if (!await loadScene(id) || mine !== turn || document.hidden || !(seen || elsewhere)) return;
        canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const c = canvas;
        player = run(c, id, { react: false, bright: 0.9, image: usesPicture(id) && picture() ? picture().url : undefined, fx: fxOf(id) }, () => { c.className = 'on'; });
        if (player) tile.appendChild(c);
      }, 300);
    };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') enter(); });
    b.addEventListener('pointerleave', leave);
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) enter(); });
    b.addEventListener('blur', leave);
    b.addEventListener('click', leave);
  }

  // ---- Preview: the selected scene, moving, with buttons to try the reactions ----
  let player = null, turn = 0, seen = false, chain = 0; // chain: the B2B count tried with the buttons
  const opts = () => ({
    react: live.react, reactIn: live.reactIn, reactOut: live.reactOut, reactClear: live.reactClear, reactDanger: live.reactDanger, reactDrop: live.reactDrop,
    strength: live.strength, bright: live.bright, speed: live.speed, soft: live.soft, dim: live.dim, sat: live.sat, color: live.color, image: usesPicture(live.id) && picture() ? picture().url : undefined, fx: fxOf(live.id)
  });
  let film = { id: null, bytes: null }; // the last file read
  const giveVideo = async (to) => {
    const pic = picture(), v = pic && pic.video;
    if (!to || !v || !usesPicture(to.id) || !window.TSkinFiles) return;
    if (film.id !== v.id) film = { id: v.id, bytes: TSkinFiles.read(v.id).catch(() => null) };
    const bytes = await film.bytes;
    if (bytes && player === to) to.set({ video: { bytes, type: v.type } });
  };
  const stop = () => {
    turn++;
    if (player) player.stop();
    player = null;
  };
  const play = async () => {
    if (!seen || document.hidden || !live.on) { stop(); return; }
    if (player && player.id === live.id) { player.set(opts()); return; }
    stop();
    const mine = turn, id = live.id;
    const there = await loadScene(id);
    if (mine !== turn) return; // another scene was picked meanwhile
    $('liveMissing').hidden = there;
    const old = $('livePreview'), c = old.cloneNode(false); // a closed WebGL canvas can't be used again
    old.replaceWith(c);
    if (!there) return;
    player = run(c, id, opts());
    chain = 0;
    for (const b of ['liveTryChain', 'liveTryBreak']) $(b).hidden = !(player && player.chained);
    giveVideo(player);
    $('liveNote').hidden = !!player;
  };
  new IntersectionObserver((list) => {
    seen = list[list.length - 1].isIntersecting;
    if (!seen && hoverPlay.leave) hoverPlay.leave(); // a card reached with the keyboard keeps its focus when scrolled away
    play();
  }).observe($('liveGroup'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && hoverPlay.leave) hoverPlay.leave();
    play();
  });

  // The buttons also show reactions that are switched off below
  let tryTimer = 0;
  const TRY = [
    ['liveTryIn', 'in', 1, 'reactIn'], ['liveTryOut', 'out', 1, 'reactOut'], ['liveTryCombo', 'clear', 0.6, 'reactClear'], ['liveTryLine', 'line', 1, 'reactClear'],
    ['liveTryAll', 'all', 1, 'reactClear'], ['liveTryDanger', 'danger', 1, 'reactDanger'], ['liveTryDrop', 'drop', 1, 'reactDrop']
  ];
  for (const [id, kind, power, key] of TRY) {
    $(id).addEventListener('click', () => {
      if (!player) return;
      player.set({ react: true, [key]: true });
      player.hit(kind, power);
      clearTimeout(tryTimer);
      tryTimer = setTimeout(() => { if (player) player.set(opts()); }, 3000);
    });
  }

  // Scenes that show the B2B chain: every press is 5 more, it stays until it is broken
  for (const [id, more] of [['liveTryChain', 5], ['liveTryBreak', 0]]) {
    $(id).addEventListener('click', () => {
      if (!player || !player.chained) return;
      if (!live.react) player.set({ react: true });
      player.chain(chain = more ? Math.min(30, chain + more) : 0, !more);
    });
  }

  // ---- The player's own picture ----
  let pictureUrl = null;
  const showPicture = () => {
    const pic = picture();
    for (const [id, { img }] of cards) {
      if (!usesPicture(id)) continue;
      const src = pic ? pic.thumb : `presets/live/${id}.webp`;
      if (img.getAttribute('src') !== src) { img.hidden = false; img.src = src; }
    }
    $('livePicNote').hidden = !live.on || !usesPicture(live.id) || !!pic;
    const fx = fxOf(OWN), own = cards.get(OWN), s = sceneOf(live.id), mine = fxOf(live.id);
    if (own) { own.nm.textContent = fx ? pic.name : own.s.name; own.b.title = (fx && fx.desc) || own.s.desc; }
    $('liveDesc').textContent = mine ? [mine.desc, mine.by].filter(Boolean).join(' · ') || s.desc : s.desc;
    $('liveColor').value = live.color || (mine && mine.color) || s.color;
    layout();
    const url = pic && pic.url + (pic.video ? pic.video.id : '') + (fx ? fx.glsl + fx.layers.join('') : '');
    if (!pic || !pic.video) film = { id: null, bytes: null };
    if (url === pictureUrl) return;
    pictureUrl = url;
    if (player && usesPicture(player.id)) { stop(); play(); }
  };
  document.addEventListener('tskin:picture', showPicture);
  $('livePick').addEventListener('click', () => {
    const drop = $('bgDrop');
    drop.scrollIntoView({ block: 'center' });
    drop.classList.add('drag'); // lights up for a moment
    setTimeout(() => drop.classList.remove('drag'), 1500);
    $('bgFile').focus({ preventScroll: true });
  });

  // ---- Settings ----
  const switches = [['liveOn', 'on'], ['liveReact', 'react'], ['liveIn', 'reactIn'], ['liveOut', 'reactOut'],
    ['liveClear', 'reactClear'], ['liveDanger', 'reactDanger'], ['liveDrop', 'reactDrop']];
  for (const [id, key] of switches) {
    $(id).addEventListener('change', () => {
      live = { ...live, [key]: $(id).checked };
      save(key !== 'on' ? 'Live background saved.' : live.on ? 'Live background turned on.' : 'Live background turned off.');
    });
  }
  for (const b of document.querySelectorAll('#liveEase [data-ease]')) {
    b.addEventListener('click', () => {
      live = { ...live, ...EASE[b.dataset.ease] };
      save('Live background saved.');
    });
  }
  for (const [id, key] of SLIDERS) {
    $(id).addEventListener('input', () => {
      $(id + 'Out').textContent = $(id).value + '%';
      live = { ...live, [key]: Number($(id).value) / 100 };
      if (player) player.set(opts());
    });
    $(id).addEventListener('change', () => save('Live background saved.'));
  }
  $('liveQuality').addEventListener('change', () => {
    live = { ...live, quality: $('liveQuality').value };
    save('Live background saved.');
  });
  $('liveColor').addEventListener('input', () => { if (player) player.set({ ...opts(), color: $('liveColor').value }); });
  $('liveColor').addEventListener('change', () => {
    live = { ...live, color: $('liveColor').value };
    save('Live background saved.');
  });
  $('liveColorOff').addEventListener('click', () => {
    live = { ...live, color: null };
    save('Live background saved.');
  });

  function render() {
    for (const [id, key] of switches) $(id).checked = !!live[key];
    $('liveSettings').hidden = !live.on;
    for (const id of ['liveIn', 'liveOut', 'liveClear', 'liveDanger', 'liveDrop', 'liveStrength']) $(id).disabled = !live.react;
    for (const b of document.querySelectorAll('#liveEase [data-ease]')) {
      const on = Object.entries(EASE[b.dataset.ease]).every(([k, v]) => Math.abs(live[k] - v) < 0.01);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    }
    for (const [id, key] of SLIDERS) {
      $(id).value = String(Math.round(live[key] * 100));
      $(id + 'Out').textContent = $(id).value + '%';
    }
    $('liveQuality').value = live.quality;
    $('liveColorOff').classList.toggle('active', !live.color);
    for (const [id, { b }] of cards) b.classList.toggle('active', live.on && id === live.id);
    for (const { b, id } of moving) b.classList.toggle('active', live.on && id === live.id);
    sceneCovers = live.on && !usesPicture(live.id);
    renderFavs('bgs');
    showPicture(); // also the order of the cards
    play();
  }
  const adopt = (v) => {
    live = { ...DEFAULTS, ...(v && typeof v === 'object' ? v : {}) };
    if (sceneOf(live.id).id !== live.id) live = { ...live, on: false, id: DEFAULTS.id }; // the scene no longer exists: it is off in the game too
    render();
  };
  PanelSync.follow('live', adopt); // changed in another open panel
  chrome.storage.local.get('live').then((r) => adopt(r.live));
})();
