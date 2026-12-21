// Builds the data sent to inject.js from the saved settings (skin, background, board, sounds, game).
// Used in two places:
//   - browser extension, bridge.js: build(get) — get(keys) reads chrome.storage (returns a Promise)
//   - TETR.IO Desktop, desktop/app/main.js: buildFrom(settings) — the whole exported settings file
(() => {
  const KEYS = ['master', 'skin', 'bg', 'board', 'sfx', 'game', 'ghostColor', 'ghostOurs', 'garbage', 'music'];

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
      if (url) files[id] = { url, name: sfx.files[id].name };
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
    const playlist = (m.playlist || []).filter((id) => files[id]);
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
  const isImg = (u) => typeof u === 'string' && u.startsWith('data:image/');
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
    const color = g.style !== 'custom' && HEX.test(g.color || '') && g.color.toLowerCase() !== '#ffffff' ? g.color : null;
    return cell || sheet || color ? { cell, cell2, sheet, color } : null;
  };

  const pickBoard = (b) => {
    if (!b) return null;
    const out = {
      grid: pickGrid(b.grid),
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

  // Ghost type (ghostColor):
  //   'ours'    = our ghost, colorless      'piece' = our ghost, in the piece's color
  //   'tp-skin' = the piece of the skin you use, 50% transparent, in the piece's color
  // The old tp-tetrio / tp-sade / tp-duz choices count as tp-skin.
  const normGhost = (g) => (typeof g === 'string' && g.startsWith('tp-') ? 'tp-skin' : g);
  const OUR_GHOST = ['ours', 'piece', 'tp-skin'];

  // With these three types the ghost image is always our ghost (even with no skin selected)
  const pickSkin = (skin, ghostColor, ghostOurs) => {
    const s = skin && skin.enabled !== false ? skin : null;
    if (!OUR_GHOST.includes(ghostColor) || !ghostOurs || !ghostOurs.hd) return s;
    return s ? { ...s, ghost: ghostOurs } : { name: 'Our ghost', minos: null, ghost: ghostOurs };
  };

  // s: all settings (KEYS + the sfxf_* keys in use)
  const buildFrom = (s) => {
    const { master, skin, bg, board, sfx, game, ghostColor, ghostOurs, garbage, music } = s || {};
    // master === false: add-on fully off, send no settings
    if (master === false) return { off: true };
    const gc = normGhost(ghostColor);
    return {
      skin: pickSkin(skin, gc, ghostOurs),
      bg: bg && bg.enabled !== false ? { url: bg.url } : null,
      board: pickBoard(board),
      // Garbage blocks: tetrio-/skin- + black/gray/red are made in game from the piece texture (no tile); the others are ready images
      garbage: garbage && garbage.enabled !== false && garbage.preset && garbage.preset !== 'default' &&
        (/^(tetrio|skin)-(black|gray|red)$/.test(garbage.preset) || garbage.tile)
        ? { preset: garbage.preset, tile: garbage.tile || null, tileDark: garbage.tileDark || null } : null,
      sfx: pickSfx(sfx, s),
      music: pickMusic(music),
      ghostStyle: gc === 'piece' || gc === 'tp-skin' ? { style: gc } : null, // null = the game's own setting
      game: {
        skipEnd: !game || game.skipEnd !== false, // on by default
        centerSelf: !!(game && game.centerSelf),  // off by default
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

  const api = { build, buildFrom, KEYS };
  if (typeof module === 'object' && module && module.exports) module.exports = api; // desktop (Node require)
  else globalThis.TSkinPayload = api; // browser extension (content script)
})();
