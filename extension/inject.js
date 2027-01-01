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
  const LOG = (...a) => { if (logOn) console.log('[RA Kit]', ...a); };
  // For checking from the console: __tskin.stats
  // img: replaced images per feature (they come from different files, so one can break while the others still work)
  const stats = { images: 0, img: { skin: 0, ghost: 0, garbage: 0, bg: 0, board: 0, theme: 0 }, stackRecolored: 0, fade: 0, soundsReplaced: 0, soundsMuted: 0, sfxNames: 0, on: {}, errors: [] };
  try { Object.defineProperty(window, '__tskin', { value: { stats }, configurable: true }); } catch (_) { /* ignore */ }
  const WARN = (...a) => {
    // The last few problems are kept for the panel (More > What's working now)
    if (stats.errors.length < 5) stats.errors.push(a.map((x) => (x && x.message) || String(x)).join(' ').slice(0, 200));
    if (logOn) console.warn('[RA Kit]', ...a);
  };
  document.addEventListener('tskin:stats-get', () => {
    document.dispatchEvent(new CustomEvent('tskin:stats', { detail: JSON.stringify(stats) }));
  });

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

  // The HOLD and NEXT panels (generic and winter event), and the snow caps the winter event puts on the stack
  const RE_QUEUE = /\/res\/skins\/board\/(?:generic|frosty\d{4})\/queue\.png(?:[?#]|$)/;
  const RE_SNOWCAPS = /\/res\/[^?#]*snowcaps[^/?#]*\.png(?:[?#]|$)/i;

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
  let theme = null;      // the design: { queue, board, frame: [top, bottom], bg: [top, bottom] }
  let garbage = null;    // { preset, tone, tile, tileDark }
  let gbFade = null;     // garbage color by height: ['#rrggbb', …], one per row from the bottom up
  let ready = false;
  const pending = [];

  // ================================================================ images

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
    return [c, c.getContext('2d', { willReadFrequently: true })]; // pixels are read back: keep it off the graphics card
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
  // A whole grid sheet from one cell image (cell2 = every other cell, for checker patterns; an image of 184 px is a
  // pattern over 2×2 cells).
  // Tiles always start on an even cell, so the checker parity stays right on the board.
  const gridSheetFrom = async (cell, cell2) => {
    const a = await loadOriginal(cell);
    const b = cell2 && cell2 !== cell ? await loadOriginal(cell2) : a;
    const c = document.createElement('canvas');
    c.width = c.height = GRID_SHEET;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    GRID_POS.forEach((y, j) => GRID_POS.forEach((x, i) => {
      if (a.naturalWidth === GRID_CELL * 2) ctx.drawImage(a, i % 2 * GRID_CELL, j % 2 * GRID_CELL, GRID_CELL, GRID_CELL, x, y, GRID_CELL, GRID_CELL);
      else ctx.drawImage((i + j) % 2 ? b : a, x, y, GRID_CELL, GRID_CELL);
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
      const ctx = c.getContext('2d', { willReadFrequently: true });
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

  // ---- Design (theme): our own HOLD / NEXT panels and board frame, copied to the places the game takes them from.
  // A panel is 474 px wide; its title (77 px) and the cut corner at the bottom (50 px) keep their size, the lines between
  // them are plain and can have any height.
  const themeQueue = (url) => cached('queue|' + url, async () => {
    const [img, own] = await Promise.all([loadOriginal(url), loadOriginal(theme.queue)]);
    const [c, ctx] = toCanvas(img);
    const winter = c.width === 2024 && c.height === 1024; // larger panels, and lights that go on and off (left out)
    if (!winter && (c.width !== 512 || c.height !== 512)) { WARN('design: the HOLD / NEXT image has a new size'); return null; }
    if (winter) ctx.drawImage(img, 80, 925, 340, 95, 80, 925, 340, 95); // the "REPLAY" sign stays
    else ctx.drawImage(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    for (const [from, x, y, h] of winter ? [[2, 106, 97, 272], [148, 106, 493, 352]] : [[2, 2, 2, 142], [148, 2, 148, 142]]) {
      ctx.clearRect(x, y, 474, h);
      ctx.drawImage(own, 2, from, 474, 85, x, y, 474, 85);
      ctx.drawImage(own, 2, from + 86, 474, 4, x, y + 85, 474, h - 135);
      ctx.drawImage(own, 2, from + 92, 474, 50, x, y + h - 50, 474, 50);
    }
    return canvasUrl(c);
  });
  // An empty picture in place of the snow caps. The end of the address keeps them recognizable (isSnowcap below).
  const noSnow = (url) => cached('empty|' + url, async () => (await canvasUrl(toCanvas(await loadOriginal(url))[0])) + '#snowcaps');
  // Background, frame and side bars: the same places on the normal and the winter board; the last two only on the winter one
  const THEME_RECTS = [[0, 0, 20, 20], [111, 0, 27, 20], [142, 0, 27, 20], [173, 0, 27, 20]];
  const THEME_RECTS_FROSTY = [...THEME_RECTS, [256, 0, 256, 256], [256, 256, 256, 256]];
  const themeBoard = async (ctx, c, rects) => {
    if (c.width !== 512 || c.height !== 512) { WARN('design: the board image has a new size'); return; }
    const own = await loadOriginal(theme.board);
    for (const [x, y, w, h] of rects) {
      ctx.clearRect(x, y, w, h);
      ctx.drawImage(own, x, y, w, h, x, y, w, h);
    }
  };
  // Quick Play's board is one large drawing: its white frame and black background get the design's colors
  const themeZenith = (ctx, c) => {
    if (c.width < 4083 || c.height < 2179) return; // another picture from the same folder
    const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    // Millions of pixels: the color is worked out once per row
    const paint = ([x, y, rw, rh], [a, b], multiply) => {
      const w = Math.min(rw, c.width - x), h = Math.min(rh, c.height - y);
      if (w <= 0 || h <= 0) return;
      const from = rgb(a), to = rgb(b), data = ctx.getImageData(x, y, w, h), p = data.data;
      for (let row = 0, i = 0; row < h; row++) {
        const [r, g, bl] = from.map((v, n) => v + (to[n] - v) * (row / h));
        const end = i + w * 4;
        if (multiply) for (; i < end; i += 4) { p[i] = p[i] * r / 255; p[i + 1] = p[i + 1] * g / 255; p[i + 2] = p[i + 2] * bl / 255; }
        else for (; i < end; i += 4) { p[i] = r; p[i + 1] = g; p[i + 2] = bl; }
      }
      ctx.putImageData(data, x, y);
    };
    for (const r of BORDER_RECTS_ZENITH) paint(r, theme.frame, true);
    for (const r of BG_RECTS_ZENITH) paint(r, theme.bg, false);
  };

  // Board image: paints the frame areas black and/or changes the background (transparency kept):
  // bgColor '#rrggbb' = one color, otherwise invertRects = inverted
  // design: themes the picture first
  const boardProcessed = (url, blackRects, invertRects, bgRects, bgColor, design) =>
    cached('board|' + (blackRects ? 1 : 0) + (invertRects ? 1 : 0) + '|' + (bgColor || '') + '|' + url, async () => {
      const img = await loadOriginal(url);
      const [c, ctx] = toCanvas(img);
      ctx.drawImage(img, 0, 0);
      if (theme && design) await design(ctx, c);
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

  // >>> garbage colors — the same code is in inject.js and skinlib.js (the game page can't load skinlib.js)
  const GB_TONES = {
    black: { light: [12, 66], dark: [6, 40] },   // TETR.IO black
    gray: { light: [38, 125], dark: [16, 84] },  // the game's normal garbage gray (measured: 34-125 / 7-89)
    red: { light: [34, 205], dark: [18, 125], rgb: [1, 0.2, 0.22] } // deep red, darker than the Z piece
  };
  // Colors for the darkest, middle and brightest part of a block. tone: 'black' | 'gray' | 'red', or '#rrggbb' = the
  // color of the middle. Very dark colors keep a little light, so the block can still be seen on a black board.
  const rampOf = (tone, dark) => {
    if (GB_TONES[tone]) {
      const [a, b] = GB_TONES[tone][dark ? 'dark' : 'light'], rgb = GB_TONES[tone].rgb || [1, 1, 1];
      return [a, (a + b) / 2, b].map((v) => rgb.map((k) => v * k));
    }
    const n = parseInt(String(tone).slice(1), 16) || 0;
    const c = [n >> 16 & 255, n >> 8 & 255, n & 255], m = Math.max(...c), d = dark ? 0.58 : 1;
    const times = (k, min) => c.map((v) => d * (v * k + Math.max(0, min - m * k)));
    const over = m * 1.3 / 255 - 1; // can't get brighter: goes toward white instead
    const top = over > 0 ? c.map((v) => d * (v * 255 / m * (1 - over) + 255 * over)) : times(1.3, 66);
    return [times(0.42, 12), times(1, 30), top];
  };
  // Brightness of the pixels: L per pixel, and map[L] = 0 (darkest) … 1 (brightest). The tones spread the block's own
  // range (3%-97%) evenly; with byMiddle the most usual brightness becomes 0.5, so most of the block gets the color itself.
  const levelsOf = (p, byMiddle) => {
    const L = new Uint8Array(p.length / 4), hist = new Uint32Array(256), map = new Float32Array(256);
    let solid = 0;
    for (let i = 0; i < L.length; i++) {
      L[i] = Math.round(p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114);
      if (p[i * 4 + 3] > 127) { hist[L[i]]++; solid++; }
    }
    const at = (share) => { let v = 0, sum = hist[0]; while (v < 255 && sum < solid * share) sum += hist[++v]; return v; };
    const mid = at(0.5), flat = at(0.97) - at(0.03) < 8, lo = flat ? mid - 4 : at(0.03), hi = flat ? mid + 4 : at(0.97);
    for (let v = 0; v < 256; v++) {
      map[v] = !byMiddle ? Math.max(-0.15, Math.min(1.15, (v - lo) / (hi - lo)))
        : v < mid ? Math.max(0, 0.5 - 0.5 * (mid - v) / Math.max(40, mid - lo)) : Math.min(1, 0.5 + 0.5 * (v - mid) / Math.max(40, hi - mid));
    }
    return { L, map };
  };
  const colorsOf = (map, [lo, mid, hi]) => { // the color for every brightness: 256 × r, g, b
    const lut = new Uint8ClampedArray(768);
    for (let v = 0; v < 256; v++) {
      const f = map[v] * 2, a = f < 1 ? lo : mid, b = f < 1 ? mid : hi;
      for (let k = 0; k < 3; k++) lut[v * 3 + k] = a[k] + (b[k] - a[k]) * (f < 1 ? f : f - 1);
    }
    return lut;
  };
  const paintLevels = (p, { L, map }, ramp) => {
    const lut = colorsOf(map, ramp);
    for (let i = 0; i < L.length; i++) for (let k = 0; k < 3; k++) p[i * 4 + k] = lut[L[i] * 3 + k];
  };
  // Turns a piece cell (default: T, 2nd column 2nd row) into a tone or color while keeping its texture; works with any skin
  const toneCell = (img, tone, dark, cx = 1, cy = 1) => {
    const s = (img.width || img.naturalWidth) / 256 * 48;
    const t = document.createElement('canvas');
    t.width = t.height = Math.round(s);
    const tx = t.getContext('2d', { willReadFrequently: true });
    tx.drawImage(img, cx * s, cy * s, s, s, 0, 0, t.width, t.height);
    const d = tx.getImageData(0, 0, t.width, t.height);
    paintLevels(d.data, levelsOf(d.data, !GB_TONES[tone]), rampOf(tone, dark));
    tx.putImageData(d, 0, 0);
    return t;
  };
  // <<< garbage colors

  // Replaces the garbage (4th column, 2nd row) and dark garbage (5th column, 2nd row) cells on the block sheet.
  // baseUrl: the sheet in use (custom skin or the game's own), origUrl: the game's own sheet.
  // Garbage options made from a source: [source, tone]. 'orig' = the game's own piece, 'base' = the skin in use
  const GB_DERIVED = { 'tetrio-black': ['orig', 'black'], 'tetrio-gray': ['orig', 'gray'], 'tetrio-red': ['orig', 'red'] };
  const garbageSheet = (baseUrl, origUrl) => cached('gb|' + garbage.preset + '|' + (garbage.tone || '') + '|' + origUrl + '|' + baseUrl, async () => {
    const base = await loadOriginal(baseUrl);
    const [c, ctx] = toCanvas(base);
    ctx.drawImage(base, 0, 0);
    let light, dark;
    const der = garbage.preset === 'skin' ? ['base', garbage.tone] : GB_DERIVED[garbage.preset];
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

  // (Every image the page loads comes through here; data: URLs can be megabytes long, so the quick checks come first.)
  const isOurs = (url) => url.length < 2048 && url.includes('/res/') && (RE.test(url) || RE_BG.test(url) || RE_GRID.test(url) ||
    RE_BOARD_GENERIC.test(url) || RE_BOARD_FROSTY.test(url) || RE_BOARD_ZENITH.test(url) || RE_QUEUE.test(url) || RE_SNOWCAPS.test(url));

  // returns a string (now), Promise<string> (shortly) or null (leave it alone)
  const replacementFor = (url) => {
    if (RE_BG.test(url)) return bg && bg.url ? bg.url : null;
    if (RE_QUEUE.test(url)) return theme ? themeQueue(url) : null;
    if (RE_SNOWCAPS.test(url)) return theme ? noSnow(url) : null;
    const inv = !!(board && board.invert);
    if (RE_GRID.test(url)) {
      const k = board && typeof board.gridAlpha === 'number' ? board.gridAlpha : 1;
      const g = board && board.grid && (board.grid.sheet || board.grid.cell || board.grid.color) ? board.grid : null;
      return k < 0.999 || inv || g ? gridProcessed(url, Math.max(0, Math.min(1, k)), inv, g) : null;
    }
    const black = !!(board && board.blackBorder);
    const bgColor = board && board.bgColor;
    if (RE_BOARD_GENERIC.test(url)) {
      return theme || black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_GENERIC, inv && BG_RECTS_GENERIC, BG_RECTS_GENERIC, bgColor, (x, c) => themeBoard(x, c, THEME_RECTS)) : null;
    }
    if (RE_BOARD_FROSTY.test(url)) {
      return theme || black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_FROSTY, inv && BG_RECTS_FROSTY, BG_RECTS_FROSTY, bgColor, (x, c) => themeBoard(x, c, THEME_RECTS_FROSTY)) : null;
    }
    if (RE_BOARD_ZENITH.test(url)) {
      return theme || black || inv || bgColor
        ? boardProcessed(url, black && BORDER_RECTS_ZENITH, inv && BG_RECTS_ZENITH, BG_RECTS_ZENITH, bgColor, themeZenith) : null;
    }
    const m = RE.exec(url);
    if (!m) return null;
    const type = sheetType(m[2]);
    const part = skin && skin[m[1]];
    const own = part && part.type === type ? (m[3] ? (part.uhd || part.hd) : (part.hd || part.uhd)) : null;
    if (garbage && m[1] === 'minos' && type === 'tetrio') return garbageSheet(own || url, url);
    return own;
  };

  // Which features a replaced image belongs to (a block sheet can carry a skin, garbage blocks or both)
  const featuresOf = (url) => {
    if (RE_BG.test(url)) return ['bg'];
    if (RE_QUEUE.test(url) || RE_SNOWCAPS.test(url)) return ['theme'];
    const m = RE.exec(url);
    if (!m) return theme && !RE_GRID.test(url) ? ['board', 'theme'] : ['board'];
    if (m[1] === 'ghost') return ['ghost'];
    const type = sheetType(m[2]);
    const out = [];
    if (skin && skin.minos && skin.minos.type === type) out.push('skin');
    if (garbage && type === 'tetrio') out.push('garbage');
    return out;
  };
  const countImage = (url) => {
    stats.images++;
    for (const k of featuresOf(url)) stats.img[k]++;
  };

  // ================================================================ live background
  // The animated scenes of livebg.js (TSkinLive) as the game's background. The game gets a plain dark picture of the same size;
  // when PIXI sends that picture to the graphics card, we draw the next frame and hand over our canvas instead. So the game's own
  // sprites, fades and sizes stay as they are, and nothing is drawn while no background is on the screen.
  // Hits: the game's sound class is told which sound to play for which board. We only listen to your own board's.
  let LIVE_LIB = window.TSkinLive;
  try { delete window.TSkinLive; } catch (_) { /* ignore */ }
  const LIVE_IDLE = 500; // ms without an upload: no background is being drawn
  let live = null;       // { scene, canvas, blank: data URL, items, fps, … } while a live background is on

  // PIXI's object for an <img> can't be reached from the image. Right after setting its src, PIXI writes "preserveBitmap" on that
  // object: we listen for it during this one task only. done(resource), or done(null) if the image isn't PIXI's.
  // Changing Object.prototype makes the browser throw away what it learned about the game's code (a few ms of slower frames), and
  // a new background can come in the middle of a match: after the first one, only PIXI's own class is listened to, for good.
  const resWaiting = new Map();
  let resClass = null;
  const resTrap = {
    configurable: true,
    enumerable: false,
    get() { return undefined; },
    set(v) {
      try {
        Object.defineProperty(this, 'preserveBitmap', { value: v, writable: true, configurable: true, enumerable: true });
      } catch (_) { return; }
      const f = resWaiting.get(this.source);
      if (!f) return;
      resWaiting.set(this.source, null);
      f(this);
    }
  };
  const keepResClass = (res) => {
    const p = Object.getPrototypeOf(res);
    if (resClass || !p || p === Object.prototype || Object.prototype.hasOwnProperty.call(p, 'preserveBitmap')) return;
    Object.defineProperty(p, 'preserveBitmap', resTrap);
    resClass = p;
  };
  const watchResource = (img, done) => {
    resWaiting.set(img, done);
    if (resWaiting.size > 1) return;
    const wide = !resClass;
    if (wide) Object.defineProperty(Object.prototype, 'preserveBitmap', resTrap);
    queueMicrotask(() => {
      if (wide) delete Object.prototype.preserveBitmap;
      const left = [...resWaiting.values()];
      resWaiting.clear();
      for (const f of left) if (f) f(null);
    });
  };

  const markLive = (L) => {
    for (const it of L.items) {
      if (it.bt.destroyed) L.items.delete(it);
      else it.bt.dirtyId++; // PIXI uploads it again the next time it draws it (update() would also recompute every sprite)
    }
  };
  const liveLoop = (t) => {
    const L = live;
    if (!L) return;
    L.running = false;
    try {
      if (performance.now() - L.used > LIVE_IDLE) { L.fresh = false; markLive(L); return; } // the next upload starts it again
      L.running = true;
      requestAnimationFrame(liveLoop);
      if (document.hidden) { L.seenAt = 0; return; }
      if (L.steps < 3) easeLive(L, t);
      const iv = 1000 / L.fps;
      const r = L.scene.rate ? L.scene.rate() : 0;
      if (r > L.fps * 0.75 && r < L.fps * 1.15) {
        // a video about as fast as the scene: draw when its next frame is there. By the clock, one in six was missed
        if (L.scene.waiting() ? t < L.next - iv * 0.5 : t < L.next + iv * 0.5) return;
        L.next = t + iv;
      } else {
        if (t < L.next - iv * 0.25) return;
        L.next = t - L.next > iv ? t + iv : L.next + iv; // the target moves by whole intervals, so the average stays exact
      }
      L.fresh = false;
      markLive(L);
    } catch (e) { failLive(e); }
  };
  // Too much for this computer? The game's frame rate goes first: the scene gets a smaller canvas (twice at most), then 30
  // frames a second. Only downwards, so it can't swing back and forth. A stretch of 2 s is bad when many of the page's frames
  // come late and the scene costs something worth saving, or when the scene alone needs more than half a frame; three bad ones
  // in a row make one step. Late is measured against the best stretch so far: a frame limit or a slow screen isn't "late".
  const easeLive = (L, t) => {
    const d = t - L.seenAt;
    L.seenAt = t;
    if (d <= 0 || d > 250) { L.n = L.late = L.sum = 0; return; } // a pause, not a slow stretch
    L.n++;
    L.sum += d;
    if (d > L.best * 1.6 + 2) L.late++;
    if (L.sum < 2000) return;
    const mean = L.sum / L.n, late = L.late / L.n, cost = L.scene.cost ? L.scene.cost() : 0;
    L.n = L.late = L.sum = 0;
    if (mean < L.best) L.best = mean;
    if (L.rest > 0) { L.rest--; return; } // the game is loading, or the last step has just been made
    L.bad = (late > 0.2 && (!cost || cost > 1.5)) || cost > 8 ? L.bad + 1 : 0;
    if (L.bad < 3) return;
    L.bad = 0;
    L.rest = 2;
    L.stats.steps = ++L.steps;
    if (L.steps < 3) L.scale *= 0.75; else L.fps = Math.min(L.fps, 30);
    LOG('live background made lighter, step', L.steps);
  };
  // False: the scene isn't built yet, the plain dark picture stays
  const drawLive = (L) => {
    if (!L.ready) return false;
    const w = Math.round(L.w * L.scale / 2) * 2;
    if (L.canvas.width !== w) { L.canvas.width = w; L.canvas.height = Math.round(L.h * L.scale / 2) * 2; }
    if (L.chained) try { readChain(L.scene); } catch (e) { L.chained = false; WARN('live background, B2B:', e); }
    L.scene.frame((performance.now() - L.t0) / 1000);
    L.fresh = true;
    L.stats.frames++;
    return true;
  };
  // The scene is built in the background while the game loads. Asked here and not when a background is drawn, so that the
  // rest of the work (and the slow first frame) is done as soon as possible and not in a match.
  const warmLive = (L) => {
    if (live !== L) return;
    try {
      if (L.scene.frame(0) !== false) { L.ready = true; L.stats.readyMs = Math.round(performance.now() - L.t0); markLive(L); return; }
      const st = L.scene.state ? L.scene.state() : 'wait';
      if (st !== 'wait' || performance.now() - L.t0 > 30000) throw new Error('the scene could not be built (' + st + ')');
      setTimeout(warmLive, 40, L);
    } catch (e) { failLive(e); }
  };
  const stopLive = () => {
    const L = live;
    if (!L) return null;
    live = null;
    if (L.canvas.removeEventListener) L.canvas.removeEventListener('webglcontextlost', L.onLost);
    try { L.scene.destroy(); } catch (_) { /* ignore */ }
    return L;
  };
  // Something went wrong while it ran: every background in use gets its still picture (yours, or the game's own)
  const failLive = (e) => {
    const L = stopLive();
    if (!L) return;
    WARN('live background stopped:', e);
    L.stats.failed = true;
    L.dead = true;
    for (const it of L.items) stillLive(L, it);
    L.items.clear();
  };
  const stillLive = (L, it) => {
    loadOriginal((bg && bg.url) || it.url).then((img) => {
      const c = document.createElement('canvas'), w = c.width = L.w, h = c.height = L.h;
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      c.getContext('2d').drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      it.still = c;
      if (it.bt && !it.bt.destroyed) it.bt.dirtyId++;
    }).catch((err) => WARN(err));
  };

  // From now on this PIXI picture shows our canvas
  const takeOver = (res, url) => {
    const L = live, base = Object.getPrototypeOf(Object.getPrototypeOf(res)).upload; // BaseImageResource: takes the source to upload
    if (!L || typeof base !== 'function' || base.length < 4) return false;
    const it = { url, bt: null, still: null, width: 0 };
    keepResClass(res);
    queueMicrotask(() => { res.createBitmap = false; }); // written right after this; the plain picture needs no bitmap
    res.upload = function (renderer, bt, glTexture) {
      if (it.bt !== bt) {
        it.bt = bt;
        bt.mipmap = 0;
        L.fresh = false; // draw for it now: the canvas may be empty since the last task
        if (live === L) L.items.add(it); else if (!it.still) stillLive(L, it);
      }
      if (live === L) {
        try {
          if (!L.fresh && !drawLive(L)) { // drawn in the same task as the upload: the canvas doesn't have to keep its picture
            it.width = this.source.width;
            return base.call(this, renderer, bt, glTexture, this.source);
          }
          L.used = performance.now();
          if (!L.running) { L.running = true; L.next = L.used; requestAnimationFrame(liveLoop); }
        } catch (e) { failLive(e); }
      }
      const pic = it.still || (live === L ? L.canvas : null);
      // It stopped and the still picture isn't loaded yet: keep the last frame. A texture that never had one gets the plain
      // picture; from our dead canvas the graphics card would take nothing, and later refuse the still picture too (black).
      if (!pic && glTexture.width > 0) return true;
      const src = pic || this.source;
      if (it.width !== src.width) { it.width = src.width; glTexture.width = -1; } // another size: PIXI has to make the texture anew
      return base.call(this, renderer, bt, glTexture, src);
    };
    return true;
  };
  // An image of the game's background gets the live one. res: known already (the settings came later), otherwise caught now
  const assignLive = (img, url, res) => {
    const still = () => {
      if (bg && bg.url) countImage(url);
      desc.set.call(img, (bg && bg.url) || url);
    };
    const got = (r) => {
      let ok = false;
      try { ok = !!r && takeOver(r, url); } catch (e) { WARN('live background:', e); }
      if (ok) countImage(url);
      else if (r) { WARN('live background: the game\'s pictures work differently now'); queueMicrotask(still); } else still();
    };
    if (res === undefined) watchResource(img, got);
    desc.set.call(img, live.blank);
    if (res !== undefined) got(res);
  };

  const installLive = (opts) => {
    const st = stats.live = { frames: 0, hits: 0, steps: 0, readyMs: null, failed: true }; // failed until it works
    if (!LIVE_LIB) { WARN('live background: its file is missing'); return; }
    const [w, h, fps] = LIVE_LIB.SIZE[opts.quality] || LIVE_LIB.SIZE.normal;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const scene = LIVE_LIB.create(canvas, opts.id, { ...opts, async: true, fade: true, timed: true });
    LIVE_LIB = null;
    if (!scene) { WARN('live background: WebGL is not available'); return; }
    try {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#05060a';
      ctx.fillRect(0, 0, w, h);
      live = {
        scene, canvas, chained: !!(scene.chained && opts.react), blank: c.toDataURL('image/png'), fps, stats: st, items: new Set(), t0: performance.now(),
        w, h, scale: 1, steps: 0, rest: 5, bad: 0, best: 1000, n: 0, late: 0, sum: 0, seenAt: 0, // easeLive
        used: 0, next: 0, running: false, fresh: false, ready: false, onLost: () => failLive(new Error('the graphics card let go of it'))
      };
    } catch (e) { try { scene.destroy(); } catch (_) { /* ignore */ } throw e; }
    if (canvas.addEventListener) canvas.addEventListener('webglcontextlost', live.onLost);
    st.failed = false;
    warmLive(live);
    if (live && opts.react) installHits(opts);
    if (live && opts.video) { // the still picture is there already; the video follows when its file has been read
      const { id, type } = opts.video;
      requestMusic(id).then((bytes) => {
        musicBytes.delete(id); // the scene keeps it
        if (!bytes) { WARN('live background: the video file is missing, showing its still picture'); return; }
        if (live && live.scene === scene) scene.set({ video: { bytes, type } });
      }).catch((err) => WARN('live background video:', err));
    }
  };

  // sound name -> what the background does: [kind, power, kind, power]
  const SIZES = { small: 0.35, medium: 0.65, large: 1 };
  const liveHits = new Map([
    ['clearline', ['line', 0.35]], ['clearquad', ['clear', 0.6, 'line', 1]], ['clearspin', ['clear', 0.7, 'line', 0.65]],
    ['clearbtb', ['clear', 0.85, 'line', 0.65]], ['allclear', ['out', 1, 'clear', 1, 'all', 1]]
  ]);
  for (const [s, v] of Object.entries(SIZES)) {
    liveHits.set('garbage_out_' + s, ['out', v]);
    liveHits.set('garbage_in_' + s, ['in', v * 0.2]); // only on its way: a faint sign
    liveHits.set('damage_' + s, ['in', v]);
    liveHits.set('damage_' + s + '_snowy', ['in', v]);
  }
  for (let n = 1; n <= 16; n++) {
    liveHits.set('combo_' + n, ['clear', 0.15 + n * 0.04]);
    liveHits.set('combo_' + n + '_power', ['clear', Math.min(1, 0.4 + n * 0.05)]);
  }
  const hitTimes = new Map();
  const liveHit = (name) => {
    const h = liveHits.get(name);
    if (!h || !live) return;
    const now = performance.now(), last = hitTimes.get(name);
    if (last !== undefined && now - last < 30) return;
    hitTimes.set(name, now);
    live.stats.hits++;
    for (let i = 0; i < h.length; i += 2) live.scene.hit(h[i], h[i + 1]);
  };
  // ---- B2B chain ----
  // For scenes that show it. The count is the one the game writes beside the board (stats.btb - 1). Whose: your own game while
  // you play; otherwise the one you watch in full size (two side by side: the longer chain).
  let ownBoard = null, chainNow = 0;
  const seenBoards = new Map(); // board -> { n, lines }
  const overBoard = (g) => !g.gsm || !g.gsm.stats || g.gsm.destroyed || !!(g.lm && g.lm.H && g.lm.H.stopgame);
  const noteBoard = (g) => {
    if (ownBoard === g || seenBoards.has(g)) return;
    const own = g.iom.IsLocal();
    if (!own && !(g.hm && g.hm.IsFullMode())) return;
    if (overBoard(g)) return;
    if (own) { ownBoard = g; seenBoards.clear(); } else if (ownBoard) return;
    seenBoards.set(g, { n: 0, lines: 0 });
  };
  const readChain = (scene) => {
    if (!seenBoards.size) { if (chainNow) scene.chain(chainNow = 0, false); return; }
    let n = 0, broke = 0;
    for (const [g, was] of seenBoards) {
      if (overBoard(g) || (g !== ownBoard && !g.hm.IsFullMode())) { seenBoards.delete(g); if (g === ownBoard) ownBoard = null; continue; }
      const s = g.gsm.stats, now = Math.max(0, (Number(s.btb) || 0) - 1), lines = Number(s.lines) || 0;
      if (!s.btb && was.n && lines > was.lines) broke = Math.max(broke, was.n); // lost to a plain line clear, not by a retry or undo
      was.n = now;
      was.lines = lines;
      if (now > n) n = now;
    }
    if (n === chainNow) return;
    const mine = broke > 0 && broke >= chainNow;
    chainNow = n;
    scene.chain(n, mine);
  };
  // Every board has an object with Play(name, …), written once as "game.sfx = …": from the first one we get its class.
  // Listening there and not to the sounds themselves tells boards apart (IsLocal = played on this keyboard), and it also works
  // with sounds that are muted or replaced.
  const patchSfxProto = (o) => {
    const p = o && typeof o === 'object' && o.self && o.self.iom && typeof o.self.iom.IsLocal === 'function' ? Object.getPrototypeOf(o) : null;
    if (!p || p === Object.prototype || typeof p.Play !== 'function') return false;
    const play = p.Play;
    p.Play = function (name) {
      try {
        if (live && live.chained) noteBoard(this.self);
        if (live && liveHits.has(name) && this.self.iom.IsLocal() && this.self.lm.H.soundSkipRate !== 0) liveHit(name);
      } catch (e) {
        if (!live || !live.hitError) { if (live) live.hitError = true; WARN('live background, hits:', e); }
      }
      return play.apply(this, arguments);
    };
    return true;
  };
  const installHits = (opts) => {
    // the stack is high: a sound at the start and a siren every 1-2 s while it lasts; hyperalert = about to top out
    if (opts.reactDanger) for (const n of ['damage_alert', 'warning', 'hyperalert']) liveHits.set(n, ['danger', 1]);
    if (opts.reactDrop) liveHits.set('harddrop', ['drop', 0.6]);
    Object.defineProperty(Object.prototype, 'sfx', {
      configurable: true,
      enumerable: false,
      get() { return undefined; },
      set(v) {
        try {
          Object.defineProperty(this, 'sfx', { value: v, writable: true, configurable: true, enumerable: true });
        } catch (_) { return; }
        try { if (patchSfxProto(v)) delete Object.prototype.sfx; } catch (e) { WARN('live background, hits:', e); }
      }
    });
  };

  const assign = (img, url, res) => {
    if (live && RE_BG.test(url)) return assignLive(img, url, res);
    let rep = null;
    try { rep = replacementFor(url); } catch (e) { WARN('could not replace an image:', e); rep = null; }
    if (rep && typeof rep.then !== 'function') countImage(url);
    if (rep && typeof rep.then === 'function') {
      rep.then((r) => { if (r) countImage(url); desc.set.call(img, r || url); }, (e) => {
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
          const wait = [this, url, null]; // settings haven't arrived yet: wait a little
          pending.push(wait);
          if (LIVE_LIB && RE_BG.test(url)) watchResource(this, (r) => { wait[2] = r; }); // can only be caught now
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

  // ---- Garbage color by height (gbFade)
  // Every frame, just before a board's "stack" layer is drawn, we read how high each garbage block sits and give it the
  // texture for that row. So the color follows the block when garbage pushes it up or cleared lines let it down.
  const isGb = (mino) => mino === 'gb' || mino === 'gbd';
  const fades = (mino) => isGb(mino) || !!(mino && board && board.stack && board.stack.asGarbage);

  // A block (its pixels, w × h) in every color on one new sheet, with 1 px more on every side so no line shows when it is scaled
  const fadeSheet = (p, w, h, dark) => {
    const { L, map } = levelsOf(p, true);
    const cols = Math.ceil(Math.sqrt(gbFade.length)), step = Math.max(w, h) + 2;
    const sheet = document.createElement('canvas');
    const size = sheet.width = sheet.height = 2 ** Math.ceil(Math.log2(cols * step));
    const ctx = sheet.getContext('2d'), out = ctx.createImageData(size, size), q = out.data;
    const at = gbFade.map((color, i) => {
      const lut = colorsOf(map, rampOf(color, dark)), x0 = i % cols * step, y0 = Math.floor(i / cols) * step;
      for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) {
        const from = Math.min(h - 1, Math.max(0, y - 1)) * w + Math.min(w - 1, Math.max(0, x - 1));
        const to = ((y0 + y) * size + x0 + x) * 4, c = L[from] * 3;
        q[to] = lut[c]; q[to + 1] = lut[c + 1]; q[to + 2] = lut[c + 2]; q[to + 3] = p[from * 4 + 3];
      }
      return [x0 + 1, y0 + 1];
    });
    ctx.putImageData(out, 0, 0);
    return { sheet, at };
  };

  // Its textures, from the bottom row up
  const buildFade = (tex, dark) => {
    const bt = tex.baseTexture, f = tex.frame, res = bt.resolution || 1;
    const w = Math.round(f.width * res), h = Math.round(f.height * res);
    const tile = document.createElement('canvas');
    tile.width = w;
    tile.height = h;
    const tx = tile.getContext('2d', { willReadFrequently: true });
    let d;
    try {
      tx.drawImage(bt.resource.source, f.x * res, f.y * res, w, h, 0, 0, w, h);
      d = tx.getImageData(0, 0, w, h);
    } catch (e) { // the picture can't be read: a plain block with a thin edge
      WARN('garbage colors: plain blocks,', e);
      const e1 = Math.max(1, Math.round(w / 23));
      tx.fillStyle = '#aaa';
      tx.fillRect(0, 0, w, h);
      tx.fillStyle = '#777';
      tx.fillRect(e1, e1, w - 2 * e1, h - 2 * e1);
      d = tx.getImageData(0, 0, w, h);
    }
    const { sheet, at } = fadeSheet(d.data, w, h, dark);
    const base = new bt.constructor(sheet, { resolution: res, scaleMode: bt.scaleMode, mipmap: bt.mipmap });
    return at.map(([x, y]) => {
      const t = new tex.constructor(base, new f.constructor(x / res, y / res, f.width, f.height), tex.orig, tex.trim);
      fadeSource.set(t, tex);
      return t;
    });
  };
  const fadeSource = new WeakMap(); // one of our textures -> the game's texture it was made from
  const fadeSheets = new WeakMap(); // BaseTexture -> Map: frame -> textures
  const fadeTextures = (tex, dark) => {
    const bt = tex.baseTexture, f = tex.frame;
    if (!bt || bt.valid === false || !f || !(f.width > 1) || tex.rotate) return null;
    if (!fadeSheets.has(bt)) fadeSheets.set(bt, new Map());
    const made = fadeSheets.get(bt), key = [f.x, f.y, f.width, f.height, dark].join();
    if (!made.has(key)) made.set(key, buildFade(tex, dark));
    return made.get(key);
  };

  // This runs for every board in every frame, so it creates no objects: these lists are used again and again.
  // Puts v into a sorted list of n numbers; returns the new n
  const insert = (list, n, v, once) => {
    let i = n;
    while (i > 0 && list[i - 1] > v) i--;
    if (once && i > 0 && list[i - 1] === v) return n;
    for (let k = n; k > i; k--) list[k] = list[k - 1];
    list[i] = v;
    return n + 1;
  };
  const rowYs = [], rowGaps = [], fadeBlocks = [];
  // Distance between two rows: the usual gap between the heights in use (the first n of rowYs), about one block
  const rowStep = (n, block) => {
    let gaps = 0;
    for (let i = 1; i < n; i++) {
      const g = rowYs[i] - rowYs[i - 1];
      if (g > block * 0.7 && g < block * 1.4) gaps = insert(rowGaps, gaps, g, false);
    }
    return gaps ? rowGaps[gaps >> 1] : block;
  };

  const fadeState = new WeakMap(); // sprite -> { from: the game's texture, set: ours, row }
  // seen: what the layer looked like after the last time (watchLayer). Most frames nothing has moved: then it ends here.
  const unchanged = (kids, seen) => {
    const n = kids.length, { sprites, ys, textures, tags } = seen;
    if (n !== seen.n) return false;
    for (let i = 0; i < n; i++) {
      const s = kids[i];
      if (s !== sprites[i] || s.y !== ys[i] || s.texture !== textures[i] || s.__mino !== tags[i]) return false;
    }
    return !seen.first || seen.first.height === seen.height;
  };
  const paintFade = (layer, seen) => {
    const kids = layer.children;
    if (unchanged(kids, seen)) return;
    seen.n = -1;
    let count = 0, rows = 0, done = true;
    let bottom = -Infinity; // the lowest block is in the bottom row: garbage always comes in there
    for (let i = 0; i < kids.length; i++) {
      const s = kids[i];
      if (!s.__mino || !s.texture || isSnowcap(s)) continue;
      const y = s.y;
      rows = insert(rowYs, rows, Math.round(y * 100) / 100, true);
      if (y > bottom) bottom = y;
      if (fades(s.__mino)) fadeBlocks[count++] = s;
    }
    seen.first = count ? fadeBlocks[0] : null;
    seen.height = count ? seen.first.height : 0;
    const step = count ? rowStep(rows, seen.height) : 0;
    for (let i = 0; i < count; i++) {
      const s = fadeBlocks[i];
      fadeBlocks[i] = null; // don't keep blocks of finished matches in memory
      if (!(step > 0)) continue;
      const row = Math.min(gbFade.length - 1, Math.max(0, Math.round((bottom - s.y) / step)));
      let st = fadeState.get(s);
      if (!st) fadeState.set(s, st = { from: null, set: null, row: -1 });
      const now = s.texture;
      if (now !== st.set) { st.from = fadeSource.get(now) || now; st.row = -1; } // new, or changed by the game
      if (st.row === row) continue;
      const all = fadeTextures(st.from, s.__mino === 'gbd');
      if (!all) { done = false; continue; } // the picture isn't loaded yet: look again in the next frame
      st.row = row;
      st.set = s.texture = all[row];
      stats.fade++;
    }
    if (!done) return;
    const n = kids.length, { sprites, ys, textures, tags } = seen;
    sprites.length = ys.length = textures.length = tags.length = n;
    for (let i = 0; i < n; i++) { const s = kids[i]; sprites[i] = s; ys[i] = s.y; textures[i] = s.texture; tags[i] = s.__mino; }
    if (count) seen.height = seen.first.height;
    seen.n = n;
  };

  // The layer is known once the game has added the block to it, right after tagging it
  const fadeLayers = new WeakSet();
  const watchLayer = (sprite, tries) => {
    const layer = sprite.parent;
    if (!layer) {
      if (tries) requestAnimationFrame(() => watchLayer(sprite, tries - 1));
      return;
    }
    const update = layer.updateTransform;
    if (fadeLayers.has(layer) || typeof update !== 'function') return;
    fadeLayers.add(layer);
    const seen = { n: -1, first: null, height: 0, sprites: [], ys: [], textures: [], tags: [] };
    layer.updateTransform = function () {
      try {
        paintFade(this, seen);
      } catch (e) {
        this.updateTransform = update; // leave this board alone
        WARN('garbage color by height:', e);
      }
      return update.call(this);
    };
  };

  const recolor = (sprite, mino) => {
    if (!sprite || !mino || isSnowcap(sprite)) return;
    if (gbFade && fades(mino)) queueMicrotask(() => watchLayer(sprite, 5));
    if (!board || !board.stack) return;
    const st = board.stack;
    const isGarbage = isGb(mino);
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
    if (isGarbage && (st.keepGarbage || gbFade)) return;
    const t = stackTextureFor(sprite);
    if (t) {
      sprite.texture = t;
      sprite.tint = 0xffffff;
      stats.stackRecolored++;
    }
  };

  // This hook is only installed while "single-color pieces", "look like garbage" or the garbage color by height is on; when off the game is not touched at all.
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

  // Only installed while "invert colors" or the game translation is on.
  let invertText = false;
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
            if (hud && !hudPatched) hudPatched = patchHudProto(this);
            if (!invertText) {
              if (hudPatched) delete Object.prototype._options; // the class is known now
              return;
            }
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

  // ================================================================ text inside a match in another language
  // Labels such as ATTACK or PIECES are drawn by the game's text class from a picture of letters (a distance field font).
  // When it lays out a text we hand it the translation for that moment only; the game's own value stays English.
  // The words come from gamelang.js. Letters the game's picture doesn't have go onto a second picture of ours, under
  // private code points, so none of the game's own letters or icons change.
  let hud = null; // Map: English -> translation
  let hudLang = '';
  let hudPatched = false;
  const hudMissed = new Set();
  const hudShown = new Set(); // WeakRefs of texts with words in them, to redraw them when the language changes
  const hudFonts = new WeakMap(); // font -> our second picture

  // A player can be called COMBO or WINNER, and names in a match are drawn by the same class. A single word that is
  // also the name of a player shown on the page stays as it is (the page is asked at most once a second).
  const NAMES_AT = '.usernamelike,[data-username],[class*="_username"],[id*="username"]:not([id^="config"]),.leagueplayer_name,' +
    '#pair_name_p1,#pair_name_p2,#scoreslide_leader_name,.multilog_player';
  // Looking for the names goes through the whole page. Only the very first time is it done on the spot; later the list is
  // renewed while the game is idle, and if a label turns out to be a name (or no longer one) the texts are drawn again.
  let names = new Set(), namesAt = -1e9, namesAsked = false;
  const whenIdle = (f, timeout) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout }) : setTimeout(f, 50));
  const readNames = () => {
    const old = names, first = namesAt < 0;
    namesAt = performance.now();
    names = new Set();
    for (const el of document.querySelectorAll(NAMES_AT)) {
      for (const s of [el.textContent, el.getAttribute('data-username')]) if (s && s.length < 60) names.add(s.trim().toUpperCase());
    }
    if (!hud || first) return;
    for (const [a, b] of [[old, names], [names, old]]) for (const n of a) if (!b.has(n) && hud.has(n)) { redrawHud(); return; }
  };
  const isPlayerName = (k) => {
    if (!/^[A-Z0-9_-]{3,16}$/.test(k)) return false;
    if (namesAt < 0) readNames();
    else if (!namesAsked && performance.now() - namesAt > 1000) {
      namesAsked = true;
      whenIdle(() => { namesAsked = false; try { readNames(); } catch (e) { WARN('could not read the names:', e); } }, 1000);
    }
    return names.has(k);
  };

  const WORDY = /[A-Z]{2}/i;
  const hudMemo = new Map(); // text -> { k, t: translation or null, word: is the whole text one label? }
  const hudLook = (text) => {
    let r = hudMemo.get(text);
    if (r) return r;
    const k = text.replace(/\s+/g, ' ').trim().toUpperCase();
    let t = hud.get(k);
    const word = t != null;
    if (!word) {
      const nums = k.match(/\d[\d.,]*\d|\d/g);
      const p = nums && hud.get(k.replace(/\d[\d.,]*\d|\d/g, '#'));
      if (p) t = p.replace(/#/g, () => nums.shift());
    }
    r = { k, t: t == null ? null : /^\s*/.exec(text)[0] + t + /\s*$/.exec(text)[0], word };
    if (hudMemo.size >= 500) hudMemo.clear();
    hudMemo.set(text, r);
    return r;
  };
  const hudTr = (text) => {
    if (!hud || text.length > 80) return null; // only called with text that has a word in it (WORDY)
    const { k, t, word } = hudLook(text);
    if (t != null) return word && isPlayerName(k) ? null : t;
    if (hudMissed.size < 300 && !hudMissed.has(k) && /[A-Z]{3}/.test(k) && !isPlayerName(k)) hudMissed.add(k.replace(/\d[\d.,]*/g, '#'));
    return null;
  };

  const CELL_W = 64, CELL_H = 72, UP = 3; // cell size at the game's font size; drawn 3x larger first
  const IN_W = CELL_W * UP, IN_H = CELL_H * UP;
  // Distance (px of the large drawing) from the middle of each cell pixel to the nearest pixel where px's alpha is over 127
  // (or not over it, with ink = false). Felzenszwalb & Huttenlocher; only the rows that are used are finished.
  let edt = null; // working memory, made once
  const distances = (px, ink, out) => {
    const INF = 1e9, n = Math.max(IN_W, IN_H);
    if (!edt) edt = { g: new Float64Array(IN_W * IN_H), f: new Float64Array(n), d: new Float64Array(n), v: new Int32Array(n), z: new Float64Array(n + 1) };
    const { g, f, d, v, z } = edt;
    for (let i = 0; i < g.length; i++) g[i] = px[i * 4 + 3] > 127 === ink ? 0 : INF;
    const line = (start, step, len) => {
      for (let i = 0; i < len; i++) f[i] = g[start + i * step];
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < len; q++) {
        let s;
        do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1);
        v[++k] = q; z[k] = s; z[k + 1] = INF;
      }
      for (let q = 0, j = 0; q < len; q++) { while (z[j + 1] < q) j++; d[q] = (q - v[j]) * (q - v[j]) + f[v[j]]; }
    };
    for (let x = 0; x < IN_W; x++) { line(x, IN_W, IN_H); for (let y = 0; y < IN_H; y++) g[x + y * IN_W] = d[y]; }
    for (let cy = 0; cy < CELL_H; cy++) {
      line((cy * UP + 1) * IN_W, 1, IN_W);
      for (let cx = 0; cx < CELL_W; cx++) out[cy * CELL_W + cx] = Math.sqrt(d[cx * UP + 1]);
    }
    return out;
  };

  const CAP = 40, TOP = 18;                             // capital height in the game's font; room above it for accents
  const SYSTEM = '"Bahnschrift","DIN Alternate","Segoe UI",Arial,sans-serif';
  const ASIAN = {
    zh: '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif',
    ja: '"Yu Gothic UI","Hiragino Sans","Meiryo","Noto Sans CJK JP",sans-serif',
    ko: '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif'
  };
  const letterKey = (ch) => (ch.charCodeAt(0) > 0x2000 ? hudLang + ch : ch); // the same sign can look different per language

  const hudSheet = (font) => {
    let s = hudFonts.get(font);
    if (s !== undefined) return s;
    s = null;
    try {
      const { chars, pages } = font.fontData;
      const tex = [...font.fontTextures.values()][0];
      if (font.type === 'sdf' && chars.get('A') && chars.get('Z') && font.fontTextures.has('p0.sdf.master') && !pages.has(1)) {
        const work = document.createElement('canvas');
        work.width = CELL_W * UP; work.height = CELL_H * UP;
        // The game computes positions from its own picture's size, so ours must be as large; more are added when full
        const { scaleW, scaleH } = font.fontData.common;
        const cols = Math.floor(scaleW / CELL_W), rows = Math.floor(scaleH / CELL_H);
        const addSheet = (no) => {
          const canvas = document.createElement('canvas');
          canvas.width = scaleW; canvas.height = scaleH;
          const b = tex.baseTexture;
          const base = new b.constructor(canvas, { mipmap: b.mipmap, scaleMode: b.scaleMode, wrapMode: b.wrapMode, alphaMode: b.alphaMode });
          pages.set(no, { id: no, file: 'tskin' + no });
          font.fontTextures.set(`p${no}.sdf.master`, new tex.constructor(base));
          return { base, ctx: canvas.getContext('2d'), fresh: false };
        };
        s = { chars, cols, rows, addSheet, sheets: [], work: work.getContext('2d', { willReadFrequently: true }), codes: new Map(), spread: font.sdfSpread || 3.5 };
      }
    } catch (e) { WARN('game font not recognized:', e); }
    hudFonts.set(font, s);
    return s;
  };

  // Draws one letter; returns [left edge, advance] in font pixels
  const drawLetter = (c, ch, s) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, CELL_W * UP, CELL_H * UP);
    c.setTransform(UP, 0, 0, UP, 0, 0);
    c.fillStyle = c.strokeStyle = '#fff';
    const baseline = TOP + CAP, X = 8;
    const [letter, mark] = ch.normalize('NFD');
    const own = mark && /[A-Z]/.test(letter) && s.chars.get(letter);
    if (own && document.fonts.check('40px HUN')) { // the game's letter with our accent on it
      c.font = '100px HUN';
      const size = 100 * CAP / c.measureText('H').actualBoundingBoxAscent;
      c.font = size + 'px HUN';
      const m = c.measureText(letter);
      c.fillText(letter, X + m.actualBoundingBoxLeft, baseline);
      const mid = X + (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 2, up = TOP - 5;
      c.lineWidth = 6;
      if (mark === '\u0307') c.fillRect(mid - 3.5, up - 7, 7, 7);
      else if (mark === '\u0308') { c.fillRect(mid - 10, up - 7, 7, 7); c.fillRect(mid + 3, up - 7, 7, 7); }
      else if (mark === '\u0306') { c.beginPath(); c.arc(mid, up - 8, 8, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
      else if (mark === '\u0327') { c.fillRect(mid - 3, baseline - 1, 6, 5); c.fillRect(mid - 3, baseline + 3, 8, 7); }
      return [own.xoffset + 4 - X, own.xadvance];
    }
    if (/[\u0400-\u052f\u00c0-\u017f]/.test(ch)) {
      c.font = `400 100px ${SYSTEM}`;
      const size = 100 * CAP / c.measureText('H').actualBoundingBoxAscent;
      c.font = `400 ${Math.min(size, 58)}px ${SYSTEM}`;
      const w = c.measureText(ch).width, k = Math.min(1, 44 / w);
      c.setTransform(UP * k, 0, 0, UP, X * UP, 0);
      c.fillText(ch, 0, baseline);
      return [-X, w * k + 1];
    }
    c.font = `700 44px ${ASIAN[hudLang] || SYSTEM}`;
    c.fillText(ch, X, baseline - 2);
    return [-X, c.measureText(ch).width + 1];
  };

  // A changed picture has to go to the graphics card as a whole: once for all new letters together, not once per letter
  const sendLetters = (s) => { for (const sheet of s.sheets) if (sheet && sheet.fresh) { sheet.fresh = false; sheet.base.update(); } };

  const toInk = new Float64Array(CELL_W * CELL_H), toEmpty = new Float64Array(CELL_W * CELL_H);
  const hudCode = (s, ch) => { // call sendLetters afterwards
    const key = letterKey(ch);
    if (s.codes.has(key)) return s.codes.get(key);
    const n = s.codes.size, per = s.cols * s.rows, no = Math.floor(n / per);
    if (!(per > 0) || no >= 8) return null;
    const x = n % per % s.cols * CELL_W, y = Math.floor(n % per / s.cols) * CELL_H;
    const sheet = s.sheets[no] || (s.sheets[no] = s.addSheet(no + 1));
    const [left, advance] = drawLetter(s.work, ch, s);
    const px = s.work.getImageData(0, 0, IN_W, IN_H).data;
    distances(px, true, toInk);
    distances(px, false, toEmpty);
    const out = sheet.ctx.createImageData(CELL_W, CELL_H);
    for (let i = 0; i < toInk.length; i++) {
      const o = i * 4, dist = (toEmpty[i] - toInk[i]) / UP;
      out.data[o] = out.data[o + 1] = out.data[o + 2] = 255;
      out.data[o + 3] = Math.max(0, Math.min(254, 127.5 + dist * 127.5 / s.spread));
    }
    sheet.ctx.putImageData(out, x, y);
    sheet.fresh = true;
    const code = String.fromCharCode(0xe000 + n);
    s.chars.set(code, { id: 0xe000 + n, x, y, width: CELL_W, height: CELL_H, xoffset: left, yoffset: -TOP, xadvance: advance, page: no + 1, chnl: 0 });
    s.codes.set(key, code);
    return code;
  };

  // The translation as this font can draw it, or null
  const hudFor = (obj, text) => {
    const t = hudTr(text);
    const font = t != null && obj._options && obj._options.font;
    const s = font && hudSheet(font);
    if (!s) return null;
    let out = '';
    for (const ch of t) {
      const c = ch.charCodeAt(0) < 127 ? ch : hudCode(s, ch);
      if (c == null) return null;
      out += c;
    }
    sendLetters(s);
    return out;
  };

  // Prepares the letters one by one while the game is idle, so nothing has to be drawn in the middle of a match
  let hudFont = null;
  const prepareHud = () => {
    const words = hud, s = hudFont && hud && hudSheet(hudFont);
    if (!s) return;
    const todo = [...new Set([...hud.values()].join(''))].filter((ch) => ch.charCodeAt(0) >= 127 && !s.codes.has(letterKey(ch)));
    const next = (when) => {
      if (hud !== words || !todo.length) { sendLetters(s); return; }
      if (when && when.didTimeout && inMatch()) { setTimeout(() => whenIdle(next, 2000), 1000); return; } // busy playing: later
      try {
        do hudCode(s, todo.pop()); while (todo.length && when && when.timeRemaining() > 4);
      } catch (e) { WARN('could not draw a letter:', e); sendLetters(s); return; }
      whenIdle(next, 2000);
    };
    whenIdle(next, 2000);
  };

  const hudSeen = new WeakSet();
  const hudDrawn = new WeakMap(); // text object -> the translation it shows now
  const hudPages = new WeakSet(); // had letters from our picture
  let hudSweep = 1000;
  const hudRemember = (obj) => {
    if (hudSeen.has(obj)) return;
    hudSeen.add(obj);
    hudShown.add(new WeakRef(obj));
    if (hudShown.size > hudSweep) {
      for (const r of hudShown) { const t = r.deref(); if (!t || t._destroyed) hudShown.delete(r); }
      hudSweep = Math.max(1000, hudShown.size * 2); // so that it isn't done again for every new text
    }
  };

  // A text is made of one mesh per picture of letters. Does it have exactly the ones this string needs?
  const samePages = (obj, text) => {
    const have = obj._meshes, chars = obj._options.font.fontData.chars;
    if (!have || !have.size) return false;
    let first = -1, more = null; // nearly always one or two pictures
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\f') { i++; continue; } // the game's size codes: the next character isn't drawn
      if (ch === '\n') continue;
      const c = chars.get(ch) || chars.get('\0');
      if (!c || c.page === first || (more && more.has(c.page))) continue;
      if (!have.has(c.page)) return false;
      if (first === -1) first = c.page; else (more || (more = new Set())).add(c.page);
    }
    return have.size === (first === -1 ? 0 : 1) + (more ? more.size : 0);
  };
  // regenerateText only takes the old meshes off the screen: PIXI keeps their geometry on the graphics card until the page
  // is reloaded, unless it is told to let go. (Only the geometry: if the game still holds a mesh it stays usable.)
  const geometries = (obj) => {
    const all = new Set();
    for (const map of [obj._meshes, obj._shadowMeshes]) if (map) for (const m of map.values()) if (m && m.geometry) all.add(m.geometry);
    return all;
  };

  const patchHudProto = (obj) => {
    let p = Object.getPrototypeOf(obj);
    while (p && p !== Object.prototype && !Object.prototype.hasOwnProperty.call(p, 'regenerateText')) p = Object.getPrototypeOf(p);
    if (!p || p === Object.prototype || typeof p.regenerateText !== 'function') return false;
    if (obj._options.font && obj._options.font.type === 'sdf') { hudFont = obj._options.font; prepareHud(); }
    // regenerateText runs for a new text, updateText each time its words change. The game keeps the finished layout in
    // _options._cache until the words change, so it is cleared when ours differ from what was laid out before.
    const { regenerateText, updateText } = p;
    if (typeof updateText !== 'function') return false;
    const wrap = (orig) => function () {
      const src = this._text;
      const wordy = typeof src === 'string' && WORDY.test(src);
      // Numbers (timers, scores) change all the time: straight to the game's own code
      if (!wordy && !hudDrawn.has(this) && !hudPages.has(this)) return orig.apply(this, arguments);
      let t = null, run = orig, old = null;
      try {
        t = wordy ? hudFor(this, src) : null;
        if (wordy) hudRemember(this);
        // (Moving texts are laid out again in every frame with the same words: then the finished layout is still right)
        if ((t != null || hudDrawn.has(this)) && hudDrawn.get(this) !== t) {
          this._options._cache = null;
          if (t != null) hudDrawn.set(this, t); else hudDrawn.delete(this);
        }
        // updateText can't add or take away the piece for a second picture of letters. Only then is the text built anew:
        // that makes new meshes every time.
        const ours = t != null && /[\ue000-\uf8ff]/.test(t);
        if ((ours || hudPages.has(this)) && !samePages(this, t != null ? t : src)) run = regenerateText;
        if (ours) hudPages.add(this); else hudPages.delete(this);
        if (run === regenerateText) old = geometries(this);
      } catch (e) { WARN('could not translate match text:', e); t = null; run = orig; }
      if (t != null) this._text = t;
      try { return run.apply(this, arguments); } finally {
        if (old && old.size) try {
          const now = geometries(this);
          for (const g of old) if (!now.has(g)) { g.dispose(); stats.hudFreed = (stats.hudFreed || 0) + 1; }
        } catch (e) { WARN('could not let go of an old text:', e); }
        if (t != null) { this._text = src; stats.hudTexts = (stats.hudTexts || 0) + 1; }
        // New pieces made while drawing have no position yet
        if (run === regenerateText && this.parent && hudSeen.has(this)) try { this.updateTransform(); } catch (_) { /* next frame */ }
      }
    };
    p.regenerateText = wrap(regenerateText);
    p.updateText = wrap(updateText);
    return true;
  };

  const redrawHud = () => {
    for (const r of hudShown) {
      const t = r.deref();
      if (!t || t._destroyed) { hudShown.delete(r); continue; }
      try { t._options._cache = null; t.setMustRegenerate(); } catch (_) { /* redrawn when its text changes */ }
    }
  };
  document.addEventListener('tskin:hud', (e) => {
    let rows = null;
    try { const d = JSON.parse(e.detail); rows = d && d.rows; hudLang = (d && d.lang) || ''; } catch (_) { return; }
    if (!rows && !hud) return;
    hud = rows ? new Map(rows.filter((r) => r && r[1])) : null;
    hudMissed.clear();
    hudMemo.clear();
    if (hud && !hudPatched) installTextHook();
    prepareHud();
    redrawHud();
  });
  document.addEventListener('tskin:hudmiss-get', () => {
    readNames(); // the list must not contain players
    for (const k of hudMissed) if (names.has(k)) hudMissed.delete(k);
    document.dispatchEvent(new CustomEvent('tskin:hudmiss', { detail: JSON.stringify([...hudMissed]) }));
  });
  document.dispatchEvent(new CustomEvent('tskin:hud-get'));

  // ================================================================ sounds
  // TETR.IO keeps all effects in one atlas (/sfx/tetrio.*.rsd) and plays them with
  // source.start(time, offset, duration). We read the atlas and build an offset -> sound name map.

  const sfxOffsets = new Map();   // offset (s) -> sound name
  const atlasBuffers = new WeakSet();
  let audioCtx = null;
  // Decodes files without waiting for the game's own audio context, so even the first sound of the session is yours
  // (a decoded buffer can be played by any context).
  let decodeCtx = null;
  const getDecodeCtx = () => {
    if (audioCtx) return audioCtx;
    if (!decodeCtx) { try { decodeCtx = new OfflineAudioContext(2, 1, 48000); } catch (_) { /* wait for the game's */ } }
    return decodeCtx;
  };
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
    const ctx = f && f.url ? getDecodeCtx() : null;
    if (!ctx) return null;
    // The same sound under two names (combo_3 and combo_3_power often are): decoded once, kept in memory once
    const twin = Object.keys(sfx.files).find((o) => o !== id && decoded.has(o) && sfx.files[o].url === f.url);
    if (twin) {
      const same = Promise.resolve(decoded.get(twin)).then((buf) => { decoded.set(id, buf); return buf; });
      decoded.set(id, same);
      return same;
    }
    const pr = fetch(f.url)
      .then((r) => r.arrayBuffer())
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => { decoded.set(id, buf); return buf; })
      .catch((e) => { WARN('could not decode sound:', f.name || id, e); decoded.set(id, null); return null; });
    decoded.set(id, pr);
    return pr;
  };

  // Decode files one by one (decoding dozens at once can stutter while the game loads)
  let decodeChain = null;
  function decodeAllSfx() {
    if (decodeChain || !sfx || !sfx.files || !getDecodeCtx()) return;
    const ids = Object.keys(sfx.files);
    decodeChain = ids.reduce((p, id) => p.then(() => decodeFile(id)), Promise.resolve())
      .then(() => { for (const id of ids) sfx.files[id].url = null; }); // decoded: the files themselves (megabytes) can go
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

  // The game's own node never starts when we play something instead, so it would never get its "ended" event.
  // We pass it on from our node (or after the sound's length if it is muted).
  const passEnded = (node) => { try { node.dispatchEvent(new Event('ended')); } catch (_) { /* ignore */ } };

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
            if (vol <= 0) { // muted
              replacedBy.set(this, null);
              stats.soundsMuted++;
              const len = typeof duration === 'number' ? duration : this.buffer ? this.buffer.duration : 0;
              setTimeout(() => passEnded(this), Math.min(30, len) * 1000);
              return;
            }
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
            src.addEventListener('ended', () => { gain.disconnect(); passEnded(this); }, { once: true }); // no leftovers in the audio graph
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

  const END_DELAYS = new Set([8000, 10000, 11140, 13000, 13140]); // the ones over 3 s in endRule
  const installEndSkip = () => {
    const origSetTimeout = window.setTimeout;
    const fnSource = Function.prototype.toString;
    window.setTimeout = function (fn, delay, ...args) {
      // Short timers (most in-game work) pass without being inspected
      if (typeof fn === 'function' && delay > 50 && (delay <= 3000 || END_DELAYS.has(delay))) {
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
  // The game's "BOARD ZOOM" (rt.video.zoom) goes the same way: with a board size set in the panel the game reads that one,
  // and draws everything sharp at that size. 0 = the game's own setting.
  let forceColorShadow = false;
  let boardZoom = 0;
  // The game's own effects, held back ("Game effects" in the panel): the most each setting may be. A lower one of yours stays.
  const FX_CAPS = {
    soft: { particles: 0.3, shakiness: 0.35, bounciness: 0.5, bloom: 0.4, chroma: 0.15, flashwave: 0.3 },
    strong: { particles: 0.1, shakiness: 0, bounciness: 0.2, bloom: 0, chroma: 0, flashwave: 0 }
  };
  let fxCaps = null;
  const patchedVideos = new WeakSet();
  const nativeParse = JSON.parse;
  let parseHooked = false;

  const isUserConfig = (r) => r && typeof r === 'object' && r.video && typeof r.video === 'object' &&
    r.handling && typeof r.handling === 'object' && r.volume && typeof r.volume === 'object';

  // The game reads this object many times per frame. Changing a property that is already there would put it into the
  // engine's slow mode, so the settings go into a new object and ours is added on the way (same order as before).
  const patchVideoConfig = (r) => {
    if (patchedVideos.has(r.video)) return;
    const from = r.video, v = {};
    let real = from.colorshadow, realZoom = from.zoom;
    try {
      // (set: if you change it in the game's menu the real value is updated)
      const ours = {
        colorshadow: {
          configurable: true,
          enumerable: true,
          get() {
            if (!forceColorShadow) return real;
            csArmed = true; // the game will give the ghost the piece color (tint) right after this
            return true;
          },
          set(x) { real = x; }
        },
        zoom: {
          configurable: true,
          enumerable: true,
          get() {
            if (!boardZoom) return realZoom;
            stats.zoomed = (stats.zoomed || 0) + 1;
            return boardZoom;
          },
          set(x) { realZoom = x; }
        }
      };
      const fx = {}; // the real values
      for (const k of ready && !fxCaps ? [] : Object.keys(FX_CAPS.soft)) { // (before the settings are here: just in case)
        fx[k] = from[k];
        ours[k] = {
          configurable: true,
          enumerable: true,
          get() {
            const x = fx[k];
            if (!fxCaps) return x;
            stats.calmed = (stats.calmed || 0) + 1;
            return parseFloat(x) <= fxCaps[k] ? x : fxCaps[k]; // (none saved: the game's default, always higher)
          },
          set(x) { fx[k] = x; }
        };
      }
      for (const k of new Set([...Object.keys(from), ...Object.keys(ours)])) {
        if (Object.prototype.hasOwnProperty.call(ours, k)) Object.defineProperty(v, k, ours[k]); else v[k] = from[k];
      }
      // Keep the real value in the saved copy (not the value forced by the add-on)
      Object.defineProperty(v, 'toJSON', {
        configurable: true,
        enumerable: false,
        value() {
          const o = {};
          for (const k of Object.keys(this)) o[k] = this[k];
          o.colorshadow = real;
          o.zoom = realZoom;
          for (const k of Object.keys(fx)) o[k] = fx[k];
          return o;
        }
      });
      patchedVideos.add(v);
      r.video = v;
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
      if (isUserConfig(r)) patchVideoConfig(r); // on every read (the game reads the settings several times)
    } catch (_) { /* ignore */ }
    return r;
  }

  // Installed up front so nothing is missed if the game starts before the add-on's settings arrive;
  // removed as soon as the settings arrive if the feature is off.
  try {
    JSON.parse = hookedParse;
    parseHooked = true;
  } catch (_) { /* ignore */ }

  // ---- Colored ghost styles ----
  // The game draws the ghost like this: ghost.alpha = SHADOW VISIBILITY; if colorshadow is on, ghost.tint = piece color.
  // We catch the tint assignment right after colorshadow is read (csArmed) and:
  //   piece     → our ghost; its color is replaced with the piece color of the skin you use (Clean Pro blue on Clean Pro etc.)
  //   tp-skin   → the ghost's texture is replaced with your skin's piece and left white: ghost = transparent piece
  //   frame / skin-frame → the texture is replaced with a white outline (plain, or cut from your skin's own border)
  //                        and tinted in the skin's piece color
  // In all of them the ghost's opacity is the one chosen in the panel (ghostStyle.alpha, 50% by default) instead of
  // TETR.IO's SHADOW VISIBILITY setting.
  const PIECES = ['z', 'l', 'o', 's', 'i', 'j', 't'];
  const PIECE_POS = { z: [0, 0], l: [1, 0], o: [2, 0], s: [3, 0], i: [4, 0], j: [0, 1], t: [1, 1] };
  // The game's piece color tables (normal skin and connected skin): color → piece
  const TINT_TO_PIECE = new Map();
  [[13521497, 13533522, 13550930, 8441426, 5426860, 6705870, 12800718],
   [16727357, 16750653, 16580413, 5111613, 4063176, 4020223, 15678975]]
    .forEach((tbl) => tbl.forEach((v, k) => TINT_TO_PIECE.set(v, PIECES[k])));

  let ghostStyle = null;      // { style: 'piece' | 'tp-skin' | 'frame' | 'skin-frame', alpha }
  let csArmed = false;
  let ghostPalette = null;    // piece mode: piece → color (number)
  const ghostSheets = {};     // tp modes: 'hd' | 'uhd' → canvas
  const ghostBases = new Map();
  const ghostTextures = new Map(); // canvas -> { piece: Texture }
  const ghostSprites = new WeakSet();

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

  // >>> ghost frame (pure functions on the pixels of one n × n cell; tests/ghost.test.js reads this block)
  // Plain frame: a white outline of about 3 px on the 46 px cell with a small gap around it; the game tints it.
  const FRAME_FILL = 0.13;
  const plainFrame = (n) => {
    const out = new Uint8ClampedArray(n * n * 4).fill(255);
    const gap = Math.max(1, Math.round(n / 46)), end = gap + Math.max(2, Math.round(n * 3 / 46));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = Math.min(x, y, n - 1 - x, n - 1 - y);
        out[(y * n + x) * 4 + 3] = d < gap ? 0 : d < end ? 255 : Math.round(255 * FRAME_FILL);
      }
    }
    return out;
  };

  // Distance of every pixel to the block's outer edge (transparent pixels joined to the cell's edge are outside, holes in
  // the block are not). null: nothing to follow in this cell.
  const cellShape = (px, n) => {
    let top = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > top) top = px[i];
    if (top < 16) return null;
    const N = n * n, out = new Uint8Array(N), todo = [];
    const visit = (x, y) => {
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      const i = y * n + x;
      if (!out[i] && px[i * 4 + 3] < top / 2) { out[i] = 1; todo.push(i); }
    };
    for (let k = 0; k < n; k++) { visit(k, 0); visit(k, n - 1); visit(0, k); visit(n - 1, k); }
    while (todo.length) {
      const i = todo.pop(), x = i % n, y = (i - x) / n;
      visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1);
    }
    const dist = new Float32Array(N);
    let area = 0;
    for (let i = 0; i < N; i++) {
      const x = i % n, y = (i - x) / n;
      if (!out[i]) { area++; dist[i] = Math.min(x, y, n - 1 - x, n - 1 - y) + 1; }
    }
    if (area < N * 0.2) return null;
    const steps = [[-1, 0, 1], [0, -1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2],
      [-2, -1, 2.236], [2, -1, 2.236], [-1, -2, 2.236], [1, -2, 2.236]];
    for (const dir of [1, -1]) {
      for (let k = 0; k < N; k++) {
        const i = dir > 0 ? k : N - 1 - k, x = i % n, y = (i - x) / n;
        for (const [dx, dy, w] of steps) {
          const a = x + dx * dir, b = y + dy * dir;
          if (a >= 0 && b >= 0 && a < n && b < n) dist[i] = Math.min(dist[i], dist[b * n + a] + w);
        }
      }
    }
    return { dist, out, top, full: area > N * 0.97 };
  };

  // How thick the block's own border is, in pixels; 0 = no border found. Rings from the edge inwards are averaged for each
  // side on its own (a light top and a dark bottom would cancel out); the border ends at the first clear color change.
  const borderWidth = (px, n, shape) => {
    const max = Math.round(n * 0.26);
    const sum = new Float64Array(4 * (max + 2) * 4);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = y * n + x, r = Math.floor(shape.dist[i] - 0.5);
        if (shape.out[i] || r > max + 1) continue;
        const u = x + 0.5 - n / 2, v = y + 0.5 - n / 2;
        if (Math.abs(Math.abs(u) - Math.abs(v)) < n * 0.06) continue; // corners: two sides meet
        const at = ((Math.abs(u) > Math.abs(v) ? (u < 0 ? 0 : 1) : (v < 0 ? 2 : 3)) * (max + 2) + r) * 4;
        const a = px[i * 4 + 3] / shape.top;
        for (let c = 0; c < 3; c++) sum[at + c] += px[i * 4 + c] * a;
        sum[at + 3]++;
      }
    }
    // Color step between the two rings before and the two rings after r, mean of the four sides
    const w = n > 60 ? 2 : 1;
    const step = (r) => {
      let all = 0;
      for (let side = 0; side < 4; side++) {
        let d = 0;
        for (let c = 0; c < 3; c++) {
          const mean = (from) => {
            let s = 0, m = 0;
            for (let k = from; k < from + w; k++) { const at = (side * (max + 2) + k) * 4; s += sum[at + c]; m += sum[at + 3]; }
            return m ? s / m : 0;
          };
          d += Math.abs(mean(r) - mean(r - w));
        }
        all += d / 3;
      }
      return all / 4;
    };
    const steps = [];
    let best = 0;
    for (let r = w; r + w <= max + 1; r++) { steps[r] = step(r); if (steps[r] > best) best = steps[r]; }
    if (best < 9) return 0;
    for (let r = w; r + w <= max + 1; r++) {
      if (steps[r] >= Math.max(9, best * 0.45) && !(steps[r + 1] > steps[r])) return Math.min(n * 0.17, Math.max(n * 0.06, r));
    }
    return 0;
  };

  // The cell with only its border left (width t), white with the border's own light and shade as brightness
  const borderFrame = (px, n, shape, t) => {
    if (!shape || (!t && shape.full)) return plainFrame(n);
    const w = t || n * 3 / 46;
    const light = (i) => px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
    const ring = [];
    for (let i = 0; i < n * n; i++) if (!shape.out[i] && shape.dist[i] - 0.5 < w) ring.push(light(i * 4));
    ring.sort((a, b) => a - b);
    const high = (ring[Math.floor(ring.length * 0.6)] || 0) + 12; // most of the border at full strength
    const out = new Uint8ClampedArray(n * n * 4).fill(255);
    for (let i = 0; i < n * n; i++) {
      const x = i % n;
      let a;
      if (shape.out[i]) { // only the smoothed pixels right at the edge, not a shadow or glow around the block
        const edge = (x > 0 && !shape.out[i - 1]) || (x < n - 1 && !shape.out[i + 1]) || (i >= n && !shape.out[i - n]) || (i < n * n - n && !shape.out[i + n]);
        a = edge ? px[i * 4 + 3] / shape.top : 0;
      } else {
        const k = Math.max(0, Math.min(1, w - shape.dist[i] + 1)); // 1 in the border, one soft pixel, 0 inside
        a = FRAME_FILL + (1 - FRAME_FILL) * k;
        if (t && k > 0) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = Math.round(255 * (0.5 + 0.5 * Math.min(1, (light(i * 4) + 12) / high)));
      }
      out[i * 4 + 3] = Math.round(255 * a);
    }
    return out;
  };

  // The piece's color for a frame: strong colors count most (a white shine or a dark middle doesn't), never too dark to see
  const frameColor = (px, dark) => {
    let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < px.length; i += 4) {
      const c = (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])) / 255;
      const k = px[i + 3] / 255 * (c * c + 0.0005);
      r += px[i] * k; g += px[i + 1] * k; b += px[i + 2] * k; w += k;
    }
    if (!w) return null;
    const top = Math.max(r, g, b) / w;
    const k = dark ? 1 / w : Math.max(1, 215 / Math.max(1, top)) / w; // dark: the board is white
    if (top < 1 && !dark) return 0xd7d7d7;
    const rgb = [r, g, b].map((v) => Math.min(255, v * k));
    const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
    if (dark && lum > 165) rgb.forEach((v, i) => { rgb[i] = v * 165 / lum; }); // white and pale skins would vanish on it
    const mix = dark ? 0 : Math.max(0, (100 - lum) / (255 - lum)); // a pure blue line would hardly show on a black board
    return rgb.reduce((all, v) => (all << 8) | Math.round(v + (255 - v) * mix), 0);
  };

  // cells: the pixels of the seven pieces. One border width for all of them (the middle one), so the pieces match.
  const frameCells = (cells, n, fromSkin) => {
    if (!fromSkin) return cells.map(() => plainFrame(n));
    const shapes = cells.map((px) => cellShape(px, n));
    const widths = cells.map((px, k) => (shapes[k] ? borderWidth(px, n, shapes[k]) : 0)).sort((a, b) => a - b);
    const t = widths[widths.length >> 1];
    return cells.map((px, k) => borderFrame(px, n, shapes[k], t));
  };
  // <<< ghost frame

  // Turns a piece sheet into a sheet of frames in the same layout; also sets the piece colors
  const frameSheet = (c, fromSkin, own) => {
    const ctx = c.getContext('2d'), k = c.width / 256, n = Math.round(46 * k);
    const at = (p) => [Math.round(k * (1 + PIECE_POS[p][0] * 48)), Math.round(k * (1 + PIECE_POS[p][1] * 48))];
    const cells = PIECES.map((p) => ctx.getImageData(...at(p), n, n).data);
    if (own && !ghostPalette) {
      const pal = {};
      PIECES.forEach((p, i) => { const v = frameColor(cells[i], !!(board && board.invert)); if (v !== null) pal[p] = v; });
      ghostPalette = pal;
    }
    ctx.clearRect(0, 0, c.width, c.height);
    frameCells(cells, n, fromSkin).forEach((px, i) => {
      const d = ctx.createImageData(n, n);
      d.data.set(px);
      ctx.putImageData(d, ...at(PIECES[i]));
    });
    return c;
  };
  const isFrame = (st) => st === 'frame' || st === 'skin-frame';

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
    // The frames too: 'skin-frame' of a connected skin (its blocks have no border of their own) is the plain frame
    const fromSkin = st === 'skin-frame' && !(m && m.type === 'connected');
    for (const res of ['hd', 'uhd']) {
      loadSheetCanvas(urls[res]).then((c) => { ghostSheets[res] = isFrame(st) ? frameSheet(c, fromSkin, !!ownSheet) : c; }).catch(fail);
    }
  };

  const pieceTexture = (sprite, piece) => {
    const tex = sprite.texture;
    if (!tex || !tex.baseTexture || !tex.frame) return null;
    const res = tex.frame.width > 60 ? 'uhd' : 'hd';
    const c = ghostSheets[res] || ghostSheets.hd || ghostSheets.uhd;
    if (!c) return null; // sheet not loaded yet: keep the game's ghost this time
    let made = ghostTextures.get(c);
    if (!made) ghostTextures.set(c, made = {});
    if (made[piece]) return made[piece];
    let base = ghostBases.get(c);
    if (!base) {
      base = new tex.baseTexture.constructor(c);
      ghostBases.set(c, base);
    }
    const k = c.width / 256;
    const [col, row] = PIECE_POS[piece];
    const t = new tex.constructor(base, new tex.frame.constructor(k * (1 + col * 48), k * (1 + row * 48), 46 * k, 46 * k));
    made[piece] = t;
    return t;
  };

  // Returns the color to give the ghost (and changes its texture if needed)
  const ghostTint = (sprite, value) => {
    const piece = TINT_TO_PIECE.get(value);
    if (!piece || !ghostStyle || !(sprite.alpha < 1 || ghostSprites.has(sprite))) return value; // not the ghost
    ghostSprites.add(sprite); // at 100% opacity it can't be told apart by its transparency next time
    const a = typeof ghostStyle.alpha === 'number' ? ghostStyle.alpha : 0.5;
    sprite.alpha = isFrame(ghostStyle.style) ? 1 - (1 - a) * (1 - a) : a; // a thin line needs more: 50% -> 75%
    stats.ghosts = (stats.ghosts || 0) + 1;
    if (ghostStyle.style === 'piece') return ghostPalette ? ghostPalette[piece] : value;
    const t = pieceTexture(sprite, piece);
    if (!t) return value; // piece sheet not loaded yet: keep our ghost in the piece color this time
    sprite.texture = t;
    stats.ghostPieces = (stats.ghostPieces || 0) + 1;
    if (isFrame(ghostStyle.style)) return ghostPalette && ghostPalette[piece] !== undefined ? ghostPalette[piece] : value;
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
  // The board size (boardZoom) also needs this: the game's zoom scales the opponents beside your board as well. Smaller boards:
  // opponents stay as large and where they were. Larger ones: they share the space that is left beside your board.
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
    // (positions: 1 = half the screen's width at zoom 1; your board and its panels take 0.4 of it on each side)
    const besideZoom = (spots) => {
      const z = boardZoom;
      if (!z || !Array.isArray(spots)) return spots;
      const k = z > 1 ? (1 / z - 0.4) / 0.6 : 1 / z;
      return spots.map((p) => ({ ...p, x: z > 1 ? (p.x < 0 ? -1 : 1) * (0.4 + (Math.abs(p.x) - 0.4) * k) : p.x * k, y: p.y * k, s: p.s * k }));
    };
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
            return besideZoom(out);
          }
        }
      } catch (e) {
        WARN('could not compute board layout:', e);
      }
      const spots = origFit.apply(this, arguments);
      try { return besideZoom(spots); } catch (_) { return spots; }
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
            // (Also when the game wants the same number: its own limiter would halve the frame rate at 240 on a 240 Hz monitor)
            if (fpsCap > 0 && (!(t > 0) || t >= fpsCap)) {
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
        if (d.bytes) { // the bytes themselves
          const b = d.bytes;
          done(b instanceof ArrayBuffer ? b : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
        } else if (typeof d.url === 'string' && d.url.startsWith('data:')) { // browser, song added before 1.14: a data URL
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
        // Keep only the last few songs in memory; others are read again when the game asks for them
        for (const old of musicBytes.keys()) { if (musicBytes.size <= 3) break; if (old !== id) musicBytes.delete(old); }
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
        // has run; until then we assume 0 dB song gain (-2 dB) and correct it in the next moments. Only a value that
        // stays the same counts: following a fade-in would make the song far too loud once the fade is over.
        g.gain.value = want / Math.pow(10, -2 / 20);
        let last = null;
        const fix = () => {
          try {
            const v = dest.gain ? dest.gain.value : 0;
            if (v > 0.05 && v === last) g.gain.value = want / v;
            last = v;
          } catch (_) { /* ignore */ }
        };
        for (const t of [30, 80, 150, 500, 1500, 4000, 4200]) setTimeout(fix, t);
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

  // ================================================================ F5 / Ctrl+R during a match
  // CTRL rotates and R retries by default, so it's easy to reload the page (and drop out of the match) by accident.
  // In a match the first press only shows a note; a second press within 3 seconds reloads. The game still gets the keys.
  const GUARD_TEXT = {
    en: 'You\'re in a match. Press again to reload.', tr: 'Maçtasın. Yenilemek için bir daha bas.',
    de: 'Du bist in einem Match. Zum Neuladen noch einmal drücken.', ru: 'Ты в матче. Нажми ещё раз, чтобы перезагрузить.',
    zh: '你正在对局中。再按一次即可重新加载。', ja: '試合中です。もう一度押すと再読み込みします。', ko: '경기 중입니다. 한 번 더 누르면 새로고침합니다.'
  };
  const inMatch = () => {
    const m = document.getElementById('menus');
    return !!(document.body && document.body.classList.contains('ingame_phys') && m && m.classList.contains('hidden'));
  };
  const installReloadGuard = (lang) => {
    let until = 0, note = null;
    window.addEventListener('keydown', (e) => {
      const isReload = e.key === 'F5' || ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyR');
      if (!isReload || !inMatch()) return;
      const now = performance.now();
      if (!e.repeat && now < until) return; // second press: let it through
      e.preventDefault();
      if (e.repeat) return;
      until = now + 3000;
      stats.reloadsHeld = (stats.reloadsHeld || 0) + 1;
      if (note) note.remove();
      note = document.createElement('div');
      note.textContent = GUARD_TEXT[lang] || GUARD_TEXT.en;
      note.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;' +
        'background:rgba(18,18,26,.92);color:#fff;font:600 14px sans-serif;padding:10px 14px;border-radius:8px;border:1px solid #ffb547';
      document.body.appendChild(note);
      const mine = note;
      setTimeout(() => mine.remove(), 3000);
    }, true);
  };

  // ================================================================ settings

  // Add-on off: undo the hooks installed up front so the game runs as if the add-on weren't there
  const uninstall = () => {
    stopLive();
    forceColorShadow = false;
    boardZoom = 0;
    fxCaps = null;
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
    for (const [img, url, res] of pending.splice(0)) assign(img, url, res);
    maybeEnableConnected();
    decodeAllSfx();
  };

  // Tells bridge.js whether the game really runs with the settings it sent (the panel's "reload needed" light)
  let applied = false, tooLate = false;
  const report = (what) => document.dispatchEvent(new CustomEvent('tskin:' + what));

  document.addEventListener('tskin:data', (e) => {
    if (ready) {
      if (applied || tooLate) return;
      tooLate = true; // the game has already started without them
      WARN('settings arrived too late, reload the game');
      report('late');
      return;
    }
    let data = null;
    try {
      data = JSON.parse(e.detail);
    } catch (_) { /* ignore */ }
    logOn = !!(data && data.game && data.game.log);
    if (data && data.off) {
      LOG('add-on off');
      flush();
      uninstall();
      applied = true;
      report('applied');
      return;
    }
    skin = (data && data.skin) || null;
    bg = (data && data.bg) || null;
    board = (data && data.board) || null;
    sfx = (data && data.sfx) || null;
    theme = (data && data.theme) || null;
    garbage = (data && data.garbage) || null;
    gbFade = (data && data.garbageFade) || null;
    if (garbage) LOG('garbage blocks:', garbage.preset);
    // The first run of this code is the slow one: do it while the game loads, not when the first garbage comes in
    if (gbFade) setTimeout(() => fadeSheet(new Uint8ClampedArray(92 * 92 * 4).fill(200), 92, 92, false), 1000);
    if (skin) LOG('custom skin loaded:', skin.name || '(unnamed)');
    if (bg) LOG('custom background loaded');
    if (board) LOG('board settings loaded', board);
    if (data && data.live) {
      if (!bg && data.live.image) bg = { url: data.live.image }; // the still picture if the scene doesn't work
      try { installLive(data.live); } catch (err) { WARN('live background:', err); }
    }
    LIVE_LIB = null; // off, or taken over: the scenes' code isn't needed any more
    if (sfx) LOG('custom sound settings:', Object.keys(sfx.map || {}).length);
    // Only install hooks for features that are on
    if (gbFade || (board && board.stack && (board.stack.enabled || board.stack.asGarbage))) installStackHook();
    if (board && board.invert) { invertText = true; installTextHook(); }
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
    }
    boardZoom = data && data.boardZoom > 0 ? Number(data.boardZoom) : 0;
    if (boardZoom) {
      LOG('board size:', boardZoom);
      // The game works its scale out once at the start and again when the window changes size
      const refit = () => window.dispatchEvent(new Event('resize'));
      if (document.readyState === 'complete') refit(); else window.addEventListener('load', refit, { once: true });
    }
    fxCaps = (data && data.game && FX_CAPS[data.game.calmFx]) || null;
    if (fxCaps) LOG('game effects held back:', data.game.calmFx);
    if (!ghostStyle && !boardZoom && !fxCaps) restoreParse(); // features off: restore JSON.parse right away
    if (data && data.game && data.game.reloadGuard) {
      const l = data.lang && data.lang !== 'auto' ? data.lang : String(navigator.language || 'en').slice(0, 2).toLowerCase();
      installReloadGuard(l);
    }
    // What the panel shows under "What's working now"
    stats.on = {
      skin: !!(skin && skin.minos), ghost: !!(ghostStyle || (skin && skin.ghost)), ghostStyle: !!ghostStyle, bg: !!(data && data.bg), live: !!(data && data.live),
      board: !!(board && (board.grid || board.gridAlpha < 0.999 || board.invert || board.blackBorder || board.bgColor)), garbage: !!garbage, fade: !!gbFade, theme: !!theme,
      stack: !!(board && board.stack), sfx: !!sfx, music: !!(data && data.music), skipEnd: !!(data && data.game && data.game.skipEnd),
      zoom: !!boardZoom, calmFx: !!fxCaps, centerSelf: !!(data && data.game && data.game.centerSelf), fpsCap: !!(data && data.game && data.game.fpsCap > 0)
    };
    fpsCap = data && data.game && data.game.fpsCap > 0 ? Math.round(data.game.fpsCap) : 0;
    if (fpsCap) {
      LOG('FPS cap:', fpsCap);
      installFpsCapHook();
    }
    centerSelf = !!(data && data.game && data.game.centerSelf);
    if (centerSelf) LOG('own board centered');
    if (centerSelf || boardZoom) installLayoutHook();
    flush();
    applied = true;
    report('applied');
  });

  // If the data never arrives, don't keep the game waiting.
  setTimeout(() => { if (!ready) flush(); }, 3000);

  document.dispatchEvent(new CustomEvent('tskin:request'));
})();
