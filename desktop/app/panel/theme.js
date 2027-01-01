// "Board" tab > Design: the HOLD / NEXT panels, the board's frame and its background in one style.
// Settings are kept in chrome.storage.local.theme:
// { id, queue, board, frame: [top, bottom], bg: [top, bottom], cell, color, own }
//   id     'default' (the game's own) | a built-in design | 'own'
//   queue  512×512 sheet in the layout of the game's queue.png: NEXT at (2, 2) and HOLD at (2, 148), 474×142 each.
//          The first 77 lines of a panel are its title; lines 85-91 are stretched to the height needed.
//   board  512×512 sheet in the layout of the game's board.png, with only the background, the frame and the side bars
//   cell, color  the design's own grid, used while the grid style is "Game"
//   own    your design: { image, sheet, top, bottom, head, text }
(() => {
  // frame / bg: colors at the top and the bottom of the board; edge: the frame's outer, middle and inner line
  const THEMES = [
    { id: 'default', name: 'Game', sub: 'the game\'s own' },
    {
      id: 'neon', name: 'Neon', sub: 'synthwave night', bg: ['#000000', '#1a0630'], grid: 'lines', color: '#8a5cff',
      edge: [['#a6f6ff', '#29e6ff', '#0e8fb0'], ['#ffa6e0', '#ff3dbb', '#8f1668']]
    },
    {
      id: 'sakura', name: 'Sakura', sub: 'cherry blossoms', bg: ['#000000', '#1f0814'], grid: 'dots', color: '#ff9dc0',
      edge: [['#ffffff', '#ffd3e1', '#ff9dc0'], ['#ffe3ee', '#ff9dc0', '#c2507f']]
    },
    {
      id: 'royal', name: 'Royal', sub: 'gold on marble', bg: ['#000000', '#140d03'], grid: 'diamonds', color: '#d9ab4a',
      edge: [['#fff3c4', '#e9bd55', '#8a5d14'], ['#f6dc8f', '#c9943a', '#6d470c']]
    },
    {
      id: 'pixel', name: 'Pixel', sub: '8-bit sky', bg: ['#000000', '#060c34'], grid: 'boxes', color: '#6ea8ff',
      edge: [['#e6f6ff', '#8fd0ff', '#2f5fd0'], ['#b8f0b0', '#4fce6a', '#1b7a3c']]
    },
    { id: 'own', name: 'Your own', sub: 'your picture and colors' }
  ];
  const OWN = { image: null, sheet: false, top: '#59a8ff', bottom: '#9460c2', head: '#1b2238', text: '#ffffff' };
  const PANEL = { next: 2, hold: 148 }; // where each panel starts on the sheet
  const W = 474, H = 142, TITLE = 77;

  let theme = { id: 'default', own: { ...OWN } };

  const newCanvas = (w, h = w) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const hexOf = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  // A light, a middle and a dark line from one color
  const edgeOf = (hex) => [hexOf(mix(rgb(hex), [255, 255, 255], 0.5)), hex, hexOf(mix(rgb(hex), [0, 0, 0], 0.45))];

  // ---- The board's frame, side bars and background
  // The game's frame is 9 px thick with 9 px cut off the bottom corners. The normal board has a small one that the game
  // stretches (27×18), the winter event board a large one (252×252); both places are filled, so one sheet works for both.
  function boardSheet(edge, bg) {
    const c = newCanvas(512), ctx = c.getContext('2d');
    const top = edge[0].map(rgb), bottom = edge[1].map(rgb);
    const clamp = (v) => Math.max(0, Math.min(1, v));
    // sides: which outer sides there are ('l', 'r'); a bar is filled with black next to its side
    const frame = (x0, y0, w, h, sides) => {
      const img = ctx.createImageData(w, h), p = img.data;
      const l = sides.includes('l'), r = sides.includes('r');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const down = h - y - 0.5, dl = x + 0.5, dr = w - x - 0.5;
        const cutL = (dl + down - 9) / Math.SQRT2, cutR = (dr + down - 9) / Math.SQRT2;
        const out = Math.min(down, l ? Math.min(dl, cutL) : 99, r ? Math.min(dr, cutR) : 99); // distance from the outside
        const i = (y * w + x) * 4;
        const side = l && r ? Math.min(dl, dr) : l ? dl : dr; // distance from the frame's side
        let a = clamp(out + 0.5);
        if (y < h - 9 && side > 9) { // inside: empty on the board, black for the first 9 px of a bar
          if (!(l && r) && side < 18) p[i + 3] = 218;
          continue;
        }
        if (!(l && r)) a *= clamp((27 - down - side) / Math.SQRT2 + 0.5); // the slanted end of a bar
        const t = clamp(y / Math.max(1, h - 10));
        const band = Math.min(2, Math.max(0, Math.floor(out / 3)));
        mix(top[band], bottom[band], t).forEach((v, k) => { p[i + k] = v; });
        p[i + 3] = Math.round(255 * a);
      }
      ctx.putImageData(img, x0, y0);
    };
    frame(111, 2, 27, 18, 'lr');
    frame(142, 2, 27, 18, 'l');
    frame(173, 2, 27, 18, 'r');
    frame(258, 258, 252, 252, 'lr');
    ctx.drawImage(c, 111, 2, 89, 1, 111, 0, 89, 2); // 2 px more above, as in the game's sheet
    ctx.drawImage(c, 258, 258, 252, 1, 258, 256, 252, 2);
    for (const [x, y, s, from, len] of [[0, 0, 20, 2, 16], [256, 0, 256, 2, 252]]) {
      const g = ctx.createLinearGradient(0, y + from, 0, y + from + len);
      g.addColorStop(0, bg[0]);
      g.addColorStop(1, bg[1]);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, s, s);
    }
    return c;
  }

  // ---- A plain HOLD / NEXT sheet: for your own design, with a picture or a color in the title
  const outline = (ctx, kind, inner) => {
    const q = inner ? 9 : 0, y0 = inner ? TITLE : 0, cut = inner ? 41 : 46;
    const pts = [[q, y0], [W - q, y0], [W - q, H - q], [q, H - q]];
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (kind === 'next' && i === 2) { ctx.lineTo(x, y - cut); ctx.lineTo(x - cut, y); }
      else if (kind === 'hold' && i === 3) { ctx.lineTo(x + cut, y); ctx.lineTo(x, y - cut); }
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };
  function plainQueue({ top, head, text }, picture) {
    const c = newCanvas(512), ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (const [kind, y] of Object.entries(PANEL)) {
      ctx.save();
      ctx.translate(2, y);
      ctx.fillStyle = top;
      outline(ctx, kind, false);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      outline(ctx, kind, true);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0,0,0,0.855)';
      ctx.fill();
      ctx.beginPath();
      ctx.rect(4, 4, W - 8, TITLE - 8);
      ctx.clip();
      ctx.fillStyle = head;
      ctx.fillRect(0, 0, W, TITLE);
      if (picture) {
        const w = picture.naturalWidth, h = picture.naturalHeight, k = Math.max(W / w, TITLE / h);
        ctx.drawImage(picture, (W - w * k) / 2, (TITLE - h * k) / 2, w * k, h * k);
      }
      ctx.font = '700 54px ' + getComputedStyle(document.documentElement).getPropertyValue('--display');
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      if (picture) ctx.strokeText(kind.toUpperCase(), 17, TITLE / 2 + 2);
      ctx.fillStyle = text;
      ctx.fillText(kind.toUpperCase(), 17, TITLE / 2 + 2);
      ctx.restore();
    }
    return c;
  }

  // The finished settings of a design
  async function build(id, own) {
    if (id === 'default') return { id, own };
    if (id === 'own') {
      const picture = own.image ? await loadImg(own.image) : null;
      return {
        id, own,
        queue: own.sheet && picture ? own.image : plainQueue(own, picture).toDataURL('image/png'),
        board: boardSheet([edgeOf(own.top), edgeOf(own.bottom)], ['#000000', '#000000']).toDataURL('image/png'),
        frame: [own.top, own.bottom], bg: ['#000000', '#000000'], cell: GridCells.url('lines'), color: own.top
      };
    }
    const t = THEMES.find((x) => x.id === id);
    const c = newCanvas(512);
    c.getContext('2d').drawImage(await loadImg(`presets/themes/${id}.png`), 0, 0);
    return {
      id, own,
      queue: c.toDataURL('image/png'), board: boardSheet(t.edge, t.bg).toDataURL('image/png'),
      frame: [t.edge[0][1], t.edge[1][1]], bg: t.bg, cell: GridCells.url(t.grid), color: t.color
    };
  }

  // ---- Previews
  // A panel drawn h high, as the game does it: only the plain lines under the title are stretched
  const drawPanel = (ctx, sheet, kind, x, y, h, k) => {
    const s = PANEL[kind];
    ctx.drawImage(sheet, 2, s, W, 85, x, y, W * k, 85 * k);
    ctx.drawImage(sheet, 2, s + 86, W, 4, x, y + 85 * k - 0.5, W * k, (h - 135) * k + 1);
    ctx.drawImage(sheet, 2, s + 92, W, 50, x, y + (h - 50) * k, W * k, 50 * k);
  };
  const COLORS = { z: '#e0525c', l: '#e8893c', o: '#e8c547', s: '#6cc34f', i: '#45c3d9', j: '#4e6fd6', t: '#a05bd1' };
  const CELLS = { z: [0, 0], l: [1, 0], o: [2, 0], s: [3, 0], i: [4, 0], j: [0, 1], t: [1, 1] };
  const SHAPES = { t: [[1, 0], [0, 1], [1, 1], [2, 1]], l: [[2, 0], [0, 1], [1, 1], [2, 1]], o: [[0, 0], [1, 0], [0, 1], [1, 1]], z: [[0, 0], [1, 0], [1, 1], [2, 1]], i: [[0, 0], [1, 0], [2, 0], [3, 0]] };
  const block = (ctx, skin, m, x, y, s) => {
    if (skin) {
      const u = skin.naturalWidth / 256, [cx, cy] = CELLS[m];
      ctx.drawImage(skin, (cx * 48 + 1) * u, (cy * 48 + 1) * u, 46 * u, 46 * u, x, y, s, s);
    } else {
      ctx.fillStyle = COLORS[m];
      ctx.fillRect(x, y, s, s);
    }
  };
  const piece = (ctx, skin, m, cx, cy, s) => {
    const w = Math.max(...SHAPES[m].map((p) => p[0])) + 1, h = Math.max(...SHAPES[m].map((p) => p[1])) + 1;
    for (const [x, y] of SHAPES[m]) block(ctx, skin, m, cx + (x - w / 2) * s, cy + (y - h / 2) * s, s);
  };
  const GAME = { top: '#ffffff', head: '#ffffff', text: '#000000' }; // roughly the game's own look, drawn here

  // The whole look: HOLD, the lower part of a board, NEXT
  // (drawn only while it can be seen: the panel opens on another tab)
  let drawing = 0, visible = false, waiting = true;
  async function drawScene() {
    waiting = !visible;
    if (waiting) return;
    const run = ++drawing, cv = $('themePreview');
    const white = ['#ffffff', '#ffffff', '#ffffff'];
    const [queue, board, skin, cell, grid] = await Promise.all([
      theme.queue ? loadImg(theme.queue) : plainQueue(GAME), theme.board ? loadImg(theme.board) : boardSheet([white, white], ['#000000', '#000000']),
      currentSkinSheet().catch(() => null), loadImg(theme.cell || GridCells.url('lines')), GridCells.inUse(theme.color).catch(() => null)
    ]);
    if (run !== drawing || !queue || !board) return;
    const ctx = cv.getContext('2d'), k = cv.width / 1930, s = 92 * k, B = cv.height - 14 * k;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingQuality = 'high';
    const x0 = 496 * k, y0 = 0, w = 920 * k, h = B - 9 * k;
    ctx.drawImage(board, 2, 2, 16, 16, x0, y0, w, h);
    if (GridCells.background()) { ctx.fillStyle = GridCells.background(); ctx.fillRect(x0, y0, w, h); }
    let g = grid;
    if (!g) { // the design's own grid in its color
      g = newCanvas(cell.naturalWidth);
      const gx = g.getContext('2d');
      gx.drawImage(cell, 0, 0);
      gx.globalCompositeOperation = 'source-in';
      gx.fillStyle = GridCells.color() || theme.color || '#ffffff';
      gx.fillRect(0, 0, g.width, g.height);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    ctx.globalAlpha = 0.3;
    const n = g.width / 92;
    for (let y = h - n * s; y > -n * s; y -= n * s) for (let x = 0; x < 10; x += n) ctx.drawImage(g, x0 + x * s, y, n * s, n * s);
    ctx.restore();
    ['jjjoo.ssii', '.jzzo.lsst', '....z.l.tt'].forEach((row, r) => [...row].forEach((m, x) => { if (m !== '.') block(ctx, skin, m, x0 + x * s, h - (r + 1) * s, s); }));
    piece(ctx, skin, 't', x0 + 5.5 * s, h - 7 * s, s);
    // the frame, stretched like in the game
    const f = [111, 2, 27, 18], q = 9 * k;
    ctx.drawImage(board, f[0], f[1], 9, 9, x0 - q, y0, q, h);
    ctx.drawImage(board, f[0] + 18, f[1], 9, 9, x0 + w, y0, q, h);
    ctx.drawImage(board, f[0], f[1] + 9, 9, 9, x0 - q, h, q, q);
    ctx.drawImage(board, f[0] + 9, f[1] + 9, 9, 9, x0, h, w, q);
    ctx.drawImage(board, f[0] + 18, f[1] + 9, 9, 9, x0 + w, h, q, q);
    drawPanel(ctx, queue, 'hold', 4 * k, 10 * k, 380, k);
    drawPanel(ctx, queue, 'next', 1452 * k, 10 * k, 900, k);
    piece(ctx, skin, 'i', 241 * k, 228 * k, s);
    ['l', 'z', 'o'].forEach((m, i) => piece(ctx, skin, m, 1689 * k, (215 + i * 270) * k, s));
  }

  const box = $('themes');
  const cards = new Map();
  for (const t of THEMES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset theme';
    b.dataset.theme = t.id;
    const cv = newCanvas(W, 196);
    const nm = document.createElement('b');
    nm.textContent = t.name;
    const sub = document.createElement('small');
    sub.textContent = t.sub;
    b.append(cv, nm, sub);
    b.addEventListener('click', () => pick(t.id));
    box.appendChild(b);
    cards.set(t.id, cv);
  }
  async function drawCard(id) {
    const cv = cards.get(id), ctx = cv.getContext('2d'), own = theme.own;
    const sheet = id === 'default' ? plainQueue(GAME)
      : id === 'own' ? (own.sheet && own.image ? await loadImg(own.image) : plainQueue(own, own.image ? await loadImg(own.image) : null))
        : await loadImg(`presets/themes/${id}.png`);
    if (!sheet || own !== theme.own) return; // changed in the meantime: drawn again
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawPanel(ctx, sheet, 'hold', 0, 0, 196, 1);
    piece(ctx, null, { neon: 'z', sakura: 'o', royal: 'l', pixel: 'i', own: 't', default: 't' }[id], W / 2, 131, 36);
  }

  let cardsDrawn = false;
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && waiting) drawScene();
    if (visible && !cardsDrawn) { cardsDrawn = true; THEMES.forEach((t) => drawCard(t.id)); }
  }).observe($('themePreview'));

  function render() {
    box.querySelectorAll('.theme').forEach((b) => b.classList.toggle('active', b.dataset.theme === theme.id));
    $('themeOwn').hidden = theme.id !== 'own';
    const o = theme.own;
    $('themeTop').value = o.top;
    $('themeBottom').value = o.bottom;
    $('themeHead').value = o.head;
    $('themeText').value = o.text;
    $('themePictureOff').hidden = !o.image;
    $('themeHead').disabled = !!o.image;
    $('themeText').disabled = o.sheet;
    drawScene();
  }

  let applying = 0;
  async function apply(id, own, msg) {
    const run = ++applying;
    theme = { ...theme, id, own }; // a change right after this one builds on it
    const next = await build(id, own);
    if (run !== applying) return; // something else was picked in the meantime
    theme = next;
    PanelSync.mine('theme', theme);
    await chrome.storage.local.set({ theme });
    setMsg(msg || 'Design saved. Reload the TETR.IO tab.', 'ok');
    render();
    if (id === 'own') drawCard('own');
  }
  const pick = (id) => apply(id, theme.own, id === 'default' ? 'The game\'s own design is back. Reload the TETR.IO tab.' : '');
  for (const [el, key] of [['themeTop', 'top'], ['themeBottom', 'bottom'], ['themeHead', 'head'], ['themeText', 'text']]) {
    $(el).addEventListener('change', () => apply('own', { ...theme.own, [key]: $(el).value.toLowerCase() }));
  }
  $('themePictureOff').addEventListener('click', () => apply('own', { ...theme.own, image: null, sheet: false }));

  // Upload: a square sheet in the layout of the template (it is empty at the right and at the bottom) is used as it is;
  // any other picture goes behind the titles
  async function handleFile(file) {
    $('themeFile').value = '';
    if (!file) return;
    let bmp;
    try {
      bmp = await createImageBitmap(file);
    } catch (_) {
      setMsg('Couldn\'t read that image.', 'err');
      return;
    }
    const w = bmp.width, h = bmp.height;
    let c = newCanvas(512), sheet = false;
    if (w === h && [512, 1024, 2048].includes(w)) {
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high';
      x.drawImage(bmp, 0, 0, 512, 512);
      sheet = [[496, 60], [496, 250], [250, 470]].every(([a, b]) => x.getImageData(a, b, 1, 1).data[3] < 10);
    }
    if (!sheet) { // the middle of the picture in the shape of a title, at most twice its size
      const sw = Math.min(w, h * W / TITLE), sh = sw * TITLE / W, k = Math.min(1, W * 2 / sw);
      c = newCanvas(Math.max(1, Math.round(sw * k)), Math.max(1, Math.round(sh * k)));
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(bmp, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    }
    if (bmp.close) bmp.close();
    await apply('own', { ...theme.own, image: c.toDataURL('image/png'), sheet });
  }
  const drop = $('themeDrop');
  $('themeFile').addEventListener('change', () => handleFile($('themeFile').files[0]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drag'); }));
  drop.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));

  // The panels of the design in use as a picture to paint over and upload again
  $('themeTemplate').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = theme.queue || plainQueue(theme.own).toDataURL('image/png');
    a.download = 'hold-next-template.png';
    a.click();
  });

  window.ThemeApi = { build: (id) => build(id, theme.own) }; // for the ready profiles (profiles.js)

  const adopt = (saved) => {
    theme = { id: 'default', ...(saved || {}), own: { ...OWN, ...((saved && saved.own) || {}) } };
    render();
    if (cardsDrawn) drawCard('own');
  };
  PanelSync.follow('theme', adopt); // changed in another open panel
  document.addEventListener('boardchange', drawScene);
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.skin) drawScene(); });
  chrome.storage.local.get('theme').then(({ theme: saved }) => adopt(saved));
})();
