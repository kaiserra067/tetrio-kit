// Checks settings that come from a file (backup, "Save settings for desktop") before they are used.
// Someone else's file must not be able to make the panel or the game page contact another server, or break the panel:
//   - images and sounds are only accepted when they are embedded in the file (data: URLs)
//   - entries that can't be drawn (e.g. a skin without an image) are dropped
//   - unknown keys are dropped
// Used by the panel (general.js) and by TETR.IO Desktop (main.js).
(() => {
  // The part before the comma; the rest must be plain base64 (checked by looking for a character that isn't,
  // which stays fast on images of many megabytes)
  const IMG = /^data:image\/[\w.+-]+;base64$/;
  const SND = /^data:(?:[\w.+-]+\/[\w.+-]+)?(?:;[\w.+-]+=[\w.+-]*)*;base64$/;
  const isData = (v, head) => {
    if (typeof v !== 'string') return false;
    const i = v.slice(0, 200).indexOf(',');
    return i > 0 && head.test(v.slice(0, i)) && v.length > i + 1 && !/[^A-Za-z0-9+/=]/.test(v.slice(i + 1));
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  const ID = /^[\w-]{1,80}$/;

  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isImg = (v) => isData(v, IMG);
  const isSnd = (v) => isData(v, SND);
  const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
  const num = (v, min, max, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  const id = (v) => (typeof v === 'string' && ID.test(v) ? v : null);

  // The file of a moving wallpaper. Backups don't contain it: if it isn't on this computer, its still picture is shown.
  const film = (v) => (isObj(v) && /^video-[\w-]{1,58}$/.test(v.id) && /^(video\/(mp4|webm)|image\/gif)$/.test(v.type)
    ? { video: { id: String(v.id), type: String(v.type), name: str(v.name), size: num(v.size, 0, 1e9, 0) } } : null);

  // The effects of a wallpaper file: code for the graphics card (WebGL; it can't reach the page or the network) and its layers
  const fx = (v) => {
    if (!isObj(v) || typeof v.glsl !== 'string' || v.glsl.length > 65536 || !/vec3\s+scene\s*\(/.test(v.glsl)) return null;
    const layers = Array.isArray(v.layers) ? v.layers : [], warp = Array.isArray(v.warp) ? v.warp : [];
    if (layers.length > 3 || !layers.every(isImg)) return null; // without one of them the effects would be wrong
    return { fx: { glsl: v.glsl, color: HEX.test(v.color) ? v.color : null, warp: [0, 1, 2].map((i) => num(warp[i], 0, 5, 0)), layers: layers.slice(), by: str(v.by, 60), desc: str(v.desc, 300) } };
  };
  // A wallpaper file (.rakbg, made by tools/wallpaper.js): { rakit: 'wallpaper', v: 1, name, by, desc, color, warp, image, layers, glsl,
  // video: data URL }. Returns { name, url, fx, video: { type, data: base64 } or null }, or null if it isn't a valid one.
  const wallpaper = (v) => {
    if (!isObj(v) || v.rakit !== 'wallpaper' || v.v !== 1 || !isImg(v.image)) return null;
    const f = fx(v);
    if (!f) return null;
    let video = null;
    if (v.video != null) {
      const m = typeof v.video === 'string' && /^data:(video\/mp4|video\/webm|image\/gif);base64$/.exec(v.video.slice(0, v.video.slice(0, 60).indexOf(',')));
      const data = m && v.video.slice(m[0].length + 1);
      if (!data || /[^A-Za-z0-9+/=]/.test(data)) return null;
      video = { type: m[1], data };
    }
    return { name: str(v.name, 80).trim() || 'Wallpaper', url: v.image, fx: f.fx, video };
  };

  // { type, hd, uhd } or null
  const sheet = (s) => {
    if (!isObj(s) || (s.type !== 'tetrio' && s.type !== 'connected')) return null;
    const hd = isImg(s.hd) ? s.hd : null, uhd = isImg(s.uhd) ? s.uhd : null;
    return hd || uhd ? { type: s.type, hd: hd || uhd, uhd: uhd || hd } : null;
  };

  const RULES = {
    master: (v) => (typeof v === 'boolean' ? v : undefined),
    lang: (v) => (/^(auto|[a-z]{2})$/.test(v) ? v : undefined),
    monoColor: (v) => (HEX.test(v) ? v : undefined),
    ghostColor: (v) => (typeof v === 'string' && (v === '' || HEX.test(v) || ID.test(v)) ? v : undefined),
    ghostAlpha: (v) => num(v, 0.1, 1, undefined),
    ghostOurs: (v) => sheet(v) || undefined,
    ghostPick: (v) => id(v) || undefined,
    gameTr: (v) => (isObj(v) ? { on: !!v.on, lang: /^[a-z]{2}$/.test(v.lang) ? v.lang : 'tr' } : undefined),
    skin: (v) => {
      if (!isObj(v)) return undefined;
      const minos = sheet(v.minos), ghost = sheet(v.ghost);
      if (!minos && !ghost) return undefined;
      return {
        name: str(v.name), format: str(v.format), preset: id(v.preset), libId: id(v.libId), ghostLib: id(v.ghostLib),
        minos, ghost, enabled: v.enabled !== false, savedAt: num(v.savedAt, 0, 1e15, 0)
      };
    },
    mySkins: (v) => list(v, (s) => {
      const minos = sheet(s.minos);
      return minos && id(s.id) ? { id: s.id, name: str(s.name) || 'Skin', format: str(s.format), minos, ghost: sheet(s.ghost), savedAt: num(s.savedAt, 0, 1e15, 0) } : null;
    }),
    myGhosts: (v) => list(v, (s) => {
      const ghost = sheet(s.ghost);
      return ghost && id(s.id) ? { id: s.id, name: str(s.name) || 'Ghost', ghost, savedAt: num(s.savedAt, 0, 1e15, 0) } : null;
    }),
    bg: (v) => (isObj(v) && isImg(v.url) ? {
      url: v.url, name: str(v.name), width: num(v.width, 0, 1e5, 0), height: num(v.height, 0, 1e5, 0),
      libId: id(v.libId), enabled: v.enabled !== false, savedAt: num(v.savedAt, 0, 1e15, 0), ...film(v.video), ...fx(v.fx)
    } : undefined),
    myBgs: (v) => list(v, (b) => (isImg(b.url) && id(b.id) ? {
      id: b.id, name: str(b.name) || 'Background', url: b.url, thumb: isImg(b.thumb) ? b.thumb : null,
      width: num(b.width, 0, 1e5, 0), height: num(b.height, 0, 1e5, 0), savedAt: num(b.savedAt, 0, 1e15, 0), ...film(b.video), ...fx(b.fx)
    } : null)),
    favs: (v) => (isObj(v) ? Object.fromEntries(['skins', 'bgs'].map((k) => [k, [...new Set((Array.isArray(v[k]) ? v[k] : []).filter((x) => id(x)))].slice(0, 500)])) : undefined),
    live: (v) => (isObj(v) ? {
      on: !!v.on, id: /^[a-z-]{1,40}$/.test(v.id) ? String(v.id) : 'akis', react: v.react !== false, reactIn: v.reactIn !== false, reactOut: v.reactOut !== false,
      reactClear: v.reactClear !== false, reactDanger: v.reactDanger !== false, reactDrop: v.reactDrop === true,
      strength: num(v.strength, 0, 1, 0.7), bright: num(v.bright, 0.2, 1, 0.8),
      speed: num(v.speed, 0.2, 1, 1), soft: num(v.soft, 0, 1, 0), dim: num(v.dim, 0, 1, 0), sat: num(v.sat, 0, 1, 1),
      quality: ['low', 'normal', 'high'].includes(v.quality) ? v.quality : 'normal', color: HEX.test(v.color) ? v.color : null
    } : undefined),
    garbage: (v) => {
      if (!isObj(v) || !id(v.preset)) return undefined;
      const c = isObj(v.custom) && isImg(v.custom.tile)
        ? { tile: v.custom.tile, tileDark: isImg(v.custom.tileDark) ? v.custom.tileDark : v.custom.tile, name: str(v.custom.name) } : null;
      const tone = /^(black|gray|red)$/.test(v.tone) || HEX.test(v.tone) ? v.tone : null;
      const f = isObj(v.fade) ? v.fade : null;
      const fade = f ? { on: !!f.on, style: f.style === 'rainbow' ? 'rainbow' : 'two', from: HEX.test(f.from) ? f.from : '#000000',
        to: HEX.test(f.to) ? f.to : '#e03131', flip: !!f.flip, rows: num(f.rows, 4, 20, 16) } : null;
      return { preset: v.preset, tone, fade, enabled: v.enabled !== false, tile: isImg(v.tile) ? v.tile : null, tileDark: isImg(v.tileDark) ? v.tileDark : null, custom: c };
    },
    board: (v) => {
      if (!isObj(v)) return undefined;
      const g = isObj(v.grid) ? v.grid : {}, s = isObj(v.stack) ? v.stack : {};
      return {
        gridAlpha: num(v.gridAlpha, 0, 1, 1), invert: !!v.invert, blackBorder: !!v.blackBorder,
        bgColor: HEX.test(v.bgColor) ? v.bgColor : null, zoom: num(v.zoom, 0.5, 1.5, 1),
        grid: {
          style: g.style === 'custom' && !isImg(g.custom) ? 'default' : id(g.style) || 'default', color: HEX.test(g.color) ? g.color : null,
          cell: isImg(g.cell) ? g.cell : null, cell2: isImg(g.cell2) ? g.cell2 : null,
          custom: isImg(g.custom) ? g.custom : null, customSheet: !!g.customSheet,
          size: num(g.size, 0.5, 1.5, 1), every: g.every === 'other' ? 'other' : 'all', lines: !!g.lines, tilt: !!g.tilt,
          coloring: g.coloring === 'two' || g.coloring === 'pastel' ? g.coloring : 'one', color2: HEX.test(g.color2) ? g.color2 : '#ff9dc0', baked: !!g.baked
        },
        stack: {
          enabled: !!s.enabled, color: HEX.test(s.color) ? s.color : '#000000', edge: s.edge !== false,
          keepGarbage: s.keepGarbage !== false, asGarbage: !!s.asGarbage
        }
      };
    },
    theme: (v) => {
      if (!isObj(v) || !id(v.id)) return undefined;
      const o = isObj(v.own) ? v.own : {}, color = (x, def) => (HEX.test(x) ? x : def);
      const pair = (x, def) => (Array.isArray(x) && x.length === 2 && x.every((k) => HEX.test(k)) ? x : def);
      const own = {
        image: isImg(o.image) ? o.image : null, sheet: isImg(o.image) && !!o.sheet, top: color(o.top, '#59a8ff'), bottom: color(o.bottom, '#9460c2'),
        head: color(o.head, '#1b2238'), text: color(o.text, '#ffffff')
      };
      if (v.id === 'default' || !isImg(v.queue) || !isImg(v.board)) return { id: 'default', own };
      return {
        id: v.id, own, queue: v.queue, board: v.board, frame: pair(v.frame, ['#ffffff', '#ffffff']), bg: pair(v.bg, ['#000000', '#000000']),
        cell: isImg(v.cell) ? v.cell : null, color: color(v.color, null)
      };
    },
    sfx: (v) => {
      if (!isObj(v)) return undefined;
      const files = {}, map = {};
      for (const [k, f] of Object.entries(isObj(v.files) ? v.files : {})) {
        if (!id(k) || !isObj(f)) continue;
        files[k] = { name: str(f.name) };
        if (typeof f.duration === 'number') files[k].duration = f.duration;
        if (isSnd(f.url)) files[k].url = f.url; // old layout: the file inside the settings
      }
      for (const [k, e] of Object.entries(isObj(v.map) ? v.map : {})) {
        if (!id(k) || !isObj(e)) continue;
        map[k] = { file: id(e.file) && files[e.file] ? e.file : null, vol: num(e.vol, 0, 2, 1), combo: !!e.combo };
      }
      return { enabled: v.enabled !== false, duck: v.duck !== false, files, map };
    },
    game: (v) => {
      if (!isObj(v)) return undefined;
      const out = {};
      for (const k of ['skipEnd', 'centerSelf', 'log', 'reloadGuard']) if (typeof v[k] === 'boolean') out[k] = v[k];
      if (['off', 'soft', 'strong'].includes(v.calmFx)) out.calmFx = v.calmFx;
      if (typeof v.fpsCap === 'number') out.fpsCap = num(v.fpsCap, 0, 1000, 0);
      return out;
    },
    desktop: (v) => {
      if (!isObj(v)) return undefined;
      const out = {};
      for (const k of ['autoRepair', 'cursorFix', 'altTabFix']) if (typeof v[k] === 'boolean') out[k] = v[k];
      return out;
    },
    sfxNames: (v) => (Array.isArray(v) ? v.filter((n) => typeof n === 'string' && ID.test(n)).slice(0, 2000) : undefined),
    sfxAtlasUrl: (v) => (typeof v === 'string' && /^https:\/\/tetr\.io\/sfx\/[\w.?=&-]+$/.test(v) ? v : undefined)
    // "music" is left out on purpose: the songs themselves aren't in backups, so the list would point to nothing
  };
  function list(v, fn) {
    return Array.isArray(v) ? v.map((x) => (isObj(x) ? fn(x) : null)).filter(Boolean) : undefined;
  }

  // ---- Profiles (profiles.js): "profiles" = { list: [{ id, kind, name, savedAt, ... }] }, and for each one a key
  // prof_<id> = { settings, files }: a copy of the settings below and of the sound files they use
  const PROFILE_KEYS = {
    all: ['skin', 'monoColor', 'ghostColor', 'ghostOurs', 'ghostAlpha', 'ghostPick', 'bg', 'live', 'theme', 'board', 'garbage', 'sfx', 'music', 'game', 'gameTr'],
    sfx: ['sfx', 'music']
  };
  const PROFILE_ID = /^p[a-z0-9]{1,40}$/;
  // How the music is used, without the songs themselves (they stay where they are, once)
  const musicPart = (v) => {
    if (!isObj(v)) return undefined;
    const map = {}, vol = {};
    for (const [k, x] of Object.entries(isObj(v.map) ? v.map : {})) if (id(k) && id(x)) map[k] = x;
    for (const [k, x] of Object.entries(isObj(v.vol) ? v.vol : {})) if (id(k)) vol[k] = num(x, 0, 2, 1);
    return {
      enabled: !!v.enabled, mode: v.mode === 'replace' ? 'replace' : 'playlist', shuffle: v.shuffle !== false, keepMenu: !!v.keepMenu,
      playlist: (Array.isArray(v.playlist) ? v.playlist : []).filter((x) => id(x)), map, vol
    };
  };
  const profileData = (v, kind) => {
    if (!isObj(v) || !isObj(v.settings)) return null;
    const settings = {}, files = {};
    for (const k of PROFILE_KEYS[kind]) {
      if (!Object.prototype.hasOwnProperty.call(v.settings, k) || v.settings[k] == null) continue;
      const x = (k === 'music' ? musicPart : RULES[k])(v.settings[k]);
      if (x !== undefined) settings[k] = x;
    }
    for (const [k, x] of Object.entries(isObj(v.files) ? v.files : {})) if (/^sfxf_[\w-]{1,80}$/.test(k) && isSnd(x)) files[k] = x;
    return { settings, files };
  };
  // One line of the list; the data it belongs to is checked apart
  const profileEntry = (p) => {
    if (!isObj(p) || typeof p.id !== 'string' || !PROFILE_ID.test(p.id) || !Object.prototype.hasOwnProperty.call(PROFILE_KEYS, p.kind)) return null;
    const i = isObj(p.info) ? p.info : {};
    return {
      id: p.id, kind: p.kind, name: str(p.name, 40).trim() || 'Profile', savedAt: num(p.savedAt, 0, 1e15, 0), sig: str(p.sig, 80),
      info: {
        skin: str(i.skin, 80), bg: str(i.bg, 80), sounds: num(i.sounds, 0, 5000, 0), music: !!i.music, thumb: isImg(i.thumb) ? i.thumb : null,
        live: typeof i.live === 'string' && /^[a-z-]{1,40}$/.test(i.live) ? i.live : null,
        video: typeof i.video === 'string' && /^video-[\w-]{1,58}$/.test(i.video) ? i.video : null
      }
    };
  };
  const cleanProfiles = (raw, data) => {
    let dropped = 0;
    const list = [];
    for (const p of isObj(raw.profiles) && Array.isArray(raw.profiles.list) ? raw.profiles.list : []) {
      const e = profileEntry(p), key = e && 'prof_' + e.id;
      const own = e && !data[key] && Object.prototype.hasOwnProperty.call(raw, key) ? profileData(raw[key], e.kind) : null;
      if (!own) { dropped++; continue; }
      list.push(e);
      data[key] = own;
    }
    if (list.length) data.profiles = { list };
    return dropped;
  };
  // Profiles in a file are added to the ones that are here ("now" = the "profiles" key); none is ever lost. Of the same
  // profile the newer one stays. Changes data so that it can be saved as it is; returns how many came in.
  const mergeProfiles = (data, now) => {
    const here = isObj(now) && Array.isArray(now.list) ? now.list : [];
    const list = here.slice();
    let added = 0;
    for (const p of data.profiles ? data.profiles.list : []) {
      const at = list.findIndex((x) => x.id === p.id);
      if (at >= 0 && list[at].savedAt >= p.savedAt) { delete data['prof_' + p.id]; continue; }
      if (at >= 0) list[at] = p; else list.push(p);
      added++;
    }
    if (list.length || isObj(now)) data.profiles = { ...(isObj(now) ? now : null), list }; else delete data.profiles;
    return added;
  };

  const same = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length : true);

  // Returns { data, dropped }: dropped = number of entries that were left out because they weren't valid
  const clean = (raw) => {
    const data = {};
    let dropped = 0;
    if (!isObj(raw)) return { data, dropped };
    for (const [k, rule] of Object.entries(RULES)) {
      if (!Object.prototype.hasOwnProperty.call(raw, k) || raw[k] == null) continue;
      let v;
      try { v = rule(raw[k]); } catch (_) { v = undefined; }
      if (v === undefined) { dropped++; continue; }
      if (!same(raw[k], v)) dropped += raw[k].length - v.length;
      data[k] = v;
    }
    for (const [k, v] of Object.entries(raw)) {
      if (!/^sfxf_[\w-]{1,80}$/.test(k)) continue;
      if (isSnd(v)) data[k] = v; else dropped++;
    }
    dropped += cleanProfiles(raw, data);
    return { data, dropped };
  };

  // What the player would lose here by replacing "now" with "next": saved things that are not in the file
  const lost = (now, next) => {
    const missing = (k, same) => {
      const there = Array.isArray(next[k]) ? next[k] : [];
      return (Array.isArray(now[k]) ? now[k] : []).filter((a) => isObj(a) && !there.some((b) => isObj(b) && ((a.id && a.id === b.id) || same(a, b)))).length;
    };
    const sounds = (s) => Object.keys((isObj(s.sfx) && isObj(s.sfx.map) && s.sfx.map) || {});
    const kept = new Set(sounds(next));
    const image = (s, part) => (isObj(s[part]) ? s[part].hd : undefined);
    return {
      skins: missing('mySkins', (a, b) => image(a, 'minos') === image(b, 'minos') && image(a, 'ghost') === image(b, 'ghost')),
      ghosts: missing('myGhosts', (a, b) => image(a, 'ghost') === image(b, 'ghost')),
      backgrounds: missing('myBgs', (a, b) => a.url === b.url),
      sounds: sounds(now).filter((n) => !kept.has(n)).length
    };
  };

  // Is version a newer than b? ("1.14.0")
  const newer = (a, b) => {
    const p = (s) => String(s || '').split('.').map((n) => parseInt(n, 10) || 0);
    const x = p(a), y = p(b);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  };

  const api = { clean, lost, newer, wallpaper, isImg, isSnd, mergeProfiles, musicPart, PROFILE_KEYS };
  if (typeof module === 'object' && module && module.exports) module.exports = api; // desktop (Node require)
  else globalThis.TSkinClean = api;
})();
