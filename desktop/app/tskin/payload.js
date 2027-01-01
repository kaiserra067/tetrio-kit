// Builds the data sent to inject.js from the saved settings (skin, background, board, sounds, game).
// Used in two places:
//   - browser extension, bridge.js: build(get) — get(keys) reads chrome.storage (returns a Promise)
//   - TETR.IO Desktop, desktop/app/main.js: buildFrom(settings) — the whole exported settings file
(() => {
  const KEYS = ['master', 'skin', 'bg', 'board', 'sfx', 'game', 'ghostColor', 'ghostOurs', 'ghostAlpha', 'garbage', 'music', 'lang', 'theme', 'live'];

  // Only images and sounds embedded in the settings (data: URLs) are sent to the game: a settings file made by
  // someone else can't make the page contact another server.
  const isData = (u) => typeof u === 'string' && u.startsWith('data:');
  const isImg = (u) => typeof u === 'string' && u.startsWith('data:image/');
  const cleanSheet = (s) => (s && isImg(s.hd || s.uhd) ? { type: s.type, hd: isImg(s.hd) ? s.hd : s.uhd, uhd: isImg(s.uhd) ? s.uhd : s.hd } : null);

  // Sound entries that were changed, and the ids of the files they use
  const sfxUsage = (sfx) => {
    if (!sfx || sfx.enabled === false || !sfx.map) return null;
    const map = {};
    const ids = new Set();
    for (const [name, e] of Object.entries(sfx.map)) {
      if (!e) continue;
      const vol = typeof e.vol === 'number' ? e.vol : 1;
      const file = e.file && sfx.files && sfx.files[e.file] ? e.file : null;
      const combo = !!e.combo;
      if (!file && vol === 1 && !combo) continue; // no change
      map[name] = { file, vol, combo };
      if (file) ids.add(file);
    }
    return Object.keys(map).length ? { map, ids: [...ids] } : null;
  };
  // Sound file contents are kept under separate keys (sfxf_<id>)
  const sfxKeys = (sfx) => {
    const u = sfxUsage(sfx);
    return u ? u.ids.map((id) => 'sfxf_' + id) : [];
  };

  const pickSfx = (sfx, stored) => {
    const u = sfxUsage(sfx);
    if (!u) return null;
    const files = {};
    for (const id of u.ids) {
      const url = stored['sfxf_' + id] || (sfx.files[id] && sfx.files[id].url); // fallback for the old layout
      if (isData(url)) files[id] = { url, name: sfx.files[id].name };
    }
    return { map: u.map, files, duck: sfx.duck !== false };
  };

  // Music (the "music" key): only the light settings go to the game. The files themselves (musf_<id>) are large;
  // inject.js asks for one when the game wants to play it (bridge.js / the desktop preload answer).
  const pickMusic = (m) => {
    if (!m || !m.enabled || !m.files) return null;
    const files = {};
    for (const [id, f] of Object.entries(m.files)) {
      if (!f) continue;
      files[id] = { lufs: typeof f.lufs === 'number' ? f.lufs : null, vol: typeof f.vol === 'number' ? f.vol : 1 };
    }
    const mode = m.mode === 'replace' ? 'replace' : 'playlist';
    const map = {};
    for (const [song, id] of Object.entries(m.map || {})) if (files[id]) map[song] = id;
    const playlist = (Array.isArray(m.playlist) ? m.playlist : []).filter((id) => files[id]);
    if (mode === 'replace' ? !Object.keys(map).length : !playlist.length) return null;
    return {
      mode, map, playlist, files,
      shuffle: m.shuffle !== false,
      skip: Array.isArray(m.skip) ? m.skip : [],
      vol: typeof m.vol === 'number' ? m.vol : 1
    };
  };

  // Grid look (board.grid): style 'default' = the game's own lines; built-in styles carry a ready cell image
  // (cell, and cell2 for every other cell); 'custom' = an uploaded image: one cell repeated in every cell, or a
  // whole 1024x1024 sheet in TETR.IO's grid layout (customSheet). color paints the game's and built-in looks
  // in one color; uploaded grids keep their own colors.
  const HEX = /^#[0-9a-f]{6}$/i;
  const pickGrid = (g) => {
    if (!g) return null;
    let cell = null, cell2 = null, sheet = null;
    if (g.style === 'custom') {
      if (!isImg(g.custom)) return null;
      if (g.customSheet) sheet = g.custom;
      else cell = g.custom;
    } else if (g.style && g.style !== 'default' && isImg(g.cell)) {
      cell = g.cell;
      cell2 = isImg(g.cell2) ? g.cell2 : null;
    }
    // baked: its colors are painted into the cell already
    const color = g.style !== 'custom' && !g.baked && HEX.test(g.color || '') && g.color.toLowerCase() !== '#ffffff' ? g.color : null;
    return cell || sheet || color ? { cell, cell2, sheet, color } : null;
  };

  // Design: the HOLD / NEXT panels, the board's frame and background (made in the panel, theme.js)
  const pickTheme = (t) => {
    if (!t || t.id === 'default' || !isImg(t.queue) || !isImg(t.board)) return null;
    const pair = (v, def) => (Array.isArray(v) && v.length === 2 && v.every((c) => HEX.test(c || '')) ? v : def);
    return { queue: t.queue, board: t.board, frame: pair(t.frame, ['#ffffff', '#ffffff']), bg: pair(t.bg, ['#000000', '#000000']) };
  };
  // While the grid style is "Game", a design brings its own grid
  const themeGrid = (b, t) => (pickTheme(t) && isImg(t.cell) && !(b && b.grid && b.grid.style && b.grid.style !== 'default')
    ? { cell: t.cell, cell2: null, sheet: null, color: (b && b.grid && HEX.test(b.grid.color || '') && b.grid.color) || (HEX.test(t.color || '') ? t.color : null) } : null);

  // Another built-in grid without a color of its own takes the design's color
  const inColorOf = (t, grid, g) => (grid && !grid.color && !g.baked && g.style !== 'custom' && pickTheme(t) && HEX.test(t.color || '') ? { ...grid, color: t.color } : grid);

  const pickBoard = (board, theme) => {
    const design = themeGrid(board, theme);
    if (!board && !design) return null;
    const b = board || {};
    const out = {
      grid: design || inColorOf(theme, pickGrid(b.grid), b.grid),
      gridAlpha: typeof b.gridAlpha === 'number' ? b.gridAlpha : 1,
      invert: !!b.invert,
      blackBorder: !!b.blackBorder,
      // board background in one color: '#rrggbb' or null (the game's own)
      bgColor: HEX.test(b.bgColor || '') ? b.bgColor : null,
      // placed pieces: one color (enabled) and/or looking exactly like garbage (asGarbage)
      stack: b.stack && (b.stack.enabled || b.stack.asGarbage) ? b.stack : null
    };
    return out.grid || out.gridAlpha < 0.999 || out.invert || out.blackBorder || out.bgColor || out.stack ? out : null;
  };

  // Size of the boards (board.zoom, 0.5 to 1.5): takes the place of the game's own "board zoom"; 1 = leave that alone
  const pickZoom = (b) => {
    const z = b && typeof b.zoom === 'number' && Number.isFinite(b.zoom) ? Math.min(1.5, Math.max(0.5, b.zoom)) : 1;
    return Math.abs(z - 1) < 0.005 ? null : z;
  };

  // Live background (livebg.js in the game): wins over the picture; that one is still sent, in case WebGL doesn't work
  const LIVE_DEFAULT = { on: false, id: 'akis', react: true, reactIn: true, reactOut: true, reactClear: true, reactDanger: true, reactDrop: false, strength: 0.7, bright: 0.8, speed: 1, soft: 0, dim: 0, sat: 1, quality: 'normal', color: null };
  // Scenes named "resim-…" draw the player's own picture (bg: also when the picture itself is turned off). Without a picture
  // there is nothing to draw: no live background.
  // The player's moving wallpaper (bg.video): only which file; inject.js asks for its bytes like for a song
  const pickVideo = (v) => (v && typeof v.id === 'string' && /^video-[\w-]{1,58}$/.test(v.id) && /^(video\/(mp4|webm)|image\/gif)$/.test(v.type)
    ? { video: { id: v.id, type: v.type } } : null);
  // The effects of a wallpaper file (bg.fx): code for the graphics card only, which can't reach the page or the network
  const pickFx = (f) => (f && typeof f.glsl === 'string' && f.glsl.length <= 65536 && /vec3\s+scene\s*\(/.test(f.glsl) ? {
    fx: {
      glsl: f.glsl, color: HEX.test(f.color || '') ? f.color : null,
      warp: Array.isArray(f.warp) && f.warp.length === 3 && f.warp.every((n) => Number.isFinite(n) && n >= 0 && n <= 5) ? f.warp : [0, 0, 0],
      layers: (Array.isArray(f.layers) ? f.layers : []).slice(0, 3).filter(isImg)
    }
  } : null);
  const pickLive = (l, bg) => {
    if (!l || l.on !== true) return null;
    const id = typeof l.id === 'string' && /^[a-z-]{1,40}$/.test(l.id) ? l.id : LIVE_DEFAULT.id;
    const own = id.startsWith('resim-');
    if (own && !(bg && isImg(bg.url))) return null;
    const num = (v, min, max, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
    return {
      on: true, id,
      react: l.react !== false, reactIn: l.reactIn !== false, reactOut: l.reactOut !== false,
      reactClear: l.reactClear !== false, reactDanger: l.reactDanger !== false, reactDrop: l.reactDrop === true,
      strength: num(l.strength, 0, 1, LIVE_DEFAULT.strength), bright: num(l.bright, 0.2, 1, LIVE_DEFAULT.bright),
      speed: num(l.speed, 0.2, 1, 1), soft: num(l.soft, 0, 1, 0), dim: num(l.dim, 0, 1, 0), sat: num(l.sat, 0, 1, 1), // easy on the eyes
      quality: ['low', 'normal', 'high'].includes(l.quality) ? l.quality : LIVE_DEFAULT.quality,
      color: HEX.test(l.color || '') ? l.color : null,
      ...(own ? { image: bg.url, ...pickVideo(bg.video), ...(id === 'resim-ozel' ? pickFx(bg.fx) : null) } : null)
    };
  };

  // Garbage blocks: tetrio-black/gray/red and skin (+ tone: 'black' | 'gray' | 'red' | '#rrggbb') are made in game from
  // the piece texture (no tile); the others are ready images. Before 1.14 the skin's tones were three options (skin-black…).
  const pickGarbage = (g) => {
    if (!g || g.enabled === false || !g.preset || g.preset === 'default') return null;
    const old = /^skin-(black|gray|red)$/.exec(g.preset);
    if (old || g.preset === 'skin') {
      const tone = old ? old[1] : /^(black|gray|red)$/.test(g.tone) || HEX.test(g.tone || '') ? g.tone : 'black';
      return { preset: 'skin', tone, tile: null, tileDark: null };
    }
    if (!/^tetrio-(black|gray|red)$/.test(g.preset) && !isImg(g.tile)) return null;
    return { preset: g.preset, tile: isImg(g.tile) ? g.tile : null, tileDark: isImg(g.tileDark) ? g.tileDark : null };
  };

  // Garbage color by height (garbage.fade): { on, style: 'two' | 'rainbow', from, to, flip, rows }
  // The game gets one color per row, from the bottom of the board up. The last color is reached at row number "rows";
  // garbage above it keeps that color.
  const RAINBOW = ['#e5484d', '#f08a32', '#f2d03c', '#4cc35a', '#35c4dc', '#4a6fe8', '#a04fe0'];
  const FADE_DEFAULT = { on: false, style: 'two', from: '#000000', to: '#e03131', flip: false, rows: 16 };
  const fadeColors = (f) => {
    const own = ['from', 'to'].map((k) => (HEX.test(f[k] || '') ? f[k] : FADE_DEFAULT[k]));
    const stops = f.style === 'rainbow' ? (f.flip ? [...RAINBOW].reverse() : RAINBOW) : own;
    const rgb = stops.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
    const rows = f.rows >= 4 && f.rows <= 20 ? Math.round(f.rows) : FADE_DEFAULT.rows;
    return Array.from({ length: rows }, (_, row) => {
      const at = row / (rows - 1) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(at));
      return '#' + rgb[i].map((v, k) => Math.round(v + (rgb[i + 1][k] - v) * (at - i)).toString(16).padStart(2, '0')).join('');
    });
  };
  const pickFade = (g) => (g && g.enabled !== false && g.fade && g.fade.on ? fadeColors(g.fade) : null);

  // Ghost type (ghostColor):
  //   'ours'    = our ghost, colorless      'piece' = our ghost, in the piece's color
  //   'tp-skin' = the piece of the skin you use, 50% transparent, in the piece's color
  //   'frame'   = only an outline               'skin-frame' = only the border of the skin's piece (both in the piece's color)
  // The old tp-tetrio / tp-sade / tp-duz choices count as tp-skin.
  const normGhost = (g) => (typeof g === 'string' && g.startsWith('tp-') ? 'tp-skin' : g);
  const OUR_GHOST = ['ours', 'piece', 'tp-skin', 'frame', 'skin-frame'];

  // With these types the ghost image is always our ghost (even with no skin selected)
  const pickSkin = (skin, ghostColor, ghostOurs) => {
    const on = skin && skin.enabled !== false;
    const minos = on ? cleanSheet(skin.minos) : null;
    let ghost = on ? cleanSheet(skin.ghost) : null;
    const ours = cleanSheet(ghostOurs);
    if (OUR_GHOST.includes(ghostColor) && ours) ghost = ours;
    return minos || ghost ? { name: (on && skin.name) || 'Our ghost', minos, ghost } : null;
  };

  // s: all settings (KEYS + the sfxf_* keys in use)
  const buildFrom = (s) => {
    const { master, skin, bg, board, sfx, game, ghostColor, ghostOurs, ghostAlpha, garbage, music, lang, theme, live } = s || {};
    // master === false: add-on fully off, send no settings
    if (master === false) return { off: true };
    const gc = normGhost(ghostColor);
    const scene = pickLive(live, bg);
    return {
      lang: typeof lang === 'string' ? lang : 'auto', // for the few texts the add-on itself shows in game
      skin: pickSkin(skin, gc, ghostOurs),
      // (a scene that draws the picture brings it along: megabytes, so not twice)
      bg: !(scene && scene.image) && bg && bg.enabled !== false && isImg(bg.url) ? { url: bg.url } : null,
      live: scene,
      board: pickBoard(board, theme),
      boardZoom: pickZoom(board),
      theme: pickTheme(theme),
      garbage: pickGarbage(garbage),
      garbageFade: pickFade(garbage),
      sfx: pickSfx(sfx, s),
      music: pickMusic(music),
      ghostStyle: gc !== 'ours' && OUR_GHOST.includes(gc)
        ? { style: gc, alpha: typeof ghostAlpha === 'number' ? Math.min(1, Math.max(0.1, ghostAlpha)) : 0.5 } : null, // null = the game's own setting
      game: {
        skipEnd: !!(game && game.skipEnd),        // off by default (since 1.14)
        reloadGuard: !game || game.reloadGuard !== false, // F5 / Ctrl+R in a match needs a second press; on by default
        centerSelf: !!(game && game.centerSelf),  // off by default
        calmFx: game && (game.calmFx === 'soft' || game.calmFx === 'strong') ? game.calmFx : null, // the game's own effects
        fpsCap: game && game.fpsCap > 0 ? Number(game.fpsCap) : 0, // 0 = unlimited (default)
        log: !!(game && game.log) // off by default
      }
    };
  };

  const build = async (get) => {
    const base = await get(KEYS);
    const keys = sfxKeys(base.sfx);
    const extra = keys.length ? await get(keys) : {};
    return buildFrom({ ...base, ...extra });
  };

  // Short fingerprint of what the game gets. The game page stores the one it was loaded with (loadedSig); the panel
  // compares it with the current settings to know whether a reload is needed.
  const sig = (data) => {
    const used = new Map();
    const s = JSON.stringify(data, (k, v) => {
      if (k === 'lang') return undefined; // the language needs no reload
      if (typeof v !== 'string' || v.length < 1000) return v;
      if (!used.has(v)) used.set(v, known.get(v) || hash(v));
      return used.get(v);
    });
    known = used;
    return hash(s);
  };
  const hash = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36) + '-' + s.length.toString(36);
  };
  // Pictures and sounds are megabytes and rarely change: the fingerprints of those in the last call are remembered
  let known = new Map();
  const forget = () => { known = new Map(); };

  const api = { build, buildFrom, sig, forget, fadeColors, FADE_DEFAULT, LIVE_DEFAULT, KEYS };
  if (typeof module === 'object' && module && module.exports) module.exports = api; // desktop (Node require)
  else globalThis.TSkinPayload = api; // browser extension (content script)
})();
