// Runs in the page's own world (MAIN) and loads before TETR.IO.
// - Skin / background / board images: we catch the <img>.src assignment and hand over our own image.
// - Placed piece color: we recolor blocks added to the board's "stack" layer.
// - Sounds: we catch effects played from the game's sound atlas and play our own sound instead.
// - End of game: we skip the VICTORY/DEFEAT/FINISH waits after a match ends.
// All of it is visual/audio only; the game's mechanics are not touched.
(() => {
  if (window.__tskinInstalled) return;
  window.__tskinInstalled = true;

  // Log messages only when "Keep a log" is on (off by default); set when the settings arrive
  let logOn = false;
  const LOG = (...a) => { if (logOn) console.log('[TETR.IO Kit]', ...a); };
  // For checking from the console: __tskin.stats
  const stats = { images: 0, stackRecolored: 0, soundsReplaced: 0, soundsMuted: 0, sfxNames: 0 };
  try { Object.defineProperty(window, '__tskin', { value: { stats }, configurable: true }); } catch (_) { /* ignore */ }
  const WARN = (...a) => { if (logOn) console.warn('[TETR.IO Kit]', ...a); };

  // Seasonal events (e.g. the winter "frosty" event) swap the game's default piece sheet for a festive one
  // with the same layout (unless the player turns on TETR.IO's "grinch" option). We treat it like "tetrio".
  const RE = /\/res\/skins\/(minos|ghost)\/(tetrio|connected|frosty\d{4})(\.2x)?\.png(?:[?#]|$)/;
  const sheetType = (t) => (/^frosty\d{4}$/.test(t) ? 'tetrio' : t);
  // In-game backgrounds: /res/bg/N.jpg (normal), /res/bg/zenith/... (Quick Play floors) and
  // /res/bg/snowbgs/... (winter event backgrounds).
  const RE_BG = /\/res\/bg\/(?:zenith\/|snowbgs\/)?[^/?#]+\.(?:jpe?g|png|webp)(?:[?#]|$)/;
  // Board: grid (checkered squares) and frame images (generic, winter event "frosty" and Quick Play)
  const RE_GRID = /\/res\/skins\/board\/(?:generic|frosty\d{4})\/grid\.png(?:[?#]|$)/;
  const RE_BOARD_GENERIC = /\/res\/skins\/board\/generic\/board\.png(?:[?#]|$)/;
  const RE_BOARD_FROSTY = /\/res\/skins\/board\/frosty\d{4}\/board\.png(?:[?#]|$)/;
  const RE_BOARD_ZENITH = /\/res\/skins\/board\/zenith\/(?:frosty\/)?(?!zenithrank)[^/?#]+\.png(?:[?#]|$)/;

  // Where the frame and the bars next to it (bar1 = left garbage bar, bar2 = right bar) sit inside the image
  // — TETR.IO's own NineSlicePlane textures: [x, y, width, height]
  const BORDER_RECTS_GENERIC = [[111, 2, 27, 18], [142, 2, 27, 18], [173, 2, 27, 18]];
  // Frosty board: the frame is a 252x252 silver texture; the bars keep the generic places
  const BORDER_RECTS_FROSTY = [[258, 258, 252, 252], [142, 2, 27, 18], [173, 2, 27, 18]];
  const BORDER_RECTS_ZENITH = [[689, 69, 231, 2090], [989, 69, 1220, 2110], [2278, 69, 231, 2090]];
  // The board's background (black in game; white with "invert colors")
  const BG_RECTS_GENERIC = [[2, 2, 16, 16]];
  const BG_RECTS_FROSTY = [[258, 2, 252, 252]];
  const BG_RECTS_ZENITH = [[3163, 169, 920, 1840]];

  const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (!desc || !desc.set) return;

  let skin = null;       // { minos:{type,hd,uhd}, ghost:{type,hd,uhd} }
  let bg = null;         // { url: dataURL }
  let board = null;      // { gridAlpha, invert, blackBorder, stack:{enabled,color,edge,keepGarbage} }
  let sfx = null;        // { files:{id:{url,name}}, map:{soundName:{file,vol}} }
  let garbage = null;    // { preset, tile, tileDark } — garbage cells on the block sheet
  let ready = false;
  const pending = [];

  // ================================================================ resimler

  const loadOriginal = (url) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('could not load: ' + url));
    desc.set.call(img, url); // skip our own hook
  });

  const toCanvas = (img) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    return [c, c.getContext('2d')];
  };

  // Turns a canvas into a PNG blob and returns its URL (faster than toDataURL, no base64 copy)
  const canvasUrl = (c) => new Promise((resolve) => {
    if (c.toBlob) c.toBlob((b) => resolve(b ? URL.createObjectURL(b) : c.toDataURL('image/png')), 'image/png');
    else resolve(c.toDataURL('image/png'));
  });

  const cache = new Map();
  const cached = (key, fn) => {
    if (!cache.has(key)) cache.set(key, fn());
    return cache.get(key);
  };

  // Changes the color of every pixel in an area (transparency kept)
  const mapRect = (ctx, c, [x, y, w, h], fn) => {
    const rw = Math.max(0, Math.min(w, c.width - x));
    const rh = Math.max(0, Math.min(h, c.height - y));
    if (!rw || !rh) return;
    const data = ctx.getImageData(x, y, rw, rh);
    const p = data.data;
    for (let i = 0; i < p.length; i += 4) fn(p, i);
    ctx.putImageData(data, x, y);
  };
  const toBlack = (p, i) => { p[i] = 0; p[i + 1] = 0; p[i + 2] = 0; };
  const invertRgb = (p, i) => { p[i] = 255 - p[i]; p[i + 1] = 255 - p[i + 1]; p[i + 2] = 255 - p[i + 2]; };

  // Grid sheet layout (TETR.IO's own, 1024x1024): the game cuts 2x2 (and 3-wide) cell tiles out of it at
  // x/y = 2, 190, 378 (184 px) and 566 (276 px), so each board cell is 92 px of the sheet, starting here:
  const GRID_SHEET = 1024;
  const GRID_CELL = 92;
  const GRID_POS = [2, 94, 190, 282, 378, 470, 566, 658, 750];
  // A whole grid sheet from one cell image (cell2 = every other cell, for checker patterns).
  // Tiles always start on an even cell, so the checker parity stays right on the board.
  const gridSheetFrom = async (cell, cell2) => {
    const a = await loadOriginal(cell);
    const b = cell2 && cell2 !== cell ? await loadOriginal(cell2) : a;
    const c = document.createElement('canvas');
    c.width = c.height = GRID_SHEET;
    const ctx = c.getContext('2d');
    GRID_POS.forEach((y, j) => GRID_POS.forEach((x, i) => {
      ctx.drawImage((i + j) % 2 ? b : a, x, y, GRID_CELL, GRID_CELL);
    }));
    return c;
  };

  // Grid: multiplies its opacity by k (0 = invisible, 1 = the game's own look). The look comes from your own
  // grid (a whole sheet, or a cell repeated) or the game's; then g.color paints it in one color, otherwise
  // "invert" makes white lines black.
  const gridProcessed = (url, k, invert, g) =>
    cached('grid|' + k + '|' + invert + '|' + (g ? [g.color, g.sheet, g.cell, g.cell2].join('|') : '') + '|' + url, async () => {
      const src = g && g.sheet ? await loadOriginal(g.sheet)
        : g && g.cell ? await gridSheetFrom(g.cell, g.cell2) : await loadOriginal(url);
      const c = document.createElement('canvas');
      c.width = src.naturalWidth || src.width;
      c.height = src.naturalHeight || src.height;
      const ctx = c.getContext('2d');
      ctx.globalAlpha = k;
      ctx.drawImage(src, 0, 0);
      if (g && g.color) {
        const n = parseInt(g.color.slice(1), 16);
        const fill = (p, i) => { p[i] = n >> 16 & 255; p[i + 1] = n >> 8 & 255; p[i + 2] = n & 255; };
        mapRect(ctx, c, [0, 0, c.width, c.height], fill);
      } else if (invert) {
        mapRect(ctx, c, [0, 0, c.width, c.height], invertRgb);
      }
      return canvasUrl(c);
    });

  // Board image: paints the frame areas black and/or changes the background (transparency kept):
  // bgColor '#rrggbb' = one color, otherwise invertRects = inverted
  const boardProcessed = (url, blackRects, invertRects, bgRects, bgColor) =>
    cached('board|' + (blackRects ? 1 : 0) + (invertRects ? 1 : 0) + '|' + (bgColor || '') + '|' + url, async () => {
      const img = await loadOriginal(url);
      const [c, ctx] = toCanvas(img);
      ctx.drawImage(img, 0, 0);
      for (const r of blackRects || []) mapRect(ctx, c, r, toBlack);
      if (bgColor) {
        const n = parseInt(bgColor.slice(1), 16);
        const fill = (p, i) => { p[i] = n >> 16 & 255; p[i + 1] = n >> 8 & 255; p[i + 2] = n & 255; };
        for (const r of bgRects || []) mapRect(ctx, c, r, fill);
      } else {
        for (const r of invertRects || []) mapRect(ctx, c, r, invertRgb);
      }
      return canvasUrl(c);
    });

  // Replaces the garbage (3rd column, 2nd row) and dark garbage (5th column, 2nd row) cells on the block sheet.
  // baseUrl: the sheet in use (custom skin or the game's own), origUrl: the game's own sheet.
  // Turns a piece cell (default: T, 2nd column 2nd row) black or into the game's garbage gray while keeping its
  // texture. Brightness is spread from the cell's own range (3%-97%) to the target range; works with any skin.
  const GB_TONES = {
    black: { light: [12, 66], dark: [6, 40] },   // TETR.IO black
    gray: { light: [38, 125], dark: [16, 84] },  // the game's normal garbage gray (measured: 34-125 / 7-89)
    red: { light: [34, 205], dark: [18, 125], rgb: [1, 0.2, 0.22] } // deep red, darker than the Z piece
  };
  const toneCell = (img, tone, dark, cx = 1, cy = 1) => {
    const W = img.width || img.naturalWidth;
    const s = W / 256 * 48;
    const t = document.createElement('canvas');
    t.width = t.height = Math.round(s);
    const tx = t.getContext('2d', { willReadFrequently: true });
    tx.drawImage(img, cx * s, cy * s, s, s, 0, 0, t.width, t.height);
    const d = tx.getImageData(0, 0, t.width, t.height);
    const p = d.data;
    const hist = new Uint32Array(256);
    let n = 0;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 128) continue;
      hist[Math.round(p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114)]++;
      n++;
    }
    let lo = 0, hi = 255;
    if (n) {
      let acc = 0;
      for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.03) { lo = v; break; } }
      acc = 0;
      for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.03) { hi = v; break; } }
    }
    if (hi - lo < 8) hi = lo + 8;
    const [a, b] = GB_TONES[tone][dark ? 'dark' : 'light'];
    const [kr, kg, kb] = GB_TONES[tone].rgb || [1, 1, 1];
    for (let i = 0; i < p.length; i += 4) {
      const L = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
      const f = Math.max(-0.15, Math.min(1.15, (L - lo) / (hi - lo)));
      const v = Math.max(0, Math.min(255, Math.round(a + f * (b - a))));
      p[i] = Math.round(v * kr); p[i + 1] = Math.round(v * kg); p[i + 2] = Math.round(v * kb);
    }
    tx.putImageData(d, 0, 0);
    return t;
  };
  // Garbage options made from a source: [source, tone]. 'orig' = the game's own piece, 'base' = the skin in use
  const GB_DERIVED = {
    'tetrio-black': ['orig', 'black'], 'tetrio-gray': ['orig', 'gray'], 'tetrio-red': ['orig', 'red'],
    'skin-black': ['base', 'black'], 'skin-gray': ['base', 'gray'], 'skin-red': ['base', 'red']
  };
  const garbageSheet = (baseUrl, origUrl) => cached('gb|' + garbage.preset + '|' + origUrl + '|' + baseUrl, async () => {
    const base = await loadOriginal(baseUrl);
    const [c, ctx] = toCanvas(base);
    ctx.drawImage(base, 0, 0);
    let light, dark;
    const der = GB_DERIVED[garbage.preset];
    if (der) {
      const src = der[0] === 'base' || baseUrl === origUrl ? base : await loadOriginal(origUrl);
      light = toneCell(src, der[1], false);
      dark = toneCell(src, der[1], true);
    } else {
      light = await loadOriginal(garbage.tile);
      dark = garbage.tileDark ? await loadOriginal(garbage.tileDark) : light;
    }
    const S = c.width, stride = S / 256 * 48;
    const put = (img, col) => {
      const x0 = col * stride, y0 = stride;
      const w = col === 4 ? S - x0 : stride, h = S - y0;
      ctx.clearRect(x0, y0, w, h);
      ctx.drawImage(img, x0, y0, w, h); // extend to the sheet edge (so no line is left when scaling)
      ctx.clearRect(x0, y0, stride, stride);
      ctx.drawImage(img, x0, y0, stride, stride);
    };
    put(light, 3);
    put(dark, 4);
    return canvasUrl(c);
  });

  const isOurs = (url) => RE.test(url) || RE_BG.test(url) || RE_GRID.test(url) ||
    RE_BOARD_GENERIC.test(url) || RE_BOARD_FROSTY.test(url) || RE_BOARD_ZENITH.test(url);

  // returns a string (now), Promise<string> (shortly) or null (leave it alone)
  const replacementFor = (url) => {
    if (RE_BG.test(url)) return bg && bg.url ? bg.url : null;
    const inv = !!(board && board.invert);
    if (RE_GRID.test(url)) {
      const k = board && typeof board.gridAlpha === 'number' ? board.gridAlpha : 1;
      const g = board && board.grid && (board.grid.sheet || board.grid.cell || board.grid.color) ? board.grid : null;
      return k < 0.999 || inv || g ? gridProcessed(url, Math.max(0, Math.min(1, k)), inv, g) : null;
    }
    const black = !!(board && board.blackBorder);
    const bgColor = board && board.bgColor;
    if (RE_BOARD_GENERIC.test(url)) {
      return black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_GENERIC, inv && BG_RECTS_GENERIC, BG_RECTS_GENERIC, bgColor) : null;
    }
    if (RE_BOARD_FROSTY.test(url)) {
      return black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_FROSTY, inv && BG_RECTS_FROSTY, BG_RECTS_FROSTY, bgColor) : null;
    }
    if (RE_BOARD_ZENITH.test(url)) {
      return black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_ZENITH, inv && BG_RECTS_ZENITH, BG_RECTS_ZENITH, bgColor) : null;
    }
    const m = RE.exec(url);
    if (!m) return null;
    const type = sheetType(m[2]);
    const part = skin && skin[m[1]];
    const own = part && part.type === type ? (m[3] ? (part.uhd || part.hd) : (part.hd || part.uhd)) : null;
    if (garbage && m[1] === 'minos' && type === 'tetrio') return garbageSheet(own || url, url);
    return own;
  };

  const assign = (img, url) => {
    let rep = null;
    try { rep = replacementFor(url); } catch (e) { rep = null; }
    if (rep) stats.images++;
    if (rep && typeof rep.then === 'function') {
      rep.then((r) => desc.set.call(img, r || url), (e) => {
        WARN(e);
        desc.set.call(img, url);
      });
      return;
    }
    desc.set.call(img, rep || url);
  };

  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      return desc.get.call(this);
    },
    set(value) {
      const url = String(value);
      if (isOurs(url)) {
        if (!ready) {
          pending.push([this, url]); // settings haven't arrived yet: wait a little
          return;
        }
        return assign(this, url);
      }
      return desc.set.call(this, value);
    }
  });

  // For a connected skin, use TETR.IO's own developer hook.
  let devhook = window.DEVHOOK_CONNECTED_SKIN;
  let devhookCalled = false;
  const maybeEnableConnected = () => {
    if (devhookCalled || !ready || !skin || !skin.minos || skin.minos.type !== 'connected') return;
    if (typeof devhook !== 'function') return;
    setTimeout(() => {
      if (devhookCalled) return;
      try {
        devhook();
        devhookCalled = true;
      } catch (e) {
        WARN('could not enable connected skin:', e);
      }
    }, 0);
  };
  try {
    Object.defineProperty(window, 'DEVHOOK_CONNECTED_SKIN', {
      configurable: true,
      enumerable: true,
      get() { return devhook; },
      set(fn) {
        devhook = fn;
        maybeEnableConnected();
      }
    });
  } catch (_) { /* ignore */ }

  // ================================================================ placed piece color
  // TETR.IO tags every block that lands with __mino = z/l/o/.../gb/gbd and adds it to the board's "stack" layer.
  // We replace the texture of tagged blocks with a single-color square.
  // The falling piece, ghost, hold and next don't get this tag; they stay as they are.

  const stackTextures = new Map(); // "WxH" -> Texture

  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + ch(n >> 16 & 255) + ch(n >> 8 & 255) + ch(n & 255);
  };

  const stackTextureFor = (sprite) => {
    const tex = sprite.texture;
    if (!tex || !tex.baseTexture || !tex.frame) return null;
    const w = Math.round(tex.frame.width), h = Math.round(tex.frame.height);
    if (!w || !h) return null;
    const key = w + 'x' + h;
    if (stackTextures.has(key)) return stackTextures.get(key);
    const st = board.stack;
    const color = /^#[0-9a-f]{6}$/i.test(st.color || '') ? st.color : '#000000';
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (st.edge) {
      // Thin edge: slightly lighter on black, slightly darker on colors, so blocks can be told apart
      const lum = parseInt(color.slice(1), 16);
      const nearBlack = ((lum >> 16 & 255) + (lum >> 8 & 255) + (lum & 255)) < 60;
      ctx.fillStyle = nearBlack ? '#2c2d33' : shade(color, 0.72);
      ctx.fillRect(0, 0, w, h);
      const e = Math.max(1, Math.round(w / 23));
      ctx.fillStyle = color;
      ctx.fillRect(e, e, w - 2 * e, h - 2 * e);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
    }
    let t = null;
    try {
      t = new tex.constructor(new tex.baseTexture.constructor(c));
    } catch (e) {
      WARN('could not build the piece texture:', e);
    }
    stackTextures.set(key, t);
    return t;
  };

  // ---- Placed pieces look exactly like garbage (stack.asGarbage)
  // On the simple (tetrio) sheet every piece sits in a fixed cell: Z L O S I / J T hold gb gbd, 48 step on a
  // 256 sheet. From a landed block's own frame we find the garbage cell on the same sheet (so a custom skin
  // and the "Garbage blocks" choice both carry over). If the frame doesn't match that layout (connected
  // skins), the texture of the last real garbage block on the same sheet is used instead.
  const MINO_CELL = { z: [0, 0], l: [1, 0], o: [2, 0], s: [3, 0], i: [4, 0], j: [0, 1], t: [1, 1] };
  const gbBySheet = new WeakMap(); // BaseTexture -> { seen: Texture, cells: Map }
  const sheetRec = (bt) => {
    let r = gbBySheet.get(bt);
    if (!r) { r = { seen: null, cells: new Map() }; gbBySheet.set(bt, r); }
    return r;
  };
  const rememberGarbage = (sprite) => {
    const tex = sprite.texture;
    if (tex && tex.baseTexture) sheetRec(tex.baseTexture).seen = tex;
  };
  const garbageTextureFor = (sprite, mino) => {
    const tex = sprite.texture;
    const cell = MINO_CELL[mino];
    if (!tex || !tex.baseTexture || !tex.frame || !cell) return null;
    const bt = tex.baseTexture, f = tex.frame;
    const rec = sheetRec(bt);
    const stride = bt.width / 256 * 48;
    const ox = f.x - cell[0] * stride, oy = f.y - cell[1] * stride;
    const fits = stride > 0 && ox > -1 && oy > -1 && ox < stride * 0.25 && oy < stride * 0.25 && f.width <= stride * 1.05;
    if (!fits) return rec.seen;
    const key = Math.round(ox) + ',' + Math.round(oy) + ',' + Math.round(f.width) + 'x' + Math.round(f.height);
    if (!rec.cells.has(key)) {
      let t = null;
      try {
        t = new tex.constructor(bt, new f.constructor(3 * stride + ox, stride + oy, f.width, f.height));
      } catch (e) {
        WARN('could not build the garbage texture:', e);
      }
      rec.cells.set(key, t);
    }
    return rec.cells.get(key) || rec.seen;
  };

  // Winter event: the snow caps drawn on top of the stack are tagged with __mino too (so they fade with
  // invisible modes). They are not blocks: leave them alone. Recognized by their image (/res/…snowcaps….png).
  const snowcapSheets = new WeakMap(); // BaseTexture -> bool
  const isSnowcap = (sprite) => {
    const bt = sprite.texture && sprite.texture.baseTexture;
    if (!bt) return false;
    let v = snowcapSheets.get(bt);
    if (v === undefined) {
      const r = bt.resource;
      const ids = [].concat(bt.textureCacheIds || [], r && r.url ? [r.url] : [], r && r.source && r.source.src ? [r.source.src] : []);
      v = ids.some((u) => /snowcaps/i.test(String(u)));
      snowcapSheets.set(bt, v);
    }
    return v;
  };

  const recolor = (sprite, mino) => {
    if (!sprite || !mino || !board || !board.stack) return;
    if (isSnowcap(sprite)) return;
    const st = board.stack;
    const isGarbage = mino === 'gb' || mino === 'gbd';
    if (mino === 'gb') rememberGarbage(sprite);
    if (st.asGarbage) {
      if (isGarbage) return;
      const g = garbageTextureFor(sprite, mino);
      if (g) {
        sprite.texture = g;
        stats.stackRecolored++;
      }
      return;
    }
    if (!st.enabled) return;
    if (st.keepGarbage && isGarbage) return;
    const t = stackTextureFor(sprite);
    if (t) {
      sprite.texture = t;
      sprite.tint = 0xffffff;
      stats.stackRecolored++;
    }
  };

  // This hook is only installed while "single-color pieces" or "look like garbage" is on; when off the game is not touched at all.
  const installStackHook = () => {
  try {
    // TETR.IO only writes a tag like "block.__mino = 'z'" on blocks that land on the board.
    // That assignment triggers this setter: we write the tag on the block itself (the game sees no difference) and recolor it.
    Object.defineProperty(Object.prototype, '__mino', {
      configurable: true,
      enumerable: false,
      get() { return undefined; },
      set(v) {
        try {
          Object.defineProperty(this, '__mino', { value: v, writable: true, configurable: true, enumerable: true });
        } catch (_) {
          return; // frozen object etc.
        }
        try { recolor(this, v); } catch (e) { WARN('could not recolor block:', e); }
      }
    });
  } catch (e) {
    WARN('could not install block hook:', e);
  }
  };

  // ================================================================ readable text on a white board
  // With "invert colors" on, the game's text over the board (countdown, GO!, QUAD, COMBO…)
  // is drawn with the "screen" blend mode and disappears on white. We switch light text to normal
  // blending and add a thin black outline to text that has none.
  // Dark shadow/glow layers stay "screen" (invisible on white, no smudges).
  const BLEND_ADD = 1, BLEND_SCREEN = 3, BLEND_NORMAL = 0;
  const isBright = (tint) => {
    if (typeof tint !== 'number') return true;
    const r = tint >> 16 & 255, g = tint >> 8 & 255, b = tint & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b > 120;
  };
  const isTextOptions = (v) => v && typeof v === 'object' && 'outlineTint' in v && 'fontSize' in v && 'sharpness' in v;
  let textProtoPatched = false;

  // Wraps the text class's blendMode setter (the game sets "screen" after creating the text)
  const patchTextProto = (obj) => {
    let p = Object.getPrototypeOf(obj);
    while (p && p !== Object.prototype) {
      const d = Object.getOwnPropertyDescriptor(p, 'blendMode');
      if (d && d.set) {
        Object.defineProperty(p, 'blendMode', {
          configurable: true,
          enumerable: d.enumerable,
          get: d.get,
          set(e) {
            if ((e === BLEND_ADD || e === BLEND_SCREEN) && this._options && isBright(this._options.tint)) {
              e = BLEND_NORMAL;
              stats.textsFixed = (stats.textsFixed || 0) + 1;
            }
            d.set.call(this, e);
          }
        });
        return true;
      }
      p = Object.getPrototypeOf(p);
    }
    return false;
  };

  // This hook is only installed while "invert colors" is on.
  const installTextHook = () => {
  try {
    // The game's text class assigns "this._options = {...}" when built; we fix the options in that assignment.
    Object.defineProperty(Object.prototype, '_options', {
      configurable: true,
      enumerable: false,
      get() { return undefined; },
      set(v) {
        try {
          Object.defineProperty(this, '_options', { value: v, writable: true, configurable: true, enumerable: true });
        } catch (_) {
          return;
        }
        if (!isTextOptions(v)) return;
        try {
          if (!textProtoPatched) textProtoPatched = patchTextProto(this);
          if ((v.blendMode === BLEND_ADD || v.blendMode === BLEND_SCREEN) && isBright(v.tint)) v.blendMode = BLEND_NORMAL;
          if (!(v.outlineAlpha > 0) && isBright(v.tint)) { v.outlineAlpha = 1; v.outlineTint = 0; }
        } catch (e) {
          WARN('could not fix text:', e);
        }
      }
    });
  } catch (e) {
    WARN('could not install text hook:', e);
  }
  };

  // ================================================================ sesler
  // TETR.IO keeps all effects in one atlas (/sfx/tetrio.*.rsd) and plays them with
  // source.start(time, offset, duration). We read the atlas and build an offset -> sound name map.

  const sfxOffsets = new Map();   // offset (s) -> sound name
  const atlasBuffers = new WeakSet();
  let audioCtx = null;
  const decoded = new Map();      // file id -> AudioBuffer | Promise | null
  const sourceDests = new WeakMap();
  const replacedBy = new WeakMap();

  const parseRsd = (buf) => {
    const dv = new DataView(buf);
    const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
    if (magic !== 'tRSD') throw new Error('unrecognized RSD header');
    let p = 12;
    const td = new TextDecoder();
    const names = [];
    sfxOffsets.clear();
    for (;;) {
      const off = dv.getFloat32(p, true); p += 4;
      const n = dv.getUint32(p, true); p += 4;
      if (n === 0) break;
      const name = td.decode(new Uint8Array(buf, p, n)); p += n;
      sfxOffsets.set(off, name);
      names.push(name);
    }
    return names;
  };

  // When we notice the game downloading the sound atlas, we read the same file too (from the browser cache).
  // The game's fetch is not touched.
  // Reads from the stream until the sound list ends, then stops the download
  const readRsdHeader = async (url) => {
    const res = await fetch(url);
    if (!res.body || !res.body.getReader) return res.arrayBuffer();
    const reader = res.body.getReader();
    let buf = new Uint8Array(0);
    const complete = (b) => {
      if (b.length < 12) return false;
      const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
      let p = 12;
      for (;;) {
        if (p + 8 > b.length) return false;
        const n = dv.getUint32(p + 4, true);
        p += 8;
        if (n === 0) return true;
        p += n;
      }
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (value) {
        const nb = new Uint8Array(buf.length + value.length);
        nb.set(buf); nb.set(value, buf.length);
        buf = nb;
      }
      if (complete(buf)) { reader.cancel().catch(() => {}); break; }
      if (done) break;
    }
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  };

  const seenRsd = new Set();
  const readRsd = (url) => {
    if (seenRsd.has(url)) return;
    seenRsd.add(url);
    // We read only the start of the file (a few KB) where the sound list is, not the whole thing (~6 MB)
    readRsdHeader(url).then((buf) => {
      const names = parseRsd(buf);
      stats.sfxNames = names.length;
      LOG('sound atlas read:', names.length, 'sounds');
      document.dispatchEvent(new CustomEvent('tskin:sfxnames', { detail: JSON.stringify({ names: names.slice().sort(), url: new URL(url, location.href).href }) }));
    }).catch((e) => WARN('could not read sound list:', e));
  };
  let rsdObserver = null;
  try {
    rsdObserver = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (/\/sfx\/tetrio\.[^/?#]+\.rsd/.test(e.name)) readRsd(e.name);
      }
    });
    rsdObserver.observe({ type: 'resource', buffered: true });
  } catch (e) {
    WARN('cannot watch the sound atlas:', e);
  }

  const decodeFile = (id) => {
    if (decoded.has(id)) return decoded.get(id);
    const f = sfx && sfx.files && sfx.files[id];
    if (!f || !f.url || !audioCtx) return null;
    const pr = fetch(f.url)
      .then((r) => r.arrayBuffer())
      .then((ab) => audioCtx.decodeAudioData(ab))
      .then((buf) => { decoded.set(id, buf); return buf; })
      .catch((e) => { WARN('could not decode sound:', f.name || id, e); decoded.set(id, null); return null; });
    decoded.set(id, pr);
    return pr;
  };

  // Decode files one by one (decoding dozens at once can stutter while the game loads)
  let decodeChain = null;
  function decodeAllSfx() {
    if (decodeChain || !sfx || !sfx.files || !audioCtx) return;
    const ids = Object.keys(sfx.files);
    decodeChain = ids.reduce((p, id) => p.then(() => decodeFile(id)), Promise.resolve());
  }

  // Is this source playing from the game's sound atlas? (returns its name)
  const atlasSoundName = (node, offset, duration) => {
    if (typeof offset !== 'number' || !node.buffer) return null;
    const name = sfxOffsets.get(offset);
    if (!name) return null;
    if (atlasBuffers.has(node.buffer)) return name;
    // If we missed the atlas size before it was decoded: long buffer + known offset + given duration = atlas
    if (typeof duration === 'number' && node.buffer.duration > 60) {
      atlasBuffers.add(node.buffer);
      return name;
    }
    return null;
  };

  // ---- Rising with combo ----
  // Right after the game plays a line clear sound (e.g. clearquad) it plays combo_N at the same time.
  // For sounds with "rise with combo" on, when we see that combo_N we raise the pitch of the sound we just
  // started according to the combo level; a power combo (_power) sound also makes it a bit louder.
  const COMBO_SEMITONES_PER_LEVEL = 0.75; // +12 semitones (one octave) at combo_16
  const COMBO_MAX_SEMITONES = 12;
  const POWER_GAIN = 1.4;                 // ~ +3 dB
  let lastClear = null;

  const applyCombo = (ctx, level, power) => {
    const lc = lastClear;
    lastClear = null;
    if (!lc || lc.ctx !== ctx || Math.abs(ctx.currentTime - lc.t) > 0.05) return;
    const semis = Math.min(COMBO_MAX_SEMITONES, level * COMBO_SEMITONES_PER_LEVEL);
    try {
      lc.src.playbackRate.value = lc.rate * Math.pow(2, semis / 12);
      if (power) lc.gain.gain.value = lc.vol * POWER_GAIN;
      stats.comboPitched = (stats.comboPitched || 0) + 1;
    } catch (_) { /* ignore */ }
  };

  // ---- Muting piece sounds on line clears ----
  // When a piece lands the game plays harddrop + hit + floor at once; if lines were cleared, it then plays
  // the clear sound (clearline, clearquad…). If you replaced the clear sound with your own, these
  // "thud" sounds play over yours. If they started at the same moment, we stop them.
  const DROP_SOUNDS = new Set(['harddrop', 'hit', 'floor']);
  const CLEAR_SOUNDS = new Set(['clearline', 'clearquad', 'clearbtb', 'clearspin', 'allclear']);
  let recentDrops = [];

  let recentDropsT = -1;
  const trackDrop = (node) => {
    const t = node.context.currentTime;
    if (t !== recentDropsT) { recentDrops.length = 0; recentDropsT = t; } // new moment: drop the old ones
    recentDrops.push({ node, ctx: node.context, t });
  };

  const duckDrops = (ctx) => {
    const now = ctx.currentTime;
    for (const r of recentDrops) {
      if (r.ctx !== ctx || Math.abs(now - r.t) >= 0.02) continue;
      try { r.node.stop(); stats.dropsDucked = (stats.dropsDucked || 0) + 1; } catch (_) { /* ignore */ }
    }
    recentDrops.length = 0;
  };

  // ---- Is it a real all clear? ----
  // The game also plays "allclear" outside of all clears: the TIEBREAKER / DEUCE screen after a round,
  // mode unlock notices, top level... In a real all clear a line clear sound always plays right before,
  // at the same moment. Without it we don't use the custom sound; the game's own sound plays.
  const LINE_SOUNDS = new Set(['clearline', 'clearquad', 'clearbtb', 'clearspin']);
  let lastLine = null; // { ctx, t }
  const isRealAllClear = (ctx) => !!lastLine && lastLine.ctx === ctx && Math.abs(ctx.currentTime - lastLine.t) < 0.05;

  // Sound hooks are only installed when there are custom sound settings; otherwise the game's audio system is not touched.
  const installAudioHooks = () => {
  const SrcProto = window.AudioBufferSourceNode && AudioBufferSourceNode.prototype;
  if (SrcProto) {
    const origConnect = SrcProto.connect;
    const origStart = SrcProto.start;
    const origStop = SrcProto.stop;

    SrcProto.connect = function (dest, ...rest) {
      let list = sourceDests.get(this);
      if (!list) { list = []; sourceDests.set(this, list); }
      list.push([dest, ...rest]);
      return origConnect.call(this, dest, ...rest);
    };

    SrcProto.start = function (when, offset, duration) {
      try {
        if (sfx && sfx.map) {
          // On the first sound played, learn the game's audio context and decode our own sounds ahead of time
          if (!audioCtx && this.context && !(window.OfflineAudioContext && this.context instanceof OfflineAudioContext)) {
            audioCtx = this.context;
            decodeAllSfx();
          }
          // Winter event variants (damage_small_snowy, floor_snowy…) count as the normal sound
          const name = (atlasSoundName(this, offset, duration) || '').replace(/_snowy$/, '') || null;
          const cm = name && /^combo_(\d+)(_power)?$/.exec(name);
          if (cm) applyCombo(this.context, Number(cm[1]), !!cm[2]);
          if (name && DROP_SOUNDS.has(name)) trackDrop(this);
          if (name && LINE_SOUNDS.has(name)) lastLine = { ctx: this.context, t: this.context.currentTime };
          let entry = name && sfx.map[name];
          if (entry && name === 'allclear' && !isRealAllClear(this.context)) {
            entry = { file: null, vol: entry.vol, combo: false }; // volume setting (e.g. mute) still applies
            stats.fakeAllClears = (stats.fakeAllClears || 0) + 1;
          }
          if (entry && entry.file && CLEAR_SOUNDS.has(name) && sfx.duck !== false) duckDrops(this.context);
          if (entry) {
            const vol = typeof entry.vol === 'number' ? entry.vol : 1;
            if (vol <= 0) { replacedBy.set(this, null); stats.soundsMuted++; return; } // muted
            let buf = null;
            if (entry.file) {
              const d = decoded.get(entry.file);
              if (d && typeof d.then !== 'function') buf = d;
              else if (d === undefined) decodeFile(entry.file);
            }
            if (!buf && vol === 1 && !entry.combo) return origStart.apply(this, arguments); // no change
            const ctx = this.context;
            const src = ctx.createBufferSource();
            src.buffer = buf || this.buffer;
            src.playbackRate.value = this.playbackRate.value;
            if (src.detune && this.detune) src.detune.value = this.detune.value;
            const gain = ctx.createGain();
            gain.gain.value = vol;
            src.connect(gain);
            const dests = sourceDests.get(this) || [];
            for (const args of dests) gain.connect(...args);
            if (!dests.length) gain.connect(ctx.destination);
            replacedBy.set(this, src);
            stats.soundsReplaced++;
            if (entry.combo) lastClear = { ctx, t: ctx.currentTime, src, gain, rate: src.playbackRate.value, vol };
            if (buf) return origStart.call(src, when);
            return origStart.call(src, when, offset, duration);
          }
        }
      } catch (e) {
        WARN('could not replace sound:', e);
      }
      return origStart.apply(this, arguments);
    };

    SrcProto.stop = function (...args) {
      if (replacedBy.has(this)) {
        const rep = replacedBy.get(this);
        try { if (rep) origStop.apply(rep, args); } catch (_) { /* ignore */ }
        return;
      }
      return origStop.apply(this, args);
    };
  }
  };

  // ================================================================ skip the end-of-game wait
  // When a game ends TETR.IO delays the results screen with setTimeout (solo 2-3 s, end of match 8 s) and meanwhile
  // plays the FINISH / GAME! / VICTORY / DEFEAT / WINNER! text. We only recognize those timers by fixed names
  // inside them and bring them forward. In-game timers, score submission and replay
  // recording are not touched. If a game update changes the names the rule stops matching and the game waits as usual.

  // Removes the end-of-match text (VICTORY, DEFEAT, GAME!, WINNER!)
  const clearEndTexts = () => {
    document.querySelectorAll('#majorshouts .shout').forEach((el) => el.remove());
    const w = document.getElementById('victory');
    if (w) w.classList.add('hidden');
  };

  // null = leave alone; { delay, after?, drop? } = bring forward / run afterwards / don't run at all
  const endRule = (src, delay) => {
    // Solo (40 Lines, Blitz, Custom): results screen and the RETRY window after a loss
    if (delay <= 3000 && src.includes('isClientSide')) return { delay: 0 };
    if (delay <= 3000 && src.includes('"failure"') && src.includes('"retry"')) return { delay: 0 };
    // End of match, step 1: VICTORY / DEFEAT (Tetra League) or WINNER! (custom room) text.
    // It also prepares the results screen title, so it has to run; we remove the text right after.
    if (delay === 3000 && (src.includes('"leagueresult"') || src.includes('ALIVE FOR'))) {
      return { delay: 0, after: clearEndTexts };
    }
    // End of match, step 2: results screen (right after step 1)
    if ((delay === 8000 || delay === 3000) && (src.includes('"endleague"') || src.includes('"victory_downloadreplay"'))) {
      return { delay: 1, after: clearEndTexts };
    }
    // Screen shake that goes with the VICTORY text
    if (delay === 1250 && src.includes('add("shaking")')) return { drop: true };
    // Tetra League: the TR / rank / leaderboard animation is set to 2 s after the results screen; bring it forward too
    if ([10000, 11140, 13000, 13140].includes(delay) && /"leaguestanding_rating"|"rating(?:raise|lower)"|\.rank\)|\.placement,/.test(src)) {
      return { delay: delay - 9700 };
    }
    // Quick Play: the 1.5 s before the results menu. This is an "await" wait (its source can't be read),
    // so we recognize it only by the class the game puts on body meanwhile.
    if (delay <= 1500 && src.includes('[native code]') && document.body &&
        document.body.classList.contains('multiplextransitionlock')) return { delay: 0 };
    return null;
  };

  // Since the 20 Dec 2026 update tetr.io loads Sentry (error reporting). Sentry wraps window.setTimeout (around our
  // hook) and every callback passed to it, so our hook receives Sentry's wrapper instead of the game's function and
  // the rules above never match. Sentry keeps the original function in __sentry_original__: read the source from that.
  const unwrapCallback = (fn) => {
    for (let i = 0; i < 5 && fn; i++) {
      let inner = null;
      try { inner = fn.__sentry_original__; } catch (_) { /* ignore */ }
      if (typeof inner !== 'function' || inner === fn) break;
      fn = inner;
    }
    return fn;
  };

  const installEndSkip = () => {
    const origSetTimeout = window.setTimeout;
    const fnSource = Function.prototype.toString;
    window.setTimeout = function (fn, delay, ...args) {
      // Short timers (most in-game work) pass without being inspected
      if (typeof fn === 'function' && delay > 50 && delay <= 13140) {
        let rule = null;
        try { rule = endRule(fnSource.call(unwrapCallback(fn)), delay); } catch (_) { /* ignore */ }
        if (rule) {
          stats.endSkips = (stats.endSkips || 0) + 1;
          if (rule.drop) return origSetTimeout(() => {}, 0);
          if (!rule.after) return origSetTimeout(fn, rule.delay, ...args);
          return origSetTimeout(() => {
            try { fn(...args); } finally { rule.after(); }
          }, rule.delay);
        }
      }
      return origSetTimeout(fn, delay, ...args);
    };

    // The big FINISH / GAME OVER text in Solo and Quick Play
    const style = document.createElement('style');
    style.textContent = '.globalshouts .shout.finish, .globalshouts .shout.gameover { display: none !important; }';
    (document.head || document.documentElement).appendChild(style);
  };

  // ================================================================ ghost in the piece's color
  // TETR.IO's own "COLORED SHADOW PIECE" setting tints the ghost with the falling piece's color (ghost.tint = piece color).
  // The game reads this setting every frame from rt.video.colorshadow. The settings object comes at startup
  // from the "userConfig" JSON in localStorage; we catch that object and return "on" when colorshadow
  // is read. When saving (JSON.stringify) your real setting is written, so nothing permanent is written
  // to the game's settings: turn the add-on off and everything is as before.
  // NOTE: the game reads the setting TWICE at startup (Object.assign(rt, JSON.parse(userConfig)) runs
  // twice) and the second time rt.video is replaced with a new object. That's why the hook stays on and
  // every settings object that is read gets patched.
  let forceColorShadow = false;
  const patchedVideos = new WeakSet();
  const nativeParse = JSON.parse;
  let parseHooked = false;

  const isUserConfig = (r) => r && typeof r === 'object' && r.video && typeof r.video === 'object' &&
    r.handling && typeof r.handling === 'object' && r.volume && typeof r.volume === 'object';

  const patchVideoConfig = (v) => {
    if (!v || patchedVideos.has(v)) return;
    let real = v.colorshadow;
    try {
      Object.defineProperty(v, 'colorshadow', {
        configurable: true,
        enumerable: true,
        get() {
          if (!forceColorShadow) return real;
          csArmed = true; // the game will give the ghost the piece color (tint) right after this
          return true;
        },
        set(x) { real = x; } // if you change it in the game's menu the real value is updated
      });
      // Keep the real value in the saved copy (not the value forced by the add-on)
      Object.defineProperty(v, 'toJSON', {
        configurable: true,
        enumerable: false,
        value() {
          const o = {};
          for (const k of Object.keys(this)) o[k] = this[k];
          o.colorshadow = real;
          return o;
        }
      });
      patchedVideos.add(v);
      stats.configPatched = (stats.configPatched || 0) + 1;
    } catch (e) {
      WARN('could not hook the ghost color setting:', e);
    }
  };

  const restoreParse = () => {
    if (parseHooked && JSON.parse === hookedParse) JSON.parse = nativeParse;
    parseHooked = false;
  };

  function hookedParse(text, reviver) {
    const r = nativeParse.apply(this, arguments);
    try {
      if (isUserConfig(r)) patchVideoConfig(r.video); // on every read (the game reads the settings several times)
    } catch (_) { /* ignore */ }
    return r;
  }

  // Installed up front so nothing is missed if the game starts before the add-on's settings arrive;
  // removed as soon as the settings arrive if the feature is off.
  try {
    JSON.parse = hookedParse;
    parseHooked = true;
  } catch (_) { /* ignore */ }

  // ---- Renkli ghost stilleri ----
  // The game draws the ghost like this: ghost.alpha = SHADOW VISIBILITY; if colorshadow is on, ghost.tint = piece color.
  // We catch the tint assignment right after colorshadow is read (csArmed) and:
  //   piece     → our ghost; its color is replaced with the piece color of the skin you use (Clean Pro blue on Clean Pro etc.)
  //   tp-skin   → the ghost's texture is replaced with your skin's piece and left white: ghost = transparent piece
  // In both the ghost is drawn 50% transparent (instead of TETR.IO's SHADOW VISIBILITY setting).
  const GHOST_ALPHA = 0.5;
  const PIECES = ['z', 'l', 'o', 's', 'i', 'j', 't'];
  const PIECE_POS = { z: [0, 0], l: [1, 0], o: [2, 0], s: [3, 0], i: [4, 0], j: [0, 1], t: [1, 1] };
  // The game's piece color tables (normal skin and connected skin): color → piece
  const TINT_TO_PIECE = new Map();
  [[13521497, 13533522, 13550930, 8441426, 5426860, 6705870, 12800718],
   [16727357, 16750653, 16580413, 5111613, 4063176, 4020223, 15678975]]
    .forEach((tbl) => tbl.forEach((v, k) => TINT_TO_PIECE.set(v, PIECES[k])));

  let ghostStyle = null;      // { style: 'piece' | 'tp-skin' }
  let csArmed = false;
  let ghostPalette = null;    // piece mode: piece → color (number)
  const ghostSheets = {};     // tp modes: 'hd' | 'uhd' → canvas
  const ghostBases = new Map();
  const ghostTextures = new Map();

  // The game draws the piece sheet with a brightness 1.2 / contrast 1.2 filter; we apply the same so the ghost matches
  const adjust = (v) => Math.max(0, Math.min(255, Math.round(((v / 255 - 0.5) * 1.2 + 0.5) * 1.2 * 255)));
  const adjustPixel = (p, i) => { p[i] = adjust(p[i]); p[i + 1] = adjust(p[i + 1]); p[i + 2] = adjust(p[i + 2]); };

  const loadSheetCanvas = async (url) => {
    const img = await loadOriginal(url);
    const [c, ctx] = toCanvas(img);
    ctx.drawImage(img, 0, 0);
    mapRect(ctx, c, [0, 0, c.width, c.height], adjustPixel);
    return c;
  };

  // Reads each piece cell's color from its center on the skin sheet
  const samplePalette = (c) => {
    const ctx = c.getContext('2d');
    const k = c.width / 256;
    const pal = {};
    for (const p of PIECES) {
      const [col, row] = PIECE_POS[p];
      const x = Math.round(k * (1 + col * 48 + 15)), y = Math.round(k * (1 + row * 48 + 15)), n = Math.round(16 * k);
      const d = ctx.getImageData(x, y, n, n).data;
      let r = 0, g = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255;
        r += d[i] * a; g += d[i + 1] * a; b += d[i + 2] * a; w += a;
      }
      if (w > 0) pal[p] = (Math.round(r / w) << 16) | (Math.round(g / w) << 8) | Math.round(b / w);
    }
    return Object.keys(pal).length === PIECES.length ? pal : null;
  };

  const prepareGhostStyle = () => {
    const st = ghostStyle && ghostStyle.style;
    if (!st) return;
    const fail = (e) => WARN('could not prepare colored ghost:', e);
    const m = skin && skin.minos;
    const ownSheet = m && m.type === 'tetrio' && (m.hd || m.uhd) ? m : null;
    if (st === 'piece') {
      // If you have your own skin, tint the ghost with its colors; otherwise the game's color is already right
      if (ownSheet) loadSheetCanvas(ownSheet.hd || ownSheet.uhd).then((c) => { ghostPalette = samplePalette(c); }).catch(fail);
      return;
    }
    // tp-skin: the piece sheet of your skin; with no skin (or a connected skin) the game's original pieces
    const urls = ownSheet
      ? { hd: ownSheet.hd || ownSheet.uhd, uhd: ownSheet.uhd || ownSheet.hd }
      : { hd: '/res/skins/minos/tetrio.png', uhd: '/res/skins/minos/tetrio.2x.png' };
    for (const res of ['hd', 'uhd']) {
      loadSheetCanvas(urls[res]).then((c) => { ghostSheets[res] = c; }).catch(fail);
    }
  };

  const pieceTexture = (sprite, piece) => {
    const tex = sprite.texture;
    if (!tex || !tex.baseTexture || !tex.frame) return null;
    const res = tex.frame.width > 60 ? 'uhd' : 'hd';
    const c = ghostSheets[res] || ghostSheets.hd || ghostSheets.uhd;
    if (!c) return null; // sheet not loaded yet: keep the game's ghost this time
    const key = c.width + ':' + piece;
    if (ghostTextures.has(key)) return ghostTextures.get(key);
    let base = ghostBases.get(c);
    if (!base) {
      base = new tex.baseTexture.constructor(c);
      ghostBases.set(c, base);
    }
    const k = c.width / 256;
    const [col, row] = PIECE_POS[piece];
    const t = new tex.constructor(base, new tex.frame.constructor(k * (1 + col * 48), k * (1 + row * 48), 46 * k, 46 * k));
    ghostTextures.set(key, t);
    return t;
  };

  // Returns the color to give the ghost (and changes its texture if needed)
  const ghostTint = (sprite, value) => {
    const piece = TINT_TO_PIECE.get(value);
    if (!piece || !(sprite.alpha < 1) || !ghostStyle) return value; // not the ghost
    sprite.alpha = GHOST_ALPHA;
    stats.ghosts = (stats.ghosts || 0) + 1;
    if (ghostStyle.style === 'piece') return ghostPalette ? ghostPalette[piece] : value;
    const t = pieceTexture(sprite, piece);
    if (!t) return value; // piece sheet not loaded yet: keep our ghost in the piece color this time
    sprite.texture = t;
    stats.ghostPieces = (stats.ghostPieces || 0) + 1;
    return 0xffffff;
  };

  // We can't reach PIXI's Sprite class directly; when the first Sprite writes "this.isSprite = true"
  // we find its class and wrap the tint setter once, then remove this hook.
  const patchSpriteTint = (obj) => {
    let p = Object.getPrototypeOf(obj);
    while (p && p !== Object.prototype) {
      const d = Object.getOwnPropertyDescriptor(p, 'tint');
      if (d && d.set) {
        const src = Function.prototype.toString.call(d.set);
        if (!src.includes('_tintRGB') || !Object.getOwnPropertyDescriptor(p, 'texture')) return false;
        const origSet = d.set;
        Object.defineProperty(p, 'tint', {
          configurable: true,
          enumerable: d.enumerable,
          get: d.get,
          set(v) {
            if (csArmed) {
              csArmed = false;
              try { v = ghostTint(this, v); } catch (e) { WARN('could not tint ghost:', e); }
            }
            origSet.call(this, v);
          }
        });
        return true;
      }
      p = Object.getPrototypeOf(p);
    }
    return false;
  };

  const installGhostTintHook = () => {
    try {
      Object.defineProperty(Object.prototype, 'isSprite', {
        configurable: true,
        enumerable: false,
        get() { return undefined; },
        set(v) {
          let done = false;
          try { done = patchSpriteTint(this); } catch (e) { WARN('ghost hook:', e); }
          if (done) delete Object.prototype.isSprite;
          try {
            Object.defineProperty(this, 'isSprite', { value: v, writable: true, configurable: true, enumerable: true });
          } catch (_) { /* ignore */ }
        }
      });
    } catch (e) {
      WARN('could not install ghost hook:', e);
    }
  };

  // ================================================================ your board in the center
  // In custom rooms and Tetra League, TETR.IO's "BasicFFA" layout arranges the boards:
  // with 2 players the two boards sit side by side at the same size; with 3+ your board is centered, the others always on the right.
  // With this setting on, while playing your board is always big in the center and the opponents are small,
  // spread left and right. While spectating the game's own layout stays. Quick Play is not touched.
  let centerSelf = false;
  const patchedLayouts = new WeakSet();

  const playingSelf = (pres) => {
    const mp = pres.multiplex;
    const games = mp && mp.games;
    return !!(pres.primary && games && games.self && pres.primary === games.self);
  };

  const patchLayout = (pres) => {
    if (!pres || typeof pres !== 'object') return;
    const proto = Object.getPrototypeOf(pres);
    if (!proto || patchedLayouts.has(proto)) return;
    if (typeof proto._Many !== 'function' || typeof proto._FitBesidesPlayer !== 'function' ||
        typeof proto.Refresh !== 'function') return; // not BasicFFA (e.g. Quick Play)
    patchedLayouts.add(proto);
    const origFit = proto._FitBesidesPlayer;
    const origRefresh = proto.Refresh;

    // Opponent positions: we compute the game's right-side layout with half the count and mirror it to the left
    // (right, left, right, left…). With 60+ players the game already spreads them to both sides; we don't touch that.
    proto._FitBesidesPlayer = function (count) {
      try {
        const side = Math.ceil(count / 2);
        if (centerSelf && count >= 2 && side < 30) {
          const right = origFit.call(this, side);
          if (Array.isArray(right) && right.length >= side) {
            const out = [];
            for (let k = 0; out.length < count; k++) {
              const p = right[k];
              out.push(p);
              if (out.length < count) out.push({ ...p, x: -p.x });
            }
            stats.layouts = (stats.layouts || 0) + 1;
            return out;
          }
        }
      } catch (e) {
        WARN('could not compute board layout:', e);
      }
      return origFit.apply(this, arguments);
    };

    // In a 2-player match (Tetra League, 1v1 custom room) the game normally puts the two boards side by side.
    // If you are playing, use the "you in the center, opponent small" layout instead.
    proto.Refresh = function (e) {
      try {
        if (centerSelf && this.activeGames && this.activeGames.size === 2 && playingSelf(this)) {
          this._Many(e);
          stats.layouts = (stats.layouts || 0) + 1;
          return true;
        }
      } catch (err) {
        WARN('could not change board layout:', err);
      }
      return origRefresh.apply(this, arguments);
    };
  };

  // For each match the game creates a "multiplex" object and writes this._presentation = new BasicFFA(...).
  // We catch that assignment and patch the layout class once. Only installed while this setting is on.
  const installLayoutHook = () => {
    try {
      Object.defineProperty(Object.prototype, '_presentation', {
        configurable: true,
        enumerable: false,
        get() { return undefined; },
        set(v) {
          let cur = v;
          try {
            Object.defineProperty(this, '_presentation', {
              configurable: true,
              enumerable: true,
              get() { return cur; },
              set(nv) {
                cur = nv;
                try { patchLayout(nv); } catch (e) { WARN('board layout:', e); }
              }
            });
          } catch (_) {
            return;
          }
          try { patchLayout(v); } catch (e) { WARN('board layout:', e); }
        }
      });
    } catch (e) {
      WARN('could not install board layout hook:', e);
    }
  };

  // ================================================================ FPS cap
  // In the browser TETR.IO sets PIXI's Ticker.shared.maxFPS to 0 (unlimited); 10 when the tab goes to the background,
  // 0 again when it comes back. We wrap the Ticker class's maxFPS setter and replace "0" (and anything above your cap)
  // with your cap. The game's 10 FPS in the background is not touched.
  // Note: the browser gives no more frames than the monitor's refresh rate; the cap can only lower it.
  // PIXI's own limiter rounds the frame interval to whole milliseconds, so it misses the target
  // (90 becomes 60 at 180 Hz). So we leave PIXI unlimited and use our own limiter:
  // we keep a target time for each frame and skip frames that arrive before the target (exactly the cap on average).
  let fpsCap = 0;

  const patchTickerMaxFps = (obj) => {
    let p = Object.getPrototypeOf(obj);
    while (p && p !== Object.prototype) {
      const d = Object.getOwnPropertyDescriptor(p, 'maxFPS');
      if (d && d.set && typeof p.update === 'function') {
        const origSet = d.set;
        const origUpdate = p.update;
        Object.defineProperty(p, 'maxFPS', {
          configurable: true,
          enumerable: d.enumerable,
          get: d.get,
          set(t) {
            if (fpsCap > 0 && (!(t > 0) || t > fpsCap)) {
              origSet.call(this, 0); // PIXI unlimited, we apply the cap
              this.__tskinCap = fpsCap;
              this.__tskinNext = undefined;
              stats.fpsCapped = (stats.fpsCapped || 0) + 1;
              return;
            }
            this.__tskinCap = 0; // the game's own cap (e.g. 10 FPS in the background)
            origSet.call(this, t);
          }
        });
        p.update = function (t) {
          const cap = this.__tskinCap;
          if (cap) {
            const now = typeof t === 'number' ? t : performance.now();
            // Measure the monitor's real frame interval (skipped frames included, moving average)
            const seen = this.__tskinSeen;
            this.__tskinSeen = now;
            if (seen !== undefined) {
              const d = now - seen;
              if (d > 1 && d < 50) this.__tskinPeriod = this.__tskinPeriod ? this.__tskinPeriod * 0.9 + d * 0.1 : d;
            }
            const period = this.__tskinPeriod;
            const iv = 1000 / cap;
            if (period && period < iv * 0.97) { // cap if the monitor is faster than the cap (otherwise draw every frame)
              const next = this.__tskinNext;
              // Skip this frame if it's more than half a frame before the target time
              if (next !== undefined && now < next - period / 2) return;
              const off = next === undefined ? 0 : now - next;
              // Move the target one interval ahead (so the average stays exactly at the cap) and pull it slightly toward
              // the real frame time: even if the monitor clock drifts a bit, 90 at 180 Hz stays "draw one, skip one".
              // If we fell far behind (the tab was in the background etc.) start over.
              this.__tskinNext = next === undefined || off > iv ? now + iv : next + iv + off * 0.1;
            } else {
              this.__tskinNext = undefined;
            }
          }
          return origUpdate.apply(this, arguments);
        };
        return true;
      }
      p = Object.getPrototypeOf(p);
    }
    return false;
  };

  // We can't reach PIXI's Ticker class directly; when the first Ticker writes "this._minElapsedMS = 0"
  // we find its class and patch it once, then remove this hook.
  const installFpsCapHook = () => {
    try {
      Object.defineProperty(Object.prototype, '_minElapsedMS', {
        configurable: true,
        enumerable: false,
        get() { return undefined; },
        set(v) {
          let done = false;
          try { done = patchTickerMaxFps(this); } catch (e) { WARN('FPS cap:', e); }
          if (done) delete Object.prototype._minElapsedMS;
          try {
            Object.defineProperty(this, '_minElapsedMS', { value: v, writable: true, configurable: true, enumerable: true });
          } catch (_) { /* ignore */ }
        }
      });
    } catch (e) {
      WARN('could not install FPS cap hook:', e);
    }
  };

  // ================================================================ music
  // The game downloads each song with fetch('res/bgm/<song>.mp3'), decodes it and plays it looped with that song's
  // own loop points and a per-song gain (normalizeDb - 2 dB). When one of the user's tracks should play instead:
  //   - fetch: we answer with the user's file (asked for from bridge.js / the desktop preload, see requestMusic)
  //   - decodeAudioData: we recognise our bytes and remember the decoded buffer
  //   - connect: a gain node of ours goes between the song and the game's per-song gain, so the track sounds as
  //     loud as the game's music (-25 LUFS measured after the game's gain, see MUSIC_REF_LUFS)
  //   - start: the game's loop points belong to its own song; ours loops whole
  // The dynamic "zenith" music is made of layers loaded another way and stays the game's.
  // data.music = { mode: 'replace' | 'playlist', map: { song: fileId }, playlist: [fileId], shuffle, skip: [song],
  //                files: { fileId: { lufs, vol } }, vol }
  const MUSIC_REF_LUFS = -25;
  const BGM_URL = /(?:^|\/)res\/bgm\/([^/?#]+)\.mp3(?:[?#]|$)/;
  const musicBytes = new Map();     // fileId -> Promise<ArrayBuffer | null>
  const musicSongs = new Map();     // game song -> fileId (playlist: chosen when the game first asks for it)
  const musicSigs = [];             // { len, head: Uint8Array(32), id } of the files we served
  const musicBuffers = new WeakMap(); // AudioBuffer decoded from our bytes -> fileId
  let musicOrder = [];
  let musicNext = 0;
  let musicReq = 0;

  const requestMusic = (id) => {
    if (musicBytes.has(id)) return musicBytes.get(id);
    const p = new Promise((resolve) => {
      const req = 'm' + (++musicReq);
      const done = (v) => { document.removeEventListener('tskin:music-data', onData); clearTimeout(timer); resolve(v); };
      const onData = (e) => {
        let d = e.detail;
        try { if (typeof d === 'string') d = JSON.parse(d); } catch (_) { return; }
        if (!d || d.req !== req) return;
        if (d.bytes) { // desktop: the bytes themselves
          const b = d.bytes;
          done(b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
        } else if (typeof d.url === 'string' && d.url.startsWith('data:')) { // browser: a data URL
          fetch(d.url).then((r) => r.arrayBuffer()).then(done, () => done(null));
        } else {
          done(null);
        }
      };
      const timer = setTimeout(() => done(null), 20000);
      document.addEventListener('tskin:music-data', onData);
      document.dispatchEvent(new CustomEvent('tskin:music-get', { detail: JSON.stringify({ req, id }) }));
    });
    p.then((ab) => { if (!ab) musicBytes.delete(id); }); // try again next time
    musicBytes.set(id, p);
    return p;
  };

  const musicFor = (music, song) => {
    if (musicSongs.has(song)) return musicSongs.get(song);
    let id = null;
    if (music.mode === 'replace') {
      id = music.map && music.map[song];
    } else if (musicOrder.length && !(music.skip || []).includes(song)) {
      id = musicOrder[musicNext++ % musicOrder.length];
    }
    if (!id || !music.files[id]) id = null;
    musicSongs.set(song, id);
    return id;
  };

  const sameHead = (ab, sig) => {
    if (ab.byteLength !== sig.len) return false;
    const a = new Uint8Array(ab, 0, sig.head.length);
    for (let i = 0; i < a.length; i++) if (a[i] !== sig.head[i]) return false;
    return true;
  };

  const installMusic = (music) => {
    musicOrder = (music.playlist || []).filter((id) => music.files[id]);
    if (music.shuffle) {
      for (let i = musicOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [musicOrder[i], musicOrder[j]] = [musicOrder[j], musicOrder[i]];
      }
    }

    const origFetch = window.fetch;
    window.fetch = function (input, init) {
      let m = null;
      try { m = BGM_URL.exec(typeof input === 'string' ? input : (input && input.url) || ''); } catch (_) { /* ignore */ }
      const id = m && musicFor(music, decodeURIComponent(m[1]));
      if (!id) return origFetch.apply(this, arguments);
      const self = this, args = arguments;
      return requestMusic(id).then((ab) => {
        if (!ab) return origFetch.apply(self, args); // file missing: the game's own song
        if (!musicSigs.some((s) => s.id === id)) {
          musicSigs.push({ len: ab.byteLength, head: new Uint8Array(ab.slice(0, 32)), id });
        }
        stats.musicReplaced = (stats.musicReplaced || 0) + 1;
        LOG('music:', m[1], '->', id);
        return new Response(ab.slice(0), { status: 200, headers: { 'Content-Type': 'audio/mpeg' } });
      });
    };

    const CtxProto = window.BaseAudioContext ? BaseAudioContext.prototype : AudioContext.prototype;
    const origDecode = CtxProto.decodeAudioData;
    CtxProto.decodeAudioData = function (ab, ok, fail) {
      let id = null;
      try { if (ab instanceof ArrayBuffer) { const s = musicSigs.find((x) => sameHead(ab, x)); id = s ? s.id : null; } } catch (_) { /* ignore */ }
      if (!id) return origDecode.apply(this, arguments);
      const tag = (buf) => { if (buf) musicBuffers.set(buf, id); return buf; };
      const p = origDecode.call(this, ab, ok && ((b) => ok(tag(b))), fail);
      return p && p.then ? p.then(tag) : p;
    };

    const SrcProto = window.AudioBufferSourceNode && AudioBufferSourceNode.prototype;
    if (!SrcProto) return;
    const origConnect = SrcProto.connect;
    const origStart = SrcProto.start;
    const wired = new WeakSet();
    SrcProto.connect = function (dest, ...rest) {
      const id = this.buffer && musicBuffers.get(this.buffer);
      if (!id || wired.has(this) || !(dest instanceof AudioNode)) return origConnect.call(this, dest, ...rest);
      wired.add(this);
      try {
        const f = music.files[id] || {};
        const lufs = typeof f.lufs === 'number' ? f.lufs : MUSIC_REF_LUFS;
        const want = Math.min(4, Math.pow(10, (MUSIC_REF_LUFS - lufs) / 20)) * // at most +12 dB
          (typeof f.vol === 'number' ? f.vol : 1) * (typeof music.vol === 'number' ? music.vol : 1);
        const g = this.context.createGain();
        // The game's gain for its own song is set with setValueAtTime and shows up in .value only once audio
        // has run; until then we assume 0 dB song gain (-2 dB) and correct it in the next moments.
        const gameGain = () => (dest.gain && dest.gain.value > 1e-4 ? dest.gain.value : Math.pow(10, -2 / 20));
        const fix = () => { try { g.gain.value = want / gameGain(); } catch (_) { /* ignore */ } };
        fix();
        for (const t of [30, 150, 500, 1500, 4000]) setTimeout(fix, t);
        origConnect.call(this, g);
        return g.connect(dest, ...rest);
      } catch (e) {
        WARN('music gain failed:', e);
        return origConnect.call(this, dest, ...rest);
      }
    };
    SrcProto.start = function (...a) {
      try {
        if (this.loop && this.buffer && musicBuffers.has(this.buffer)) { this.loopStart = 0; this.loopEnd = 0; } // loop it whole
      } catch (_) { /* ignore */ }
      return origStart.apply(this, a);
    };
    LOG('custom music:', music.mode, Object.keys(music.files).length, 'files');
  };

  // ================================================================ ayarlar

  // Add-on off: undo the hooks installed up front so the game runs as if the add-on weren't there
  const uninstall = () => {
    forceColorShadow = false;
    restoreParse();
    Object.defineProperty(HTMLImageElement.prototype, 'src', desc);
    try {
      delete window.DEVHOOK_CONNECTED_SKIN;
      if (devhook !== undefined) window.DEVHOOK_CONNECTED_SKIN = devhook;
    } catch (_) { /* ignore */ }
    if (rsdObserver) rsdObserver.disconnect();
  };

  const flush = () => {
    ready = true;
    for (const [img, url] of pending.splice(0)) assign(img, url);
    maybeEnableConnected();
    decodeAllSfx();
  };

  document.addEventListener('tskin:data', (e) => {
    if (ready) return;
    let data = null;
    try {
      data = JSON.parse(e.detail);
    } catch (_) { /* ignore */ }
    logOn = !!(data && data.game && data.game.log);
    if (data && data.off) {
      LOG('add-on off');
      flush();
      uninstall();
      return;
    }
    skin = (data && data.skin) || null;
    bg = (data && data.bg) || null;
    board = (data && data.board) || null;
    sfx = (data && data.sfx) || null;
    garbage = (data && data.garbage) || null;
    if (garbage) LOG('garbage blocks:', garbage.preset);
    if (skin) LOG('custom skin loaded:', skin.name || '(unnamed)');
    if (bg) LOG('custom background loaded');
    if (board) LOG('board settings loaded', board);
    if (sfx) LOG('custom sound settings:', Object.keys(sfx.map || {}).length);
    // Only install hooks for features that are on
    if (board && board.stack && (board.stack.enabled || board.stack.asGarbage)) installStackHook();
    if (board && board.invert) installTextHook();
    if (sfx && sfx.map) installAudioHooks();
    if (data && data.game && data.game.skipEnd) installEndSkip();
    if (data && data.music && data.music.files) {
      try { installMusic(data.music); } catch (err) { WARN('could not install music hooks:', err); }
    }
    ghostStyle = (data && data.ghostStyle && data.ghostStyle.style) ? data.ghostStyle : null;
    forceColorShadow = !!ghostStyle;
    if (ghostStyle) {
      LOG('colored ghost:', ghostStyle.style);
      installGhostTintHook();
      prepareGhostStyle();
    } else {
      restoreParse(); // feature off: restore JSON.parse right away
    }
    fpsCap = data && data.game && data.game.fpsCap > 0 ? Math.round(data.game.fpsCap) : 0;
    if (fpsCap) {
      LOG('FPS cap:', fpsCap);
      installFpsCapHook();
    }
    centerSelf = !!(data && data.game && data.game.centerSelf);
    if (centerSelf) {
      LOG('own board centered');
      installLayoutHook();
    }
    flush();
  });

  // If the data never arrives, don't keep the game waiting.
  setTimeout(() => { if (!ready) flush(); }, 3000);

  document.dispatchEvent(new CustomEvent('tskin:request'));
})();
