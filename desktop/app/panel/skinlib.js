// Converts skin images into the sheet layout TETR.IO expects.
// Output: { type: 'tetrio' | 'connected', hd: dataURL, uhd: dataURL, format: string }
const SkinLib = (() => {
  // The game's own file sizes (TETR.IO 6.x)
  const SIZES = {
    minos: { tetrio: [256, 512], connected: [1024, 2048] },
    ghost: { tetrio: [128, 256], connected: [512, 1024] }
  };
  // Area covered by the blocks in the simple (tetrio) layout, relative to a 256 sheet
  const SIMPLE_AREA = {
    minos: { w: 240 / 256, h: 96 / 256 },   // 5 columns x 2 rows, 48px step
    ghost: { w: 96 / 128, h: 48 / 128 }     // 2 columns x 1 row
  };
  // Order of the old 12-block strip
  const LEGACY_ORDER = ['z', 'l', 'o', 's', 'i', 'j', 't', 'ghost', 'd', 'gb', 'gbd', 'x'];
  const SIMPLE_POS = {
    z: [0, 0], l: [1, 0], o: [2, 0], s: [3, 0], i: [4, 0],
    j: [0, 1], t: [1, 1], d: [2, 1], gb: [3, 1], gbd: [4, 1]
  };
  const GHOST_POS = { ghost: [0, 0], x: [1, 0] };

  function loadImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        // an SVG can have naturalWidth 0
        if (!img.naturalWidth || !img.naturalHeight) {
          URL.revokeObjectURL(url);
          reject(new Error('Couldn\'t read the image size (an SVG needs width/height).'));
          return;
        }
        resolve({ img, url });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Couldn\'t open the image. Is it a valid PNG/JPG/WebP/SVG?'));
      };
      img.src = url;
    });
  }

  // cpu: for many small drawings that are read right back; the first one on the graphics card costs 100+ ms
  function canvas(w, h, cpu) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: !!cpu });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    return [c, ctx];
  }

  function scaled(img, size) {
    const [c, ctx] = canvas(size, size);
    ctx.drawImage(img, 0, 0, size, size);
    return c;
  }

  // Share of visible pixels outside the simple layout's area
  function outsideCoverage(img, kind) {
    const S = 128;
    const c = scaled(img, S);
    const data = c.getContext('2d').getImageData(0, 0, S, S).data;
    const aw = Math.ceil(SIMPLE_AREA[kind].w * S);
    const ah = Math.ceil(SIMPLE_AREA[kind].h * S);
    let outside = 0;
    let total = 0;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        if (x < aw && y < ah) continue;
        total++;
        if (data[(y * S + x) * 4 + 3] > 24) outside++;
      }
    }
    return outside / total;
  }

  // The game's own sheets never share a size between the two types, so an exact size tells the type.
  // Other sizes: look at whether anything is drawn outside the simple layout's area.
  function detectType(img, kind) {
    const w = img.naturalWidth;
    for (const type of ['tetrio', 'connected']) if (SIZES[kind][type].includes(w)) return type;
    return outsideCoverage(img, kind) > 0.01 ? 'connected' : 'tetrio';
  }

  function sheetFromSquare(img, kind, type) {
    const [hdSize, uhdSize] = SIZES[kind][type];
    return {
      type,
      hd: scaled(img, hdSize).toDataURL('image/png'),
      uhd: scaled(img, uhdSize).toDataURL('image/png')
    };
  }

  // Draws one cell of the old strip in the new (padded) layout
  function drawCell(ctx, img, srcIndex, cw, ch, col, row, cell, pad) {
    const stride = cell + 2 * pad;
    const sx = srcIndex * cw;
    // First draw it covering the padding too (prevents edge bleeding), then the actual cell
    ctx.drawImage(img, sx, 0, cw, ch, col * stride, row * stride, stride, stride);
    ctx.clearRect(col * stride + pad, row * stride + pad, cell, cell);
    ctx.drawImage(img, sx, 0, cw, ch, col * stride + pad, row * stride + pad, cell, cell);
  }

  function legacySheets(img) {
    const cw = img.naturalWidth / 12;
    const ch = img.naturalHeight;
    const build = (size, posMap) => {
      const scale = size / 256 * (posMap === GHOST_POS ? 2 : 1); // the ghost sheet is based on 128
      const cell = Math.round(46 * scale);
      const pad = Math.round(1 * scale);
      const [c, ctx] = canvas(size, size);
      for (const [key, [col, row]] of Object.entries(posMap)) {
        drawCell(ctx, img, LEGACY_ORDER.indexOf(key), cw, ch, col, row, cell, pad);
      }
      return c.toDataURL('image/png');
    };
    return {
      minos: { type: 'tetrio', hd: build(256, SIMPLE_POS), uhd: build(512, SIMPLE_POS) },
      ghost: { type: 'tetrio', hd: build(128, GHOST_POS), uhd: build(256, GHOST_POS) }
    };
  }

  // kind: 'minos' | 'ghost'
  // forceType: when 'tetrio' | 'connected' is given, auto-detection of square images is skipped (for built-in presets)
  async function process(blob, kind, forceType) {
    const { img, url } = await loadImage(blob);
    try {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const ratio = w / h;

      if (ratio > 11 && ratio < 13.5) {
        if (kind !== 'minos') {
          throw new Error('Upload the old 12-block strip as the "Block skin"; the ghost is made from it.');
        }
        const sheets = legacySheets(img);
        return { ...sheets, format: `Old strip format (${w}×${h})`, width: w, height: h };
      }

      if (Math.abs(ratio - 1) < 0.02) {
        const type = forceType || detectType(img, kind);
        const sheet = sheetFromSquare(img, kind, type);
        const label = type === 'connected' ? 'Connected' : 'TETR.IO simple format';
        return { [kind]: sheet, format: `${label} (${w}×${h})`, width: w, height: h, square: true, small: w < SIZES[kind].tetrio[0] };
      }

      throw new Error(
        `Unrecognized size (${w}×${h}). Supported: a square TETR.IO sheet or the old 12-block strip (e.g. 372×30).`
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Multiply the '#rrggbb' color by k (k<1 darkens)
  function shade(hex, k) {
    const n = parseInt(hex.replace('#', ''), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + ch(n >> 16 & 255) + ch(n >> 8 & 255) + ch(n & 255);
  }

  // Builds a flat-color block sheet (TETR.IO simple layout).
  // colors: 10 colors, order Z L O S I J T hold garbage dark-garbage.
  // edge: edge thickness (px) on a 256 sheet; 0 = no edge, fully flat.
  function flatSheet(colors, edge = 0, onlyHd = false) {
    const build = (size) => {
      const k = size / 256;
      const stride = 48 * k, pad = 1 * k, cell = 46 * k, e = Math.round(edge * k);
      const [c, ctx] = canvas(size, size);
      colors.forEach((hex, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        const x0 = col * stride, y0 = row * stride;
        const base = hex.startsWith('#') ? hex : '#' + hex;
        // Bleeds the cell's color into the padding, and for cells on the outer edge, past the sheet's border.
        // When the game scales the texture it blends edge pixels with their neighbors; if the neighbor is
        // transparent, a thin line appears at block edges (seen on the right column I and bottom row J/T).
        const w = col === 4 ? size - x0 : stride;
        const h = row === 1 ? 2 * stride : stride;
        ctx.fillStyle = e ? shade(base, 0.8) : base;
        ctx.fillRect(x0, y0, w, h);
        if (e) {
          ctx.fillStyle = base;
          ctx.fillRect(x0 + pad + e, y0 + pad + e, cell - 2 * e, cell - 2 * e);
        }
      });
      return c.toDataURL('image/png');
    };
    return { type: 'tetrio', hd: build(256), uhd: onlyHd ? null : build(512) };
  }

  // Single-color palette: the 7 pieces share one color; hold/garbage are darker shades of it (so garbage rows stand out)
  function monoColors(hex) {
    const base = hex.startsWith('#') ? hex : '#' + hex;
    return [base, base, base, base, base, base, base, shade(base, 0.68), shade(base, 0.55), shade(base, 0.38)];
  }

  // Tints the ghost cell (top left) of the ghost sheet with the given color; transparency/pattern are kept.
  // The red "x" cell next to it (top-out warning) is not touched.
  async function recolorGhostSheet(sheet, hex) {
    const base = hex.startsWith('#') ? hex : '#' + hex;
    const n = parseInt(base.slice(1), 16);
    const [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255];
    const one = async (url) => {
      if (!url) return url;
      const blob = await (await fetch(url)).blob();
      const { img, url: obj } = await loadImage(blob);
      try {
        const [c, ctx] = canvas(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, 0, 0);
        const w = Math.round(c.width * 48 / 128), h = Math.round(c.height * 48 / 128);
        const data = ctx.getImageData(0, 0, w, h);
        const p = data.data;
        for (let i = 0; i < p.length; i += 4) { p[i] = r; p[i + 1] = g; p[i + 2] = b; }
        ctx.putImageData(data, 0, 0);
        return c.toDataURL('image/png');
      } finally {
        URL.revokeObjectURL(obj);
      }
    };
    return { ...sheet, hd: await one(sheet.hd), uhd: await one(sheet.uhd) };
  }

  // ---------------------------------------------------------------- drawn built-in skins
  // Each cell is drawn over the whole 48 step (including the 1px gap); cells on the outer edge are extended
  // past the sheet's border (as in flatSheet: so no line is left at the edge when the game scales the texture).
  const hex6 = (h) => (h.startsWith('#') ? h : '#' + h);
  const rgba = (hex, a) => {
    const n = parseInt(hex6(hex).slice(1), 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
  };
  // Lighten the color toward white (t: 0..1)
  const tint = (hex, t) => {
    const n = parseInt(hex6(hex).slice(1), 16);
    const ch = (v) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0');
    return '#' + ch(n >> 16 & 255) + ch(n >> 8 & 255) + ch(n & 255);
  };
  const roundRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Pixel art on a 16×16 grid over an s×s area (3 px per pixel on the small sheet, 6 on the large one).
  // color(i, j) returns the color of a pixel, or null for see-through
  const pixels = (ctx, x, y, s, color) => {
    const p = s / 16;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const c = color(i, j);
      if (c) { ctx.fillStyle = c; ctx.fillRect(x + i * p, y + j * p, p, p); }
    }
  };

  // Highlight that gets weaker on dark colors, so gray garbage rows don't glitter
  const shine = (base, a) => {
    const n = parseInt(base.slice(1), 16), max = Math.max(n >> 16 & 255, n >> 8 & 255, n & 255);
    return a * Math.min(1, Math.max(0.3, (max - 40) / 150));
  };

  // Helpers for the material styles below. They draw in block units (the 48 step), whatever the sheet size
  const units = (ctx, x, y, k, draw) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); draw(ctx); ctx.restore(); };
  const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  // Color between a and b (t: 0..1)
  const mix = (a, b, t) => {
    const p = rgbOf(a), q = rgbOf(b);
    return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  // Hold and garbage colors: no gold, glow or paper white on them
  const isGray = (hex) => { const c = rgbOf(hex); return Math.max(...c) - Math.min(...c) < 32; };
  // Same color with the hue turned (degrees) and the lightness moved (-1..1)
  const turned = (hex, deg, dl = 0) => {
    const [r, g, b] = rgbOf(hex).map((v) => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const l = (max + min) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const h = !d ? 0 : max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return `hsl(${h * 60 + deg},${s * 100}%,${Math.max(0, Math.min(1, l + dl)) * 100}%)`;
  };
  // Repeatable random numbers 0..1: the same block comes out on every start and on both sheet sizes
  const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const seedOf = (hex) => parseInt(hex.slice(1), 16) % 9973 + 7;
  const path = (ctx, pts) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? ctx.lineTo(pts[i], pts[i + 1]) : ctx.moveTo(pts[i], pts[i + 1]);
  };
  const face = (ctx, color, pts) => { path(ctx, pts); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
  const line = (ctx, color, w, pts) => { path(ctx, pts); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); };
  const disc = (ctx, color, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };
  const box = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const fade = (g, ...stops) => { stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
  // Plates of cooled lava; the gaps between them are the cracks
  const CRUST = [
    [3, 3, 19.5, 3, 16.7, 9, 18.6, 13.7, 10.5, 16.4, 3, 12.8],
    [26.6, 3, 45, 3, 45, 16.6, 37.8, 13.8, 34, 15.6, 24.8, 11.8],
    [3, 19.5, 10, 22.2, 13, 21.4, 16.4, 27.8, 12, 32.6, 3, 30.6],
    [18.4, 18.8, 24.6, 16.8, 33, 20.6, 30.2, 24, 31, 27.8, 24.6, 30.6, 21.6, 27],
    [38.2, 20.8, 45, 23.6, 45, 45, 41, 45, 37.2, 35.8, 32.6, 31.8, 36.8, 27.4],
    [3, 37, 13.4, 38, 20, 33.4, 25.6, 37, 31.2, 37, 34, 45, 3, 45]
  ];

  // Draws one block at point (x, y) over an s×s area. k = s / 48.
  const CELL_STYLES = {
    // Glass: vertical brightness gradient, reflection band on top, dark edge
    cam(ctx, x, y, s, base, k) {
      ctx.fillStyle = shade(base, 0.55);
      ctx.fillRect(x, y, s, s);
      const g = ctx.createLinearGradient(0, y, 0, y + s);
      g.addColorStop(0, tint(base, 0.35));
      g.addColorStop(0.5, base);
      g.addColorStop(1, shade(base, 0.78));
      ctx.fillStyle = g;
      ctx.fillRect(x + 3 * k, y + 3 * k, s - 6 * k, s - 6 * k);
      const h = ctx.createLinearGradient(0, y + 3 * k, 0, y + s * 0.48);
      h.addColorStop(0, 'rgba(255,255,255,0.55)');
      h.addColorStop(1, 'rgba(255,255,255,0.08)');
      ctx.fillStyle = h;
      roundRect(ctx, x + 6 * k, y + 5 * k, s - 12 * k, s * 0.4, 5 * k);
      ctx.fill();
    },
    // Neon: dark block, glowing colored frame
    neon(ctx, x, y, s, base, k) {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = rgba(base, 0.16);
      ctx.fillRect(x + 5 * k, y + 5 * k, s - 10 * k, s - 10 * k);
      ctx.save();
      ctx.shadowColor = base;
      ctx.shadowBlur = 7 * k;
      ctx.strokeStyle = base;
      ctx.lineWidth = 3 * k;
      ctx.strokeRect(x + 6 * k, y + 6 * k, s - 12 * k, s - 12 * k);
      ctx.restore();
      ctx.strokeStyle = tint(base, 0.6);
      ctx.lineWidth = 1 * k;
      ctx.strokeRect(x + 6 * k, y + 6 * k, s - 12 * k, s - 12 * k);
    },
    // Pixel: light top-left, dark bottom-right edge and a small shine, like 8-bit games
    piksel(ctx, x, y, s, base, k) {
      const e = 5 * k;
      ctx.fillStyle = shade(base, 0.35);
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = shade(base, 0.62);
      ctx.fillRect(x + 2 * k, y + 2 * k, s - 4 * k, s - 4 * k);
      ctx.fillStyle = tint(base, 0.38);
      ctx.fillRect(x + 2 * k, y + 2 * k, s - 4 * k - e, s - 4 * k - e);
      ctx.fillStyle = base;
      ctx.fillRect(x + 2 * k + e, y + 2 * k + e, s - 4 * k - 2 * e, s - 4 * k - 2 * e);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 2 * k + e, y + 2 * k + e, 5 * k, 5 * k);
    },
    // Candy: rounded corners, shiny jelly block
    seker(ctx, x, y, s, base, k) {
      const r = 10 * k, m = 2 * k;
      const g = ctx.createRadialGradient(x + s * 0.35, y + s * 0.3, s * 0.05, x + s / 2, y + s / 2, s * 0.75);
      g.addColorStop(0, tint(base, 0.45));
      g.addColorStop(0.55, base);
      g.addColorStop(1, shade(base, 0.62));
      ctx.fillStyle = g;
      roundRect(ctx, x + m, y + m, s - 2 * m, s - 2 * m, r);
      ctx.fill();
      ctx.strokeStyle = shade(base, 0.55);
      ctx.lineWidth = 1.5 * k;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(x + s * 0.4, y + s * 0.26, s * 0.22, s * 0.1, -0.35, 0, Math.PI * 2);
      ctx.fill();
    },
    // Metal: color-tinted brushed metal, beveled edge
    metal(ctx, x, y, s, base, k) {
      ctx.fillStyle = shade(base, 0.4);
      ctx.fillRect(x, y, s, s);
      const g = ctx.createLinearGradient(x, y, x + s, y + s);
      g.addColorStop(0, tint(base, 0.5));
      g.addColorStop(0.35, shade(base, 0.85));
      g.addColorStop(0.55, tint(base, 0.25));
      g.addColorStop(1, shade(base, 0.6));
      ctx.fillStyle = g;
      ctx.fillRect(x + 2 * k, y + 2 * k, s - 4 * k, s - 4 * k);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1 * k;
      ctx.strokeRect(x + 4.5 * k, y + 4.5 * k, s - 9 * k, s - 9 * k);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (const [px, py] of [[8, 8], [s / k - 10, 8], [8, s / k - 10], [s / k - 10, s / k - 10]]) {
        ctx.beginPath();
        ctx.arc(x + px * k, y + py * k, 1.6 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    // Arcade Gloss: four-sided bevel and a curved reflection over the whole block
    gloss(ctx, x, y, s, base, k) {
      const lit = (a) => tint(base, shine(base, a)), w = shine(base, 1);
      const o = 2 * k, e = 9 * k, a = x + o, b = y + o, c = x + s - o, d = y + s - o;
      const poly = (color, ...pts) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        pts.forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fill();
      };
      ctx.fillStyle = shade(base, 0.28);
      ctx.fillRect(x, y, s, s);
      const [ia, ib, ic, id] = [x + e, y + e, x + s - e, y + s - e];
      poly(shade(base, 0.46), [a, d], [c, d], [ic, id], [ia, id]);
      poly(shade(base, 0.64), [c, b], [c, d], [ic, id], [ic, ib]);
      poly(lit(0.2), [a, b], [a, d], [ia, id], [ia, ib]);
      poly(lit(0.45), [a, b], [c, b], [ic, ib], [ia, ib]);
      const g = ctx.createLinearGradient(0, ib, 0, id);
      g.addColorStop(0, lit(0.08));
      g.addColorStop(1, shade(base, 0.8));
      ctx.fillStyle = g;
      ctx.fillRect(ia, ib, ic - ia, id - ib);
      const h = ctx.createLinearGradient(0, b, 0, y + s * 0.56);
      h.addColorStop(0, `rgba(255,255,255,${0.5 * w})`);
      h.addColorStop(1, `rgba(255,255,255,${0.06 * w})`);
      ctx.fillStyle = h;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, b);
      ctx.lineTo(c, y + s * 0.32);
      ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.42, a, y + s * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.85 * w})`;
      ctx.beginPath();
      ctx.ellipse(x + s * 0.27, y + s * 0.25, s * 0.085, s * 0.045, -0.7, 0, Math.PI * 2);
      ctx.fill();
    },
    // 16-bit: two-step bevel and a dithered light from the top left, like a 90s console game
    bit16(ctx, x, y, s, base) {
      const lit = (a) => tint(base, shine(base, a));
      const dither = [[-0.13, 0.05], [0.13, -0.05]];
      pixels(ctx, x, y, s, (i, j) => {
        const ring = Math.min(i, j, 15 - i, 15 - j), side = i + j - 15; // side < 0: top left
        if (ring === 0) return shade(base, 0.26);
        if (ring === 1) return !side ? base : side < 0 ? lit(0.52) : shade(base, 0.48);
        if (ring === 2) return !side ? base : side < 0 ? lit(0.22) : shade(base, 0.7);
        if ((i === 4 && (j === 4 || j === 5)) || (j === 4 && i === 5)) return lit(0.85);
        const v = 0.5 - (i + j - 6) / 18 + dither[j % 2][i % 2];
        return v > 0.24 ? lit(0.12) : v < -0.24 ? shade(base, 0.86) : base;
      });
    },
    // Pixel Jelly: round pixel block, wet shine on top and light coming through at the bottom
    pixeljelly(ctx, x, y, s, base) {
      const lit = (a) => tint(base, shine(base, a));
      const cut = (j) => [3, 1, 1][Math.min(j, 15 - j)] || 0; // how much each row is cut off at the corners
      const inside = (i, j) => j >= 0 && j < 16 && i >= cut(j) && i < 16 - cut(j);
      pixels(ctx, x, y, s, (i, j) => {
        if (!inside(i, j)) return null;
        if (!inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1)) return shade(base, 0.4);
        if ((j === 2 || j === 3) && i >= 3 && i <= 6 && !(j === 3 && i === 6)) return lit(0.92);
        if ((j === 2 && i === 8) || (j === 4 && i === 3)) return lit(0.75);
        if (j >= 13 || (j === 12 && (i === 1 || i === 14))) return lit(0.42);
        if (j === 12 && i >= 9 && i <= 12) return lit(0.42);
        if (j <= 4) return lit(0.2);
        return j >= 10 || i === 14 ? shade(base, 0.84) : base;
      });
    },
    // Pastel: soft colors, a lighter square inside, thin edge
    pastel(ctx, x, y, s, base, k) {
      ctx.fillStyle = shade(base, 0.82);
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = base;
      ctx.fillRect(x + 2 * k, y + 2 * k, s - 4 * k, s - 4 * k);
      ctx.fillStyle = tint(base, 0.32);
      roundRect(ctx, x + 9 * k, y + 9 * k, s - 18 * k, s - 18 * k, 4 * k);
      ctx.fill();
    },
    // Lava Crust: cooled black plates over molten color, brightest in the middle
    lav(ctx, x, y, s, base, k) {
      const gray = isGray(base), crust = mix(shade(base, 0.3), '#17100f', gray ? 0.2 : 0.45);
      units(ctx, x, y, k, () => {
        box(ctx, '#0b0808', 0, 0, 48, 48);
        const hot = ctx.createRadialGradient(22, 23, 2, 24, 24, 31);
        box(ctx, gray ? fade(hot, tint(base, 0.12), base, shade(base, 0.7)) : fade(hot, '#fffbe6', tint(base, 0.45), base, shade(base, 0.85)), 2, 2, 44, 44);
        ctx.lineJoin = 'round';
        for (const p of CRUST) {
          path(ctx, p);
          ctx.closePath();
          ctx.strokeStyle = shade(base, 0.66);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = crust;
          ctx.fill();
          line(ctx, rgba(tint(base, 0.4), 0.4), 1, p.slice(0, 6));
        }
      });
    },
    // Stained Glass: a small rose window, panes of slightly different color held by lead
    vitray(ctx, x, y, s, base, k) {
      const lead = '#14161b';
      units(ctx, x, y, k, () => {
        box(ctx, lead, 0, 0, 48, 48);
        const pane = (deg, dl) => fade(ctx.createLinearGradient(4, 2, 42, 46), turned(base, deg, dl + 0.12), turned(base, deg, dl), turned(base, deg, dl - 0.1));
        box(ctx, pane(-5, -0.14), 2.5, 2.5, 43, 43);
        ctx.strokeStyle = lead;
        ctx.lineWidth = 2.6;
        [0, 1, 2, 3].forEach((n) => {
          const a = n * Math.PI / 2, cx = 24 + Math.cos(a) * 11.5, cy = 24 + Math.sin(a) * 11.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fillStyle = pane(n % 2 ? 5 : 0, n % 2 ? 0.06 : 0);
          ctx.fill();
          ctx.stroke();
        });
        path(ctx, [24, 14, 34, 24, 24, 34, 14, 24]);
        ctx.closePath();
        ctx.fillStyle = fade(ctx.createRadialGradient(23, 22, 1, 24, 24, 11), tint(base, shine(base, 0.85)), tint(base, shine(base, 0.4)));
        ctx.fill();
        ctx.stroke();
        line(ctx, 'rgba(255,255,255,0.16)', 0.8, [1, 47, 1, 1, 47, 1]);
      });
    },
    // Wood Inlay: dyed plank with grain, a pale star and a thin strip set into it
    kakma(ctx, x, y, s, base, k) {
      const gray = isGray(base), wood = gray ? base : mix(base, '#8f5a2c', 0.16), pale = gray ? tint(base, 0.22) : '#f3deb0';
      units(ctx, x, y, k, () => {
        box(ctx, shade(wood, 0.34), 0, 0, 48, 48);
        box(ctx, fade(ctx.createLinearGradient(0, 2, 0, 46), tint(wood, 0.16), wood, shade(wood, 0.8)), 1.5, 1.5, 45, 45);
        ctx.strokeStyle = shade(wood, 0.66);
        for (let n = 0; n < 9; n++) {
          const v = 3.5 + n * 5.1, bow = (n - 4) * 1.3;
          ctx.lineWidth = n % 3 ? 0.9 : 1.6;
          ctx.beginPath();
          ctx.moveTo(1.5, v);
          ctx.bezierCurveTo(14, v - 2 + bow, 30, v + 3 + bow, 46.5, v + 1);
          ctx.stroke();
        }
        ctx.strokeStyle = pale;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(5.5, 5.5, 37, 37);
        const star = [];
        for (let n = 0; n < 8; n++) {
          const r = n % 2 ? 5.2 : 14.5, a = n * Math.PI / 4 - Math.PI / 2;
          star.push(24 + Math.cos(a) * r, 24 + Math.sin(a) * r);
        }
        face(ctx, shade(wood, 0.38), star.map((v, i) => v + (i % 2 ? 1.2 : 0.6)));
        face(ctx, pale, star);
        for (let n = 0; n < 8; n += 2) face(ctx, shade(pale, 0.74), [24, 24, star[n * 2], star[n * 2 + 1], star[n * 2 + 2], star[n * 2 + 3]]);
      });
    },
    // Origami: a folded paper pinwheel, colored front and pale back of the sheet
    origami(ctx, x, y, s, base, k) {
      const gray = isGray(base), back = mix(base, gray ? '#a4a6ac' : '#fffaf0', gray ? 0.3 : 0.58);
      units(ctx, x, y, k, () => {
        box(ctx, shade(base, 0.24), 0, 0, 48, 48);
        const mid = [24, 2, 46, 24, 24, 46, 2, 24], corner = [46, 2, 46, 46, 2, 46, 2, 2], tone = [1, 0.8, 0.66, 0.9];
        for (let n = 0; n < 4; n++) {
          const mx = mid[n * 2], my = mid[n * 2 + 1], cx = corner[n * 2], cy = corner[n * 2 + 1], p = (n * 2 + 2) % 8;
          face(ctx, shade(back, [1, 0.9, 0.78, 0.94][n]), [24, 24, cx, cy, mid[p], mid[p + 1]]);
          // shadow of the raised flap on the pale paper
          face(ctx, rgba(shade(base, 0.35), 0.4), [24, 24, cx, cy, cx + (mid[p] - cx) * 0.3, cy + (mid[p + 1] - cy) * 0.3]);
          const g = ctx.createLinearGradient(mx, my, (24 + cx) / 2, (24 + cy) / 2);
          face(ctx, fade(g, shade(base, tone[n] * 0.86), n ? shade(base, tone[n]) : tint(base, 0.14)), [24, 24, mx, my, cx, cy]);
          line(ctx, rgba(tint(base, 0.7), gray ? 0.25 : 0.7), 0.8, [24, 24, cx, cy]);
        }
      });
    },
    // Circuit Board: colored board, gold lines and pads, a black chip with a lit window
    devre(ctx, x, y, s, base, k) {
      const gray = isGray(base), gold = gray ? tint(base, 0.3) : '#ffe3a0', dark = gray ? shade(base, 0.35) : '#12141a';
      units(ctx, x, y, k, () => {
        box(ctx, shade(base, 0.32), 0, 0, 48, 48);
        box(ctx, fade(ctx.createLinearGradient(0, 0, 48, 48), tint(base, 0.08), shade(base, 0.8)), 1.5, 1.5, 45, 45);
        for (let n = 0; n < 4; n++) {
          ctx.save();
          ctx.translate(24, 24);
          ctx.rotate(n * Math.PI / 2);
          line(ctx, gold, 1.7, [-5, -10, -5, -14, -9, -18, -17.5, -18]);
          line(ctx, gold, 1.7, [5, -10, 5, -22.5]);
          disc(ctx, gold, -17.5, -18, 3);
          disc(ctx, shade(base, 0.35), -17.5, -18, 1.2);
          ctx.restore();
        }
        box(ctx, dark, 13, 13, 22, 22);
        box(ctx, gray ? shade(base, 0.6) : '#343842', 13, 13, 22, 1.6);
        box(ctx, fade(ctx.createRadialGradient(24, 24, 1, 24, 24, 9), gray ? base : tint(base, 0.8), gray ? shade(base, 0.8) : tint(base, 0.1)), 18, 18, 12, 12);
      });
    },
    // Galaxy: two spiral arms around a bright core, stars in deep space
    galaksi(ctx, x, y, s, base, k) {
      const gray = isGray(base), rnd = seeded(seedOf(base)), start = rnd() * Math.PI, space = mix(shade(base, 0.22), '#0a0820', gray ? 0.2 : 0.5);
      units(ctx, x, y, k, () => {
        box(ctx, '#05050c', 0, 0, 48, 48);
        box(ctx, space, 1, 1, 46, 46);
        box(ctx, fade(ctx.createRadialGradient(24, 24, 2, 24, 24, 30), base, rgba(base, 0.55), rgba(base, 0)), 1, 1, 46, 46);
        ctx.lineCap = 'round';
        for (let arm = 0; arm < 2; arm++) for (let part = 0; part < 4; part++) { // wide and soft near the core, thin at the tip
          const pts = [];
          for (let n = 0; n < 8; n++) {
            const t = (part + n / 7) / 4, r = 3 + t * 18, a = start + arm * Math.PI + t * 3.6;
            pts.push(24 + Math.cos(a) * r, 24 + Math.sin(a) * r * 0.88);
          }
          line(ctx, rgba(tint(base, 0.2), 0.45), 7.5 - part, pts);
          line(ctx, tint(base, shine(base, 0.72 - part * 0.13)), 3.4 - part * 0.6, pts);
        }
        disc(ctx, fade(ctx.createRadialGradient(24, 24, 0, 24, 24, 8), gray ? tint(base, 0.4) : '#ffffff', rgba(tint(base, 0.6), 0)), 24, 24, 8);
        for (let n = 0; n < 11; n++) disc(ctx, `rgba(255,255,255,${gray ? 0.3 : 0.9})`, 3 + rnd() * 42, 3 + rnd() * 42, n % 4 ? 0.7 : 1.2);
      });
    },
    // Embroidery: slanted satin stitches on cloth, a pale running stitch around them
    nakis(ctx, x, y, s, base, k) {
      const gray = isGray(base), thread = [tint(base, shine(base, 0.26)), base, shade(base, 0.8)];
      units(ctx, x, y, k, () => {
        box(ctx, shade(base, 0.26), 0, 0, 48, 48);
        box(ctx, shade(base, 0.52), 1.5, 1.5, 45, 45);
        ctx.lineCap = 'round';
        for (let n = 0; n < 11; n++) for (let half = 0; half < 2; half++) {
          const v = 7.5 + n * 3.1, dir = half ? 1 : -1, end = 24 + dir * 14.5;
          line(ctx, shade(base, 0.45), 3.2, [24 + dir * 1.2, v + 3.4, end, v - 1.6]);
          line(ctx, thread[(n + half) % 3], 2.2, [24 + dir * 1.2, v + 2.8, end, v - 2.2]);
        }
        ctx.strokeStyle = gray ? tint(base, 0.25) : mix(base, '#fff6e0', 0.78);
        ctx.lineWidth = 1.7;
        ctx.setLineDash([4, 3.4]);
        ctx.strokeRect(4.6, 4.6, 38.8, 38.8);
      });
    },
    // Paper Lantern: round lantern with bamboo ribs, lit from inside
    fener(ctx, x, y, s, base, k) {
      const gray = isGray(base), wood = gray ? shade(base, 0.4) : '#2b1713';
      units(ctx, x, y, k, () => {
        box(ctx, shade(base, 0.24), 0, 0, 48, 48);
        ctx.beginPath();
        ctx.moveTo(12, 5);
        ctx.bezierCurveTo(-2, 14, -2, 34, 12, 43);
        ctx.lineTo(36, 43);
        ctx.bezierCurveTo(50, 34, 50, 14, 36, 5);
        ctx.closePath();
        const g = ctx.createRadialGradient(24, 27, 2, 24, 25, 25);
        ctx.fillStyle = gray ? fade(g, tint(base, 0.12), base, shade(base, 0.7)) : fade(g, '#fff6cf', mix(base, '#ffe9a8', 0.5), base, shade(base, 0.78));
        ctx.fill();
        ctx.strokeStyle = rgba(shade(base, 0.45), 0.75);
        ctx.lineWidth = 1.3;
        for (const [v, half] of [[11, 18.5], [17.5, 21.3], [24, 22.4], [30.5, 21.3], [37, 18.5]]) {
          ctx.beginPath();
          ctx.moveTo(24 - half, v);
          ctx.quadraticCurveTo(24, v + 3.6, 24 + half, v);
          ctx.stroke();
        }
        for (const v of [2.5, 41]) {
          box(ctx, wood, 11, v, 26, 4.5);
          box(ctx, gray ? base : '#f0c265', 11, v ? v + 1.6 : v, 26, 1.1);
        }
      });
    },
    // Holo Foil: crinkled foil that runs through the neighboring hues, with a silver edge
    holo(ctx, x, y, s, base, k) {
      const gray = isGray(base), turn = gray ? 0 : 9, up = gray ? 0.05 : 0.12;
      units(ctx, x, y, k, () => {
        box(ctx, shade(base, 0.3), 0, 0, 48, 48);
        const g = fade(ctx.createLinearGradient(4, 0, 44, 48), turned(base, -turn, up), turned(base, 0, -0.06), turned(base, turn, up), turned(base, 0, 0),
          turned(base, -turn, -0.08), turned(base, 0, up), turned(base, turn, -0.05));
        box(ctx, g, 1.5, 1.5, 45, 45);
        // facets of a diamond grid, each one catches the light differently
        const rnd = seeded(41), cell = 11.25;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
          const a = 1.5 + i * cell, b = 1.5 + j * cell, m = cell / 2;
          const lit = rnd() * (gray ? 0.16 : 0.5), dim = rnd() * 0.22;
          face(ctx, `rgba(${(i + j) % 2 ? '215,245,255' : '255,225,245'},${lit})`, [a, b + m, a + m, b, a + m, b + cell]);
          face(ctx, `rgba(10,5,40,${dim})`, [a + m, b, a + cell, b + m, a + m, b + cell]);
        }
        if (!gray) face(ctx, 'rgba(255,255,255,0.32)', [28, 1.5, 36, 1.5, 9, 46.5, 1.5, 46.5]);
        ctx.strokeStyle = gray ? tint(base, 0.18) : mix(base, '#f4f7ff', 0.75);
        ctx.lineWidth = 1.6;
        ctx.strokeRect(2.3, 2.3, 43.4, 43.4);
      });
    },
    // Ink Brush: one round brush stroke with a dry tail on rice paper
    firca(ctx, x, y, s, base, k) {
      const gray = isGray(base), paper = gray ? mix(base, '#8d8a84', 0.35) : '#f2e9d6', ink = gray ? shade(base, 0.5) : base, rnd = seeded(97);
      units(ctx, x, y, k, () => {
        box(ctx, gray ? shade(base, 0.35) : '#4d4538', 0, 0, 48, 48);
        box(ctx, paper, 1.5, 1.5, 45, 45);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.arc(24, 25, 13, -1.25, 3);
        ctx.stroke();
        for (let n = 0; n < 9; n++) { // the hairs of the brush: a darker trace in the wet part, then a dry tail
          const r = 7.9 + n * 1.28;
          ctx.strokeStyle = ink;
          ctx.lineWidth = n % 3 === 1 ? 0.7 : 1.35;
          ctx.beginPath();
          ctx.arc(24, 25, r, 2.9, 3.5 + rnd() * 1.1);
          ctx.stroke();
          if (n % 3 !== 1) continue;
          ctx.strokeStyle = shade(ink, 0.76);
          ctx.beginPath();
          ctx.arc(24, 25, r, -1.1 + rnd() * 0.5, 2.6 + rnd());
          ctx.stroke();
        }
        disc(ctx, ink, 8, 7.5, 1.7);
        disc(ctx, ink, 12.5, 5, 0.9);
      });
    }
  };

  // colors: 10 colors (Z L O S I J T hold garbage dark-garbage). onlyHd: small sheet only (for preview)
  function styledSheet(style, colors, onlyHd) {
    const draw = CELL_STYLES[style];
    const build = (size) => {
      const k = size / 256, stride = 48 * k;
      const [c, ctx] = canvas(size, size, true);
      colors.forEach((hex, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        const x0 = col * stride, y0 = row * stride;
        const base = hex6(hex);
        // Edge extension first (right column / bottom row), then the actual block
        const w = col === 4 ? size - x0 : stride, h = row === 1 ? size - y0 : stride;
        if (w > stride || h > stride) {
          const [t, tctx] = canvas(Math.round(stride), Math.round(stride), true);
          draw(tctx, 0, 0, stride, base, k);
          ctx.drawImage(t, x0, y0, w, h);
          ctx.clearRect(x0, y0, stride, stride);
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, stride, stride);
        ctx.clip();
        draw(ctx, x0, y0, stride, base, k);
        ctx.restore();
      });
      return c.toDataURL('image/png');
    };
    return onlyHd ? { type: 'tetrio', hd: build(256) } : { type: 'tetrio', hd: build(256), uhd: onlyHd ? null : build(512) };
  }

  // ---------------------------------------------------------------- garbage blocks
  // Sent to the game: one garbage block and one dark garbage block (96×96, twice the 48 step incl. the 1px gap).
  // 'tetrio-black' is not drawn: inject.js makes it from the game's own piece texture (here it's only a preview).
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

  // One garbage block in several colors (preview of "Color by height")
  function fadeTiles(img, colors, size) {
    const [, ctx] = canvas(size, size);
    ctx.drawImage(img, 0, 0, size, size);
    const d = ctx.getImageData(0, 0, size, size), levels = levelsOf(d.data, true);
    return colors.map((color) => {
      const [t, tctx] = canvas(size, size);
      paintLevels(d.data, levels, rampOf(color, false));
      tctx.putImageData(d, 0, 0);
      return t;
    });
  }

  const GB = 96;
  const GARBAGE_DRAW = {
    // Black version of the TETR.IO piece (preview; in game it is made from the real texture)
    'tetrio-black'(ctx, s, dark) {
      const k = s / 48, m = dark ? 0.6 : 1;
      ctx.fillStyle = shade('#3c3c3c', m); ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = shade('#151515', m); ctx.fillRect(4 * k, 4 * k, s - 8 * k, s - 8 * k);
      ctx.strokeStyle = shade('#262626', m); ctx.lineWidth = 1.2 * k;
      ctx.strokeRect(11 * k, 11 * k, s - 22 * k, s - 22 * k);
    },
    // Garbage-gray version of the TETR.IO piece (preview)
    'tetrio-gray'(ctx, s, dark) {
      const k = s / 48, m = dark ? 0.62 : 1;
      ctx.fillStyle = shade('#7c7c7c', m); ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = shade('#4a4a4a', m); ctx.fillRect(4 * k, 4 * k, s - 8 * k, s - 8 * k);
      ctx.strokeStyle = shade('#616161', m); ctx.lineWidth = 1.2 * k;
      ctx.strokeRect(11 * k, 11 * k, s - 22 * k, s - 22 * k);
    },
    // Red version of the TETR.IO piece (preview)
    'tetrio-red'(ctx, s, dark) {
      const k = s / 48, m = dark ? 0.62 : 1;
      ctx.fillStyle = shade('#b42428', m); ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = shade('#661417', m); ctx.fillRect(4 * k, 4 * k, s - 8 * k, s - 8 * k);
      ctx.strokeStyle = shade('#8c1c1f', m); ctx.lineWidth = 1.2 * k;
      ctx.strokeRect(11 * k, 11 * k, s - 22 * k, s - 22 * k);
    },
    'siyah'(ctx, s, dark) {
      const k = s / 48;
      ctx.fillStyle = dark ? '#1c1d21' : '#2a2c32'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = dark ? '#050506' : '#0b0b0d'; ctx.fillRect(2 * k, 2 * k, s - 4 * k, s - 4 * k);
    },
    'tarama'(ctx, s, dark) {
      const k = s / 48;
      ctx.fillStyle = dark ? '#33353b' : '#4c4f57'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = dark ? '#24262b' : '#383a41'; ctx.fillRect(2 * k, 2 * k, s - 4 * k, s - 4 * k);
      ctx.save();
      ctx.beginPath(); ctx.rect(2 * k, 2 * k, s - 4 * k, s - 4 * k); ctx.clip();
      ctx.strokeStyle = dark ? '#3d4046' : '#5b5e67'; ctx.lineWidth = 3 * k;
      for (let d = -s; d < s * 2; d += 9 * k) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d - s, s); ctx.stroke(); }
      ctx.restore();
    },
    'acik'(ctx, s, dark) {
      const k = s / 48;
      ctx.fillStyle = dark ? '#9a9ea8' : '#b9bdc6'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = dark ? '#b4b8c0' : '#d6d9df'; ctx.fillRect(2 * k, 2 * k, s - 4 * k, s - 4 * k);
    },
    'kirmizi'(ctx, s, dark) {
      const k = s / 48;
      ctx.fillStyle = dark ? '#3a1216' : '#561a20'; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = dark ? '#240a0d' : '#35100f'; ctx.fillRect(2 * k, 2 * k, s - 4 * k, s - 4 * k);
      ctx.strokeStyle = dark ? '#5c1c22' : '#8a2a32'; ctx.lineWidth = 2 * k;
      ctx.strokeRect(8 * k, 8 * k, s - 16 * k, s - 16 * k);
    }
  };
  const GARBAGE_PRESETS = Object.keys(GARBAGE_DRAW);
  // The game's piece in your own color (preview)
  const drawPiece = (color) => (ctx, s, dark) => {
    const k = s / 48, m = dark ? 0.6 : 1;
    ctx.fillStyle = shade(color, 1.2 * m); ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = shade(color, 0.6 * m); ctx.fillRect(4 * k, 4 * k, s - 8 * k, s - 8 * k);
    ctx.strokeStyle = shade(color, 0.85 * m); ctx.lineWidth = 1.2 * k;
    ctx.strokeRect(11 * k, 11 * k, s - 22 * k, s - 22 * k);
  };

  // preset: one of GARBAGE_DRAW, or '#rrggbb' = the game's piece in that color
  function garbageTiles(preset, size = GB) {
    const draw = GARBAGE_DRAW[preset] || drawPiece(preset);
    const one = (dark) => {
      const [c, ctx] = canvas(size, size);
      draw(ctx, size, dark);
      return c.toDataURL('image/png');
    };
    return { tile: one(false), tileDark: one(true) };
  }

  // The user's image: cropped to a square and scaled to 96px; darkened by 60% for dark garbage
  async function garbageFromFile(blob) {
    const { img, url } = await loadImage(blob);
    try {
      const w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
      const one = (dark) => {
        const [c, ctx] = canvas(GB, GB);
        ctx.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, GB, GB);
        if (dark) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.globalCompositeOperation = 'source-atop'; ctx.fillRect(0, 0, GB, GB); }
        return c.toDataURL('image/png');
      };
      return { tile: one(false), tileDark: one(true), format: `${w}×${h}` };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return {
    process, SIZES, flatSheet, monoColors, shade, recolorGhostSheet,
    styledSheet, CELL_STYLES, garbageTiles, garbageFromFile, GARBAGE_PRESETS, toneCell, fadeTiles
  };
})();

if (typeof window !== 'undefined') window.SkinLib = SkinLib;
