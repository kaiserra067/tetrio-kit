// "Board" tab: grid opacity, background color, black frame, placed pieces.
// Settings are kept in chrome.storage.local.board:
// { gridAlpha: 0..1, invert: bool, blackBorder: bool, bgColor: '#rrggbb' | null,
//   grid: { style, color, cell, cell2, custom, customSheet },
//   stack: { enabled, color, edge, keepGarbage, asGarbage } }
(() => {
  const STACK_COLORS = [
    ['#000000', 'Black'], ['#3a3d45', 'Dark gray'], ['#a3a9b4', 'Gray'], ['#e8e9ee', 'White'],
    ['#4a6fc7', 'Blue'], ['#5dbbd3', 'Cyan'], ['#5db35f', 'Green'], ['#e3c24f', 'Yellow'],
    ['#d9545b', 'Red'], ['#9460c2', 'Purple']
  ];
  const DEFAULTS = {
    gridAlpha: 1,
    invert: false,
    blackBorder: false,
    bgColor: null,
    // Grid look: style 'default' (the game's) / built-in id / 'custom'; cell(+cell2) = the built-in style's cell
    // image; custom = your uploaded cell (92 px) or whole 1024 sheet (customSheet); color = '#rrggbb' or null (white)
    grid: { style: 'default', color: null, cell: null, cell2: null, custom: null, customSheet: false },
    stack: { enabled: false, color: '#000000', edge: true, keepGarbage: true, asGarbage: false }
  };
  // Cells of the skin sheet: Z L O S I / J T hold garbage dark-garbage
  const CELL_NAMES = ['Z', 'L', 'O', 'S', 'I', 'J', 'T', 'Hold', 'Garbage', 'Dark garbage'];
  // No custom skin (or a connected one): TETR.IO's own colors
  const TETRIO_CELLS = ['#ce5359', '#ce8052', '#cec452', '#80ce52', '#52ceac', '#6652ce', '#c352ce', '#6a6a6a', '#666666', '#3a3a3a'];

  let board = structuredClone(DEFAULTS);

  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + ch(n >> 16 & 255) + ch(n >> 8 & 255) + ch(n & 255);
  };

  async function save(msg) {
    PanelSync.mine('board', board);
    await chrome.storage.local.set({ board });
    document.dispatchEvent(new Event('boardchange')); // the preview under "Design"
    setMsg(msg || 'Saved. Reload the TETR.IO tab to see it.', 'ok');
  }

  // Color buttons
  const row = $('stackColors');
  const customLabel = row.querySelector('.customColor');
  for (const [hex, label] of STACK_COLORS) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.title = label;
    b.dataset.color = hex;
    b.style.background = hex;
    if (hex === '#000000') b.style.boxShadow = 'inset 0 0 0 1px #555';
    b.addEventListener('click', () => setStackColor(hex));
    row.insertBefore(b, customLabel);
  }

  function renderPreview() {
    const box = $('stackPreview');
    box.innerHTML = '';
    const st = board.stack;
    const nearBlack = (() => {
      const n = parseInt(st.color.slice(1), 16);
      return ((n >> 16 & 255) + (n >> 8 & 255) + (n & 255)) < 60;
    })();
    const edgeColor = nearBlack ? '#2c2d33' : shade(st.color, 0.72);
    for (let i = 0; i < 8; i++) {
      const c = document.createElement('i');
      c.style.background = st.color;
      if (st.edge) c.style.border = `2px solid ${edgeColor}`;
      box.appendChild(c);
    }
    box.style.opacity = st.enabled ? '1' : '.35';
  }

  // ---- Board background color from the skin's colors
  const hex2 = (v) => Math.round(v).toString(16).padStart(2, '0');
  // Average color of the middle of each cell (transparent pixels skipped)
  const sampleSheet = (img) => {
    const W = img.naturalWidth || img.width;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, W, W, 0, 0, 256, 256);
    const out = [];
    for (let k = 0; k < 10; k++) {
      const x0 = (k % 5) * 48 + 14, y0 = Math.floor(k / 5) * 48 + 14;
      const p = ctx.getImageData(x0, y0, 20, 20).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < p.length; i += 4) {
        if (p[i + 3] < 128) continue;
        r += p[i]; g += p[i + 1]; b += p[i + 2]; n++;
      }
      out.push(n ? '#' + hex2(r / n) + hex2(g / n) + hex2(b / n) : null);
    }
    return out;
  };
  const dist = (a, b) => {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    return Math.abs((x >> 16 & 255) - (y >> 16 & 255)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x & 255) - (y & 255));
  };
  const bgRow = $('bgColors');
  async function buildBgSwatches() {
    let cells = null;
    try {
      const img = typeof currentSkinSheet === 'function' ? await currentSkinSheet() : null;
      if (img) cells = sampleSheet(img);
    } catch (_) { /* fall back to the game's colors */ }
    if (!cells) cells = TETRIO_CELLS;
    const list = [];
    cells.forEach((hex, k) => { if (hex) list.push([hex, CELL_NAMES[k]]); });
    list.push(['#000000', 'Black'], ['#ffffff', 'White']);
    const uniq = [];
    for (const it of list) if (!uniq.some((u) => dist(u[0], it[0]) < 24)) uniq.push(it);
    bgRow.querySelectorAll('.swatch.skinColor').forEach((b) => b.remove());
    const before = bgRow.querySelector('.customColor');
    for (const [hex, label] of uniq) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch skinColor';
      b.title = label;
      b.dataset.color = hex;
      b.style.background = hex;
      if (dist(hex, '#000000') < 40) b.style.boxShadow = 'inset 0 0 0 1px #555';
      b.addEventListener('click', () => setBgColor(hex));
      bgRow.insertBefore(b, before);
    }
    renderBg();
  }
  function renderBg() {
    const cur = board.bgColor;
    $('bgColorOff').classList.toggle('active', !cur);
    bgRow.querySelectorAll('.swatch.skinColor').forEach((b) => b.classList.toggle('active', b.dataset.color === cur));
    if (cur) $('bgCustom').value = cur;
  }
  async function setBgColor(hex) {
    board.bgColor = hex ? hex.toLowerCase() : null;
    renderBg();
    await save(hex ? 'Board background color saved. Reload the TETR.IO tab.' : 'The board background goes back to the game\'s own. Reload the TETR.IO tab.');
  }
  $('bgColorOff').addEventListener('click', () => setBgColor(null));
  $('bgCustom').addEventListener('change', (e) => setBgColor(e.target.value));
  // New skin selected: offer its colors
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.skin) buildBgSwatches(); });

  // ---- Grid style
  // TETR.IO's grid sheet repeats one 92 px cell (see inject.js); built-in looks are drawn here in white and painted
  // in the grid color in the game. Lines on a cell's edge are shared with the next cell, so each cell draws half.
  const CELL = 92;
  const GRID_COLORS = [
    ['#5dbbd3', 'Cyan'], ['#4a6fc7', 'Blue'], ['#9460c2', 'Purple'], ['#d9545b', 'Red'],
    ['#e3c24f', 'Yellow'], ['#5db35f', 'Green'], ['#a3a9b4', 'Gray'], ['#000000', 'Black']
  ];
  const corners = [[0, 0], [CELL, 0], [0, CELL], [CELL, CELL]];
  // Runs f(x, y) for the four cells of a pattern that repeats every two cells (two: true, drawn on 2×2 cells)
  const each4 = (f) => { for (const y of [0, CELL]) for (const x of [0, CELL]) f(x, y); };
  const GRID_STYLES = [
    { id: 'default', name: 'Game', sub: 'the game\'s own' },
    {
      id: 'lines', name: 'Lines', sub: 'thin',
      draw: (x) => { x.fillRect(0, 0, CELL, 2); x.fillRect(0, CELL - 2, CELL, 2); x.fillRect(0, 0, 2, CELL); x.fillRect(CELL - 2, 0, 2, CELL); }
    },
    {
      id: 'dots', name: 'Dots', sub: 'at corners',
      draw: (x) => { for (const [a, b] of corners) { x.beginPath(); x.arc(a, b, 7, 0, Math.PI * 2); x.fill(); } }
    },
    {
      id: 'cross', name: 'Crosses', sub: 'at corners',
      draw: (x) => {
        const L = 16, T = 2;
        for (const [a, b] of corners) {
          x.fillRect(a ? CELL - L : 0, b ? CELL - T : 0, L, T);
          x.fillRect(a ? CELL - T : 0, b ? CELL - L : 0, T, L);
        }
      }
    },
    {
      id: 'boxes', name: 'Boxes', sub: 'one per cell',
      draw: (x) => { x.lineWidth = 4; x.beginPath(); if (x.roundRect) x.roundRect(12, 12, CELL - 24, CELL - 24, 10); else x.rect(12, 12, CELL - 24, CELL - 24); x.stroke(); }
    },
    { id: 'checker', name: 'Checker', sub: 'every other cell', draw: (x) => x.fillRect(0, 0, CELL, CELL), skipOther: true },
    {
      id: 'columns', name: 'Columns', sub: 'every other column', two: true,
      draw: (x) => {
        x.globalAlpha = 0.55; x.fillRect(0, 0, CELL, CELL * 2);
        x.globalAlpha = 1; for (const a of [0, CELL - 1.5, CELL * 2 - 1.5]) x.fillRect(a, 0, a ? 3 : 1.5, CELL * 2);
        x.globalAlpha = 0.35; for (const b of [0, CELL - 1, CELL * 2 - 1]) x.fillRect(0, b, CELL * 2, b ? 2 : 1);
        x.globalAlpha = 1;
      }
    },
    {
      id: 'carbon', name: 'Carbon', sub: 'woven fiber', two: true,
      draw: (x) => {
        const s = CELL / 4;
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
          const up = ((i - j) % 4 + 4) % 4 < 2, a = up ? 0.7 : 0.34;
          const g = up ? x.createLinearGradient(i * s, 0, i * s + s, 0) : x.createLinearGradient(0, j * s, 0, j * s + s);
          [[0, a * 0.2], [0.5, a], [1, a * 0.2]].forEach(([at, v]) => g.addColorStop(at, `rgba(255,255,255,${v})`));
          x.fillStyle = g;
          x.fillRect(i * s, j * s, s, s);
        }
        x.fillStyle = '#ffffff';
        each4((a, b) => { x.fillRect(a, b, CELL, 1.5); x.fillRect(a, b + CELL - 1.5, CELL, 1.5); x.fillRect(a, b, 1.5, CELL); x.fillRect(a + CELL - 1.5, b, 1.5, CELL); });
      }
    },
    // After two patterns by Kenney (Pattern Pack and Pattern Pack 2, CC0)
    {
      id: 'diamonds', name: 'Diamonds', sub: 'lines and diagonals', two: true,
      draw: (x) => {
        const C = CELL, D = CELL * 2;
        x.lineWidth = 3;
        x.strokeRect(0, 0, D, D);
        x.beginPath();
        x.moveTo(C, 0); x.lineTo(C, D); x.moveTo(0, C); x.lineTo(D, C);
        x.moveTo(C, 0); x.lineTo(D, C); x.lineTo(C, D); x.lineTo(0, C); x.closePath();
        x.stroke();
      }
    },
    {
      id: 'rivets', name: 'Rivets', sub: 'metal plates',
      draw: (x) => {
        x.lineWidth = 4;
        x.strokeRect(2, 2, CELL - 4, CELL - 4);
        for (const [a, b] of corners) { x.beginPath(); x.arc(a ? CELL - 15 : 15, b ? CELL - 15 : 15, 5, 0, Math.PI * 2); x.fill(); }
      }
    },
    { id: 'custom', name: 'Yours', sub: 'uploaded' }
  ];
  const styleById = (id) => GRID_STYLES.find((s) => s.id === id) || GRID_STYLES[0];

  const newCanvas = (w, h = w) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  // [cell, other cell] canvases of a built-in style, in white; a pattern over two cells is one canvas of 2×2 cells
  const styleCells = (st) => {
    const a = newCanvas(st.two ? CELL * 2 : CELL);
    const x = a.getContext('2d');
    x.fillStyle = x.strokeStyle = '#ffffff';
    st.draw(x);
    return [a, st.skipOther ? newCanvas(CELL) : a];
  };
  const tinted = (src, color) => {
    const c = newCanvas(src.width, src.height);
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  };
  const imageFrom = (url) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = url;
  });

  // For the designs (theme.js): the cell of a built-in style as an image, and the grid in use as 2×2 cells
  // (null = "Game", where a design brings its own)
  window.GridCells = {
    url: (id) => styleCells(styleById(id))[0].toDataURL('image/png'),
    async inUse(color) { // color: for a grid without one of its own
      const g = board.grid, st = styleById(g.style);
      if (st.id === 'default' || (st.id === 'custom' && !g.custom)) return null;
      const c = newCanvas(CELL * 2), x = c.getContext('2d');
      const [a, b] = st.id === 'custom' ? Array(2).fill(await imageFrom(g.custom)) : styleCells(st);
      if (st.two) x.drawImage(a, 0, 0);
      else if (st.id === 'custom' && g.customSheet) x.drawImage(a, 2, 2, CELL * 2, CELL * 2, 0, 0, CELL * 2, CELL * 2);
      else [[0, 0, a], [1, 0, b], [0, 1, b], [1, 1, a]].forEach(([i, j, cell]) => x.drawImage(cell, i * CELL, j * CELL, CELL, CELL));
      return st.id === 'custom' ? c : tinted(c, g.color || color || '#ffffff');
    },
    color: () => board.grid.color,
    background: () => board.bgColor
  };

  // Small preview: 6x3 cells on a dark board
  async function drawGridPreview(cv, st) {
    const S = 22, x = cv.getContext('2d');
    x.fillStyle = '#0d1017';
    x.fillRect(0, 0, cv.width, cv.height);
    const color = board.grid.color || '#ffffff';
    let a, b;
    if (st.id === 'custom') {
      if (!board.grid.custom) return;
      const img = await imageFrom(board.grid.custom).catch(() => null);
      if (!img) return;
      if (board.grid.customSheet) { // the sheet's first 6x3 cells
        x.drawImage(img, 2, 2, 6 * CELL, 3 * CELL, 0, 0, 6 * S, 3 * S);
        return;
      }
      a = b = img;
    } else {
      [a, b] = styleCells(st.id === 'default' ? styleById('lines') : st);
      a = tinted(a, color);
      b = b === a ? a : tinted(b, color);
    }
    x.globalAlpha = st.id === 'custom' ? 1 : 0.75;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      if (a.width === CELL * 2 && st.two) x.drawImage(a, i % 2 * CELL, j % 2 * CELL, CELL, CELL, i * S, j * S, S, S);
      else x.drawImage((i + j) % 2 ? b : a, i * S, j * S, S, S);
    }
    x.globalAlpha = 1;
  }

  const gridRow = $('gridStyles');
  function renderGridStyles() {
    gridRow.innerHTML = '';
    for (const st of GRID_STYLES) {
      if (st.id === 'custom' && !board.grid.custom) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gstyle';
      b.classList.toggle('active', board.grid.style === st.id);
      const cv = newCanvas(132, 66);
      const txt = document.createElement('span');
      const nm = document.createElement('b');
      nm.textContent = st.name;
      const sub = document.createElement('small');
      sub.textContent = st.id === 'custom' && board.grid.customSheet ? 'uploaded sheet' : st.sub;
      txt.append(nm, sub);
      b.append(cv, txt);
      b.addEventListener('click', () => setGridStyle(st.id));
      gridRow.appendChild(b);
      drawGridPreview(cv, st);
    }
  }

  const gridColorRow = $('gridColors');
  const gridCustomLabel = gridColorRow.querySelector('.customColor');
  for (const [hex, label] of GRID_COLORS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.title = label;
    b.dataset.color = hex;
    b.style.background = hex;
    if (hex === '#000000') b.style.boxShadow = 'inset 0 0 0 1px #555';
    b.addEventListener('click', () => setGridColor(hex));
    gridColorRow.insertBefore(b, gridCustomLabel);
  }
  function renderGridColor() {
    const cur = board.grid.color;
    $('gridColorOff').classList.toggle('active', !cur);
    gridColorRow.querySelectorAll('.swatch[data-color]').forEach((b) => b.classList.toggle('active', b.dataset.color === cur));
    if (cur) $('gridCustom').value = cur;
  }

  async function setGridStyle(id) {
    const st = styleById(id);
    const g = board.grid;
    if (st.id === 'custom' && !g.custom) return;
    g.style = st.id;
    if (st.draw) {
      const [a, b] = styleCells(st);
      g.cell = a.toDataURL('image/png');
      g.cell2 = b === a ? null : b.toDataURL('image/png');
    } else {
      g.cell = g.cell2 = null;
    }
    renderGridStyles();
    await save(st.id === 'default' ? 'The grid goes back to the game\'s own lines. Reload the TETR.IO tab.'
      : 'Grid style saved. Reload the TETR.IO tab.');
  }
  async function setGridColor(hex) {
    const v = hex ? hex.toLowerCase() : null;
    board.grid.color = v === '#ffffff' ? null : v;
    renderGridColor();
    renderGridStyles();
    await save(board.grid.color ? 'Grid color saved. Reload the TETR.IO tab.' : 'The grid goes back to white. Reload the TETR.IO tab.');
  }
  $('gridColorOff').addEventListener('click', () => setGridColor(null));
  $('gridCustom').addEventListener('change', (e) => setGridColor(e.target.value));

  // Upload: a 1024 (or 2048) square = a whole sheet in TETR.IO's layout; anything else = one cell
  // (its middle square is used, scaled to 92 px)
  async function handleGridFile(file) {
    $('gridFile').value = '';
    if (!file) return;
    let bmp;
    try {
      bmp = await createImageBitmap(file);
    } catch (_) {
      setMsg('Couldn\'t read that image.', 'err');
      return;
    }
    const w = bmp.width, h = bmp.height;
    const sheet = w === h && (w === 1024 || w === 2048);
    const out = newCanvas(sheet ? 1024 : CELL);
    const x = out.getContext('2d');
    x.imageSmoothingQuality = 'high';
    const s = Math.min(w, h);
    x.drawImage(bmp, (w - s) / 2, (h - s) / 2, s, s, 0, 0, out.width, out.height);
    bmp.close && bmp.close();
    board.grid.custom = out.toDataURL('image/png');
    board.grid.customSheet = sheet;
    board.grid.style = 'custom';
    board.grid.cell = board.grid.cell2 = null;
    renderGridStyles();
    await save(sheet ? 'Your grid sheet was saved. Reload the TETR.IO tab.' : 'Your grid was saved. Reload the TETR.IO tab.');
  }
  (() => {
    const label = $('gridDrop');
    $('gridFile').addEventListener('change', () => handleGridFile($('gridFile').files[0]));
    ['dragenter', 'dragover'].forEach((ev) => label.addEventListener(ev, (e) => { e.preventDefault(); label.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach((ev) => label.addEventListener(ev, (e) => { e.preventDefault(); label.classList.remove('drag'); }));
    label.addEventListener('drop', (e) => handleGridFile(e.dataTransfer.files[0]));
  })();

  function render() {
    renderGridStyles();
    renderGridColor();
    const pct = Math.round((board.gridAlpha ?? 1) * 100);
    $('gridAlpha').value = pct;
    $('gridAlphaOut').textContent = pct + '%';
    $('blackBorder').checked = !!board.blackBorder;
    $('invertColors').checked = !!board.invert;
    $('stackEnabled').checked = !!board.stack.enabled;
    $('stackAsGarbage').checked = !!board.stack.asGarbage;
    $('stackEdge').checked = !!board.stack.edge;
    $('stackKeepGarbage').checked = !!board.stack.keepGarbage;
    $('stackCustom').value = board.stack.color;
    row.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b.dataset.color === board.stack.color));
    renderPreview();
    renderBg();
  }

  async function setStackColor(hex) {
    board.stack.color = hex.toLowerCase();
    board.stack.enabled = true; // picking a color also turns the option on
    board.stack.asGarbage = false; // the two can't be on together
    render();
    await save('Piece color saved. Reload the TETR.IO tab.');
  }

  $('gridAlpha').addEventListener('input', () => {
    $('gridAlphaOut').textContent = $('gridAlpha').value + '%';
  });
  $('gridAlpha').addEventListener('change', async () => {
    board.gridAlpha = Number($('gridAlpha').value) / 100;
    await save(`Grid visibility set to ${$('gridAlpha').value}%. Reload the TETR.IO tab.`);
  });
  $('invertColors').addEventListener('change', async () => {
    board.invert = $('invertColors').checked;
    await save(board.invert
      ? 'Colors will be inverted: white background, black lines. Reload the TETR.IO tab.'
      : 'Colors go back to normal: black background, white lines. Reload the TETR.IO tab.');
  });
  $('blackBorder').addEventListener('change', async () => {
    board.blackBorder = $('blackBorder').checked;
    await save(board.blackBorder ? 'The frame will be black. Reload the TETR.IO tab.' : 'The frame goes back to normal. Reload the TETR.IO tab.');
  });
  $('stackEnabled').addEventListener('change', async () => {
    board.stack.enabled = $('stackEnabled').checked;
    if (board.stack.enabled) board.stack.asGarbage = false; // the two can't be on together
    render();
    await save();
  });
  $('stackAsGarbage').addEventListener('change', async () => {
    board.stack.asGarbage = $('stackAsGarbage').checked;
    if (board.stack.asGarbage) board.stack.enabled = false;
    render();
    await save(board.stack.asGarbage
      ? 'Placed pieces will look exactly like garbage. Reload the TETR.IO tab.'
      : 'Placed pieces keep their own colors again. Reload the TETR.IO tab.');
  });
  $('stackEdge').addEventListener('change', async () => {
    board.stack.edge = $('stackEdge').checked;
    render();
    await save();
  });
  $('stackKeepGarbage').addEventListener('change', async () => {
    board.stack.keepGarbage = $('stackKeepGarbage').checked;
    await save();
  });
  $('stackCustom').addEventListener('change', (e) => setStackColor(e.target.value));

  const adopt = (saved) => {
    board = {
      ...structuredClone(DEFAULTS), ...(saved || {}),
      grid: { ...DEFAULTS.grid, ...((saved && saved.grid) || {}) },
      stack: { ...DEFAULTS.stack, ...((saved && saved.stack) || {}) }
    };
    render();
    document.dispatchEvent(new Event('boardchange'));
  };
  PanelSync.follow('board', adopt); // changed in another open panel
  chrome.storage.local.get('board').then(({ board: saved }) => {
    adopt(saved);
    buildBgSwatches();
  });
})();
