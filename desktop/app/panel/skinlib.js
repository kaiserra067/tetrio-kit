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
        // SVG'lerde naturalWidth 0 olabilir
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

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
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
        const type = forceType || (outsideCoverage(img, kind) > 0.01 ? 'connected' : 'tetrio');
        const sheet = sheetFromSquare(img, kind, type);
        const label = type === 'connected' ? 'Connected' : 'TETR.IO simple format';
        return { [kind]: sheet, format: `${label} (${w}×${h})`, width: w, height: h };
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
  function flatSheet(colors, edge = 0) {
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
    return { type: 'tetrio', hd: build(256), uhd: build(512) };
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
    // Pastel: soft colors, a lighter square inside, thin edge
    pastel(ctx, x, y, s, base, k) {
      ctx.fillStyle = shade(base, 0.82);
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = base;
      ctx.fillRect(x + 2 * k, y + 2 * k, s - 4 * k, s - 4 * k);
      ctx.fillStyle = tint(base, 0.32);
      roundRect(ctx, x + 9 * k, y + 9 * k, s - 18 * k, s - 18 * k, 4 * k);
      ctx.fill();
    }
  };

  // colors: 10 colors (Z L O S I J T hold garbage dark-garbage). onlyHd: small sheet only (for preview)
  function styledSheet(style, colors, onlyHd) {
    const draw = CELL_STYLES[style];
    const build = (size) => {
      const k = size / 256, stride = 48 * k;
      const [c, ctx] = canvas(size, size);
      colors.forEach((hex, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        const x0 = col * stride, y0 = row * stride;
        const base = hex6(hex);
        // Edge extension first (right column / bottom row), then the actual block
        const w = col === 4 ? size - x0 : stride, h = row === 1 ? size - y0 : stride;
        if (w > stride || h > stride) {
          const [t, tctx] = canvas(Math.round(stride), Math.round(stride));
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
    return onlyHd ? { type: 'tetrio', hd: build(256) } : { type: 'tetrio', hd: build(256), uhd: build(512) };
  }

  // ---------------------------------------------------------------- garbage blocks
  // Sent to the game: one garbage block and one dark garbage block (96×96, twice the 48 step incl. the 1px gap).
  // 'tetrio-black' is not drawn: inject.js makes it from the game's own piece texture (here it's only a preview).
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

  function garbageTiles(preset, size = GB) {
    const one = (dark) => {
      const [c, ctx] = canvas(size, size);
      GARBAGE_DRAW[preset](ctx, size, dark);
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
    styledSheet, CELL_STYLES, garbageTiles, garbageFromFile, GARBAGE_PRESETS, toneCell
  };
})();

if (typeof window !== 'undefined') window.SkinLib = SkinLib;
