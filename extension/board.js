// "Board" tab: grid opacity, background color, black frame, placed pieces.
// Settings are kept in chrome.storage.local.board:
// { zoom: 0.5..1.5, gridAlpha: 0..1, invert: bool, blackBorder: bool, bgColor: '#rrggbb' | null,
//   grid: { style, color, cell, cell2, custom, customSheet, size, every, lines, coloring, color2, baked },
//   stack: { enabled, color, edge, keepGarbage, asGarbage } }
(() => {
  const STACK_COLORS = [
    ['#000000', 'Black'], ['#3a3d45', 'Dark gray'], ['#a3a9b4', 'Gray'], ['#e8e9ee', 'White'],
    ['#4a6fc7', 'Blue'], ['#5dbbd3', 'Cyan'], ['#5db35f', 'Green'], ['#e3c24f', 'Yellow'],
    ['#d9545b', 'Red'], ['#9460c2', 'Purple']
  ];
  const DEFAULTS = {
    zoom: 1, // size of the whole board; 1 = the game's own "board zoom"
    gridAlpha: 1,
    invert: false,
    blackBorder: false,
    bgColor: null,
    // Grid look: style 'default' (the game's) / built-in id / 'custom'; cell(+cell2) = the built-in style's cell
    // image; custom = your uploaded cell (92 px) or whole 1024 sheet (customSheet); color = '#rrggbb' or null (white)
    grid: { style: 'default', color: null, cell: null, cell2: null, custom: null, customSheet: false,
      // Built-in looks: size of a cute pattern, 'all' | 'other' cells, thin cell lines, coloring 'one' | 'two' | 'pastel'
      // (the last two are painted into the cell image: baked)
      size: 1, tilt: false, every: 'all', lines: false, coloring: 'one', color2: '#ff9dc0', baked: false },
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
  // Cute patterns: one small picture in the middle of a cell, drawn in white around (0, 0) in a box of about -1..1.
  // cut() draws holes (eyes, mouths) into it.
  const dot = (x, a, b, r, ry = r, turn = 0) => { x.beginPath(); x.ellipse(a, b, r, ry, turn, 0, Math.PI * 2); x.fill(); };
  const cut = (x, f) => { x.save(); x.globalCompositeOperation = 'destination-out'; f(); x.restore(); };
  const shape = (x, d) => x.fill(new Path2D(d));
  const face = (x, y = 0, w = 0.34) => cut(x, () => {
    dot(x, -w, y, 0.1, 0.13); dot(x, w, y, 0.1, 0.13);
    x.lineWidth = 0.09; x.lineCap = 'round';
    x.beginPath(); x.arc(-0.1, y + 0.16, 0.1, 0.1, Math.PI - 0.1); x.stroke();
    x.beginPath(); x.arc(0.1, y + 0.16, 0.1, 0.1, Math.PI - 0.1); x.stroke();
  });
  const MOTIFS = [
    ['heart', 'Hearts', (x) => shape(x, 'M0 .85C-1.3 -.05 -.95 -.85 -.45 -.85C-.2 -.85 -.05 -.7 0 -.5C.05 -.7 .2 -.85 .45 -.85C.95 -.85 1.3 -.05 0 .85Z')],
    ['star', 'Stars', (x) => {
      x.lineJoin = 'round'; x.lineWidth = 0.28; x.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.42 : 0.82, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); x.fill(); x.stroke();
    }],
    ['paw', 'Paws', (x) => {
      shape(x, 'M0 -.08C.4 -.08 .72 .4 .62 .68C.52 .92 .25 .78 0 .78C-.25 .78 -.52 .92 -.62 .68C-.72 .4 -.4 -.08 0 -.08Z');
      dot(x, -0.72, -0.1, 0.2, 0.27, -0.4); dot(x, 0.72, -0.1, 0.2, 0.27, 0.4); dot(x, -0.27, -0.56, 0.2, 0.28, -0.1); dot(x, 0.27, -0.56, 0.2, 0.28, 0.1);
    }],
    ['cat', 'Cats', (x) => { shape(x, 'M-.8 -.9L-.25 -.5L.25 -.5L.8 -.9L.86 .1L-.86 .1Z'); dot(x, 0, 0.12, 0.88, 0.68); face(x, 0.08); }],
    ['bunny', 'Bunnies', (x) => { dot(x, -0.32, -0.55, 0.19, 0.48, -0.12); dot(x, 0.32, -0.55, 0.19, 0.48, 0.12); dot(x, 0, 0.32, 0.72, 0.6); face(x, 0.28, 0.3); }],
    ['bear', 'Bears', (x) => {
      dot(x, -0.6, -0.55, 0.3); dot(x, 0.6, -0.55, 0.3); dot(x, 0, 0.08, 0.85, 0.76);
      cut(x, () => { dot(x, -0.36, -0.05, 0.1, 0.12); dot(x, 0.36, -0.05, 0.1, 0.12); x.lineWidth = 0.07; x.beginPath(); x.ellipse(0, 0.32, 0.3, 0.23, 0, 0, Math.PI * 2); x.stroke(); dot(x, 0, 0.24, 0.11, 0.08); });
    }],
    ['flower', 'Flowers', (x) => { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; dot(x, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.38); } cut(x, () => dot(x, 0, 0, 0.23)); }],
    ['sakura', 'Blossoms', (x) => {
      for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * Math.PI * 0.4); shape(x, 'M0 -.1C-.42 -.35 -.36 -.85 -.13 -.95L0 -.78L.13 -.95C.36 -.85 .42 -.35 0 -.1Z'); x.restore(); }
      dot(x, 0, 0, 0.09);
    }],
    ['cloud', 'Clouds', (x) => { dot(x, -0.5, 0.18, 0.4); dot(x, 0.52, 0.2, 0.38); dot(x, -0.08, -0.15, 0.52); x.fillRect(-0.5, 0.1, 1.02, 0.48); face(x, 0.12, 0.28); }],
    ['moon', 'Moons', (x) => { dot(x, 0, 0, 0.85); cut(x, () => dot(x, 0.42, -0.2, 0.72)); x.save(); x.translate(0.45, -0.25); x.scale(0.3, 0.3); shape(x, 'M0 -1L.26 -.26L1 0L.26 .26L0 1L-.26 .26L-1 0L-.26 -.26Z'); x.restore(); }],
    ['berry', 'Strawberries', (x) => {
      shape(x, 'M0 .92C-.45 .75 -.85 .2 -.72 -.2C-.62 -.5 -.2 -.45 0 -.36C.2 -.45 .62 -.5 .72 -.2C.85 .2 .45 .75 0 .92Z');
      shape(x, 'M0 -.42L-.5 -.62L-.16 -.68L0 -.95L.16 -.68L.5 -.62Z');
      cut(x, () => { for (const [a, b] of [[-0.38, -0.05], [0, 0.02], [0.38, -0.05], [-0.2, 0.32], [0.2, 0.32], [0, 0.62]]) dot(x, a, b, 0.05, 0.09); });
    }],
    ['smile', 'Smileys', (x) => { dot(x, 0, 0, 0.82); cut(x, () => { dot(x, -0.28, -0.18, 0.1, 0.15); dot(x, 0.28, -0.18, 0.1, 0.15); x.lineWidth = 0.11; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0.08, 0.42, 0.25, Math.PI - 0.25); x.stroke(); }); }],
    ['bow', 'Bows', (x) => { shape(x, 'M-.1 0C-.4 -.5 -.95 -.65 -.95 -.4L-.95 .4C-.95 .65 -.4 .5 -.1 0ZM.1 0C.4 -.5 .95 -.65 .95 -.4L.95 .4C.95 .65 .4 .5 .1 0ZM-.1 .15L-.45 .85L-.2 .78L0 .25L.2 .78L.45 .85L.1 .15Z'); dot(x, 0, 0, 0.21); }],
    ['bubble', 'Bubbles', (x) => {
      x.lineWidth = 0.1;
      for (const [a, b, r] of [[-0.2, 0.15, 0.58], [0.58, -0.45, 0.3], [0.62, 0.62, 0.17]]) { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(a, b, r * 0.62, Math.PI, Math.PI * 1.45); x.stroke(); }
    }],
    ['fish', 'Fish', (x) => { dot(x, -0.18, 0, 0.62, 0.44); shape(x, 'M.3 0L.92 -.45Q.78 0 .92 .45Z'); cut(x, () => { dot(x, -0.45, -0.08, 0.09); x.lineWidth = 0.07; x.beginPath(); x.arc(-0.5, 0, 0.45, -0.7, 0.7); x.stroke(); }); }],
    ['duck', 'Ducklings', (x) => { dot(x, 0.12, 0.35, 0.68, 0.45); dot(x, -0.28, -0.32, 0.45); shape(x, 'M.5 .2L.95 -.12L.8 .5ZM-.66 -.38L-.98 -.22L-.64 -.1Z'); cut(x, () => { dot(x, -0.4, -0.4, 0.09); x.lineWidth = 0.08; x.beginPath(); x.arc(0.2, 0.22, 0.26, 0.2, Math.PI - 0.4); x.stroke(); }); }],
    ['ghosty', 'Little ghosts', (x) => { shape(x, 'M-.7 .8L-.7 -.1C-.7 -1.1 .7 -1.1 .7 -.1L.7 .8L.35 .55L0 .8L-.35 .55Z'); face(x, -0.15, 0.28); }],
    ['shroom', 'Mushrooms', (x) => { shape(x, 'M-.92 .1C-.9 -1.1 .9 -1.1 .92 .1Z'); shape(x, 'M-.36 .2L.36 .2L.42 .7Q0 .98 -.42 .7Z'); cut(x, () => { dot(x, -0.42, -0.25, 0.16); dot(x, 0.12, -0.5, 0.17); dot(x, 0.5, -0.13, 0.13); dot(x, -0.14, 0.45, 0.06, 0.09); dot(x, 0.14, 0.45, 0.06, 0.09); }); }],
    ['cone', 'Ice creams', (x) => { dot(x, 0, -0.35, 0.55); dot(x, -0.4, -0.05, 0.2); dot(x, 0, 0, 0.22); dot(x, 0.4, -0.05, 0.2); shape(x, 'M-.42 .24L.42 .24L0 .98Z'); cut(x, () => { dot(x, -0.2, -0.36, 0.08, 0.1); dot(x, 0.2, -0.36, 0.08, 0.1); }); }],
    ['candy', 'Candies', (x) => { dot(x, 0, 0, 0.5); shape(x, 'M-.42 0L-.95 -.42L-.82 0L-.95 .42ZM.42 0L.95 -.42L.82 0L.95 .42Z'); cut(x, () => { x.lineWidth = 0.09; for (const a of [-0.24, 0, 0.24]) { x.beginPath(); x.moveTo(a - 0.14, 0.4); x.quadraticCurveTo(a + 0.12, 0, a + 0.14, -0.4); x.stroke(); } }); }],
    ['planet', 'Planets', (x) => { dot(x, 0, 0, 0.55); cut(x, () => { x.lineWidth = 0.3; x.beginPath(); x.ellipse(0, 0, 0.92, 0.27, -0.35, -0.2, Math.PI + 0.2); x.stroke(); }); x.lineWidth = 0.13; x.beginPath(); x.ellipse(0, 0, 0.92, 0.27, -0.35, -0.35, Math.PI + 0.35); x.stroke(); }],
    ['butterfly', 'Butterflies', (x) => { for (const s of [-1, 1]) { dot(x, s * 0.47, -0.32, 0.42, 0.36, s * -0.6); dot(x, s * 0.38, 0.38, 0.3, 0.34, s * 0.5); } cut(x, () => { dot(x, -0.52, -0.34, 0.13); dot(x, 0.52, -0.34, 0.13); x.fillRect(-0.12, -0.6, 0.04, 1.3); x.fillRect(0.08, -0.6, 0.04, 1.3); }); dot(x, 0, 0.05, 0.08, 0.6); }],
    ['clover', 'Clovers', (x) => { for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 2 + Math.PI / 4); shape(x, 'M0 -.04C-.5 -.35 -.42 -.88 -.16 -.86Q-.04 -.85 0 -.72Q.04 -.85 .16 -.86C.42 -.88 .5 -.35 0 -.04Z'); x.restore(); } x.lineWidth = 0.11; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0.05); x.quadraticCurveTo(0.05, 0.6, 0.3, 0.9); x.stroke(); }],
    ['snow', 'Snowflakes', (x) => {
      x.lineWidth = 0.12; x.lineCap = 'round';
      for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -0.85); x.moveTo(-0.22, -0.75); x.lineTo(0, -0.52); x.lineTo(0.22, -0.75); x.stroke(); x.restore(); }
    }]
  ].map(([id, name, motif]) => ({ id, name, motif, cute: true }));
  // Four different pictures over 2×2 cells
  const mixOf = (id, name, ids) => { const mix = ids.map((i) => MOTIFS.find((m) => m.id === i)); return { id, name, motif: mix[0].motif, mix, cute: true }; };
  MOTIFS.unshift(mixOf('mix-pets', 'Pet mix', ['cat', 'paw', 'bunny', 'bear']), mixOf('mix-sweets', 'Sweet mix', ['berry', 'candy', 'heart', 'cone']), mixOf('mix-sky', 'Sky mix', ['moon', 'star', 'cloud', 'planet']));
  const PASTELS = ['#ffb3c7', '#ffe3a3', '#a8d8ff', '#c9b6ff'];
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
    {
      id: 'waves', name: 'Waves', sub: 'soft scales', cute: true, two: true,
      draw: (x) => {
        x.lineWidth = 3;
        for (let j = 0; j <= 4; j++) for (let i = -1; i <= 2; i++) for (const r of [44, 30, 16]) {
          x.beginPath(); x.arc((i + (j % 2 ? 0.5 : 0)) * CELL + CELL / 2, j * CELL / 2 + CELL / 2, r, Math.PI, Math.PI * 2); x.stroke();
        }
      }
    },
    {
      id: 'gingham', name: 'Picnic', sub: 'checked cloth', cute: true,
      draw: (x) => { x.globalAlpha = 0.42; x.fillRect(0, 0, CELL, CELL / 2); x.fillRect(0, 0, CELL / 2, CELL); x.globalAlpha = 1; }
    },
    {
      id: 'stitch', name: 'Stitches', sub: 'sewn squares', cute: true,
      draw: (x) => { x.lineWidth = 4; x.lineCap = 'round'; x.setLineDash([9, 9.3]); x.beginPath(); if (x.roundRect) x.roundRect(8, 8, CELL - 16, CELL - 16, 12); else x.rect(8, 8, CELL - 16, CELL - 16); x.stroke(); x.setLineDash([]); }
    },
    ...MOTIFS,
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
    if (st.motif) motifAt(x, st, CELL / 2, CELL / 2, 1); else st.draw(x);
    return [a, st.skipOther ? newCanvas(CELL) : a];
  };
  const motifAt = (x, st, cx, cy, size, turn = 0) => { x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(29 * size, 29 * size); st.motif(x); x.restore(); };
  // The same with the player's options (g = board.grid): { cells: [cell, other cell], two, baked }
  const styledCells = (st, g) => {
    const size = st.motif ? Math.min(1.5, Math.max(0.5, g.size || 1)) : 1, other = g.every === 'other' && !!st.motif, painted = g.coloring === 'two' || g.coloring === 'pastel';
    if (size === 1 && !st.mix && !(g.tilt && st.motif) && !other && !g.lines && !painted) return { cells: styleCells(st), two: !!st.two, baked: false };
    const c = newCanvas(CELL * 2), x = c.getContext('2d');
    x.fillStyle = x.strokeStyle = '#ffffff';
    const base = st.motif ? null : styleCells(st);
    if (st.two) x.drawImage(base[0], 0, 0);
    each4((a, b) => {
      const odd = (a + b) / CELL % 2;
      if (st.motif) { if (!(other && odd)) motifAt(x, st.mix ? st.mix[(b * 2 + a) / CELL] : st, a + CELL / 2, b + CELL / 2, size, g.tilt ? (b ? -0.24 : 0.24) : 0); } else if (!st.two) x.drawImage(base[odd], a, b);
    });
    if (g.lines) {
      x.save(); x.globalCompositeOperation = 'destination-over'; x.globalAlpha = 0.6;
      each4((a, b) => { x.fillRect(a, b, CELL, 1.5); x.fillRect(a, b + CELL - 1.5, CELL, 1.5); x.fillRect(a, b, 1.5, CELL); x.fillRect(a + CELL - 1.5, b, 1.5, CELL); });
      x.restore();
    }
    if (painted) {
      x.globalCompositeOperation = 'source-atop';
      // on every other cell the two colors go by row, or only one of them would be seen
      each4((a, b) => {
        const i = a / CELL, j = b / CELL;
        x.fillStyle = g.coloring === 'pastel' ? PASTELS[j * 2 + i] : (other ? j : (i + j) % 2) ? g.color2 || '#ff9dc0' : g.color || '#ffffff';
        x.fillRect(a, b, CELL, CELL);
      });
    }
    return { cells: [c, c], two: true, baked: painted };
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
      const own = st.id === 'custom' ? null : styledCells(st, g);
      const [a, b] = own ? own.cells : Array(2).fill(await imageFrom(g.custom));
      if (own && own.two) x.drawImage(a, 0, 0);
      else if (st.id === 'custom' && g.customSheet) x.drawImage(a, 2, 2, CELL * 2, CELL * 2, 0, 0, CELL * 2, CELL * 2);
      else [[0, 0, a], [1, 0, b], [0, 1, b], [1, 1, a]].forEach(([i, j, cell]) => x.drawImage(cell, i * CELL, j * CELL, CELL, CELL));
      return !own || own.baked ? c : tinted(c, g.color || color || '#ffffff');
    },
    look: (o) => { const g = { ...DEFAULTS.grid, custom: board.grid.custom, customSheet: board.grid.customSheet, ...o }; bakeGrid(g); return g; }, // finished settings of a look
    color: () => board.grid.color,
    background: () => board.bgColor
  };

  // Small preview: 6x3 cells on a dark board
  async function drawGridPreview(cv, st) {
    const S = 22, x = cv.getContext('2d');
    x.fillStyle = '#0d1017';
    x.fillRect(0, 0, cv.width, cv.height);
    const color = board.grid.color || '#ffffff';
    let a, b, two = false;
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
      const own = st.id === 'default' ? { cells: styleCells(styleById('lines')) } : styledCells(st, board.grid);
      [a, b] = own.cells;
      two = !!own.two;
      if (!own.baked) {
        const same = b === a;
        a = tinted(a, color);
        b = same ? a : tinted(b, color);
      }
    }
    x.globalAlpha = st.id === 'custom' ? 1 : 0.75;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      if (two) x.drawImage(a, i % 2 * CELL, j % 2 * CELL, CELL, CELL, i * S, j * S, S, S);
      else x.drawImage((i + j) % 2 ? b : a, i * S, j * S, S, S);
    }
    x.globalAlpha = 1;
  }

  const gridRow = $('gridStyles');
  function renderGridStyles() {
    gridRow.innerHTML = $('gridCute').innerHTML = '';
    $('gridMore').hidden = !styleById(board.grid.style).draw && !styleById(board.grid.style).motif;
    $('gridMotifOnly').hidden = !styleById(board.grid.style).motif;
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
      sub.textContent = st.id === 'custom' && board.grid.customSheet ? 'uploaded sheet' : st.sub || '';
      txt.append(nm, ...(sub.textContent ? [sub] : []));
      b.append(cv, txt);
      b.addEventListener('click', () => setGridStyle(st.id));
      (st.cute ? $('gridCute') : gridRow).appendChild(b);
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

  // The cell images sent to the game, for the style and options in use
  function bakeGrid(g = board.grid) {
    const st = styleById(g.style);
    g.cell = g.cell2 = null;
    g.baked = false;
    if (!st.draw && !st.motif) return;
    const own = styledCells(st, g), [a, b] = own.cells;
    g.cell = a.toDataURL('image/png');
    g.cell2 = b === a ? null : b.toDataURL('image/png');
    g.baked = own.baked;
  }
  function renderGridMore() {
    const g = board.grid, pct = Math.round((g.size || 1) * 100);
    $('gridSize').value = pct;
    $('gridSizeOut').textContent = pct + '%';
    $('gridEvery').value = g.every === 'other' ? 'other' : 'all';
    $('gridTilt').checked = !!g.tilt;
    $('gridLines').checked = !!g.lines;
    $('gridColoring').value = ['two', 'pastel'].includes(g.coloring) ? g.coloring : 'one';
    $('gridColor2').value = g.color2 || '#ff9dc0';
    $('gridColor2Row').hidden = g.coloring !== 'two';
  }
  async function setGridMore(o) {
    Object.assign(board.grid, o);
    bakeGrid();
    renderGridMore();
    renderGridStyles();
    await save('Grid style saved. Reload the TETR.IO tab.');
  }
  $('gridSize').addEventListener('input', () => { $('gridSizeOut').textContent = $('gridSize').value + '%'; });
  $('gridSize').addEventListener('change', () => setGridMore({ size: Number($('gridSize').value) / 100 }));
  $('gridEvery').addEventListener('change', () => setGridMore({ every: $('gridEvery').value }));
  $('gridTilt').addEventListener('change', () => setGridMore({ tilt: $('gridTilt').checked }));
  $('gridLines').addEventListener('change', () => setGridMore({ lines: $('gridLines').checked }));
  $('gridColoring').addEventListener('change', () => setGridMore({ coloring: $('gridColoring').value }));
  $('gridColor2').addEventListener('change', () => setGridMore({ color2: $('gridColor2').value }));

  async function setGridStyle(id) {
    const st = styleById(id);
    const g = board.grid;
    if (st.id === 'custom' && !g.custom) return;
    g.style = st.id;
    bakeGrid();
    renderGridStyles();
    await save(st.id === 'default' ? 'The grid goes back to the game\'s own lines. Reload the TETR.IO tab.'
      : 'Grid style saved. Reload the TETR.IO tab.');
  }
  async function setGridColor(hex) {
    const v = hex ? hex.toLowerCase() : null;
    board.grid.color = v === '#ffffff' ? null : v;
    if (board.grid.baked) bakeGrid();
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

  // ---- Board size, with a preview of the middle of your screen at its full height
  const ZOOM = { min: 0.5, max: 1.5 };
  const zoomOf = () => Math.min(ZOOM.max, Math.max(ZOOM.min, board.zoom || 1));
  // How the game fits its 1600x800 stage into the window (30 px margins). The board is 300x600 of it, in the middle.
  const stageScale = () => { const w = screen.width, h = screen.height; return (w - 60) / (h - 60) < 2 ? (w - 60) / 1600 : (h - 60) / 800; };
  const STACK = ['..........', 'jjj..o.ss.', '.jzz.lsst.', 'zz.o.l.ttt']; // from the top down, one hole in every row
  const SHEET_AT = { z: 0, l: 1, o: 2, s: 3, i: 4, j: 5, t: 6 };
  let zoomParts = null, zoomVisible = false, zoomRun = 0;
  function drawZoom(z) {
    if (!zoomParts) return;
    const { pic, cell, skin } = zoomParts, cv = $('zoomPreview'), x = cv.getContext('2d'), S = cv.width;
    const px = S / screen.height, c = 30 * stageScale() * z * px, W = 10 * c, H = 20 * c, x0 = (S - W) / 2, y0 = (S - H) / 2;
    x.imageSmoothingQuality = 'high';
    x.fillStyle = '#0b0e16';
    x.fillRect(0, 0, S, S);
    if (pic) { // fills the screen like in the game; we see its middle
      const w = screen.width * px, k = Math.max(w / pic.naturalWidth, S / pic.naturalHeight);
      x.drawImage(pic, (S - pic.naturalWidth * k) / 2, (S - pic.naturalHeight * k) / 2, pic.naturalWidth * k, pic.naturalHeight * k);
      x.fillStyle = '#0005';
      x.fillRect(0, 0, S, S);
    }
    x.globalAlpha = 0.85;
    x.fillStyle = board.bgColor || (board.invert ? '#ffffff' : '#000000');
    x.fillRect(x0, y0, W, H);
    x.globalAlpha = 0.45 * (board.gridAlpha ?? 1);
    for (let j = 0; j < 20; j += 2) for (let i = 0; i < 10; i += 2) x.drawImage(cell, x0 + i * c, y0 + j * c, 2 * c, 2 * c);
    x.globalAlpha = 1;
    const block = (m, a, b) => {
      const n = SHEET_AT[m];
      if (skin) { const u = skin.naturalWidth / 256; x.drawImage(skin, (n % 5 * 48 + 1) * u, (Math.floor(n / 5) * 48 + 1) * u, 46 * u, 46 * u, a, b, c + 0.4, c + 0.4); } else { x.fillStyle = TETRIO_CELLS[n]; x.fillRect(a, b, c, c); }
    };
    STACK.forEach((r, j) => [...r].forEach((m, i) => { if (m !== '.') block(m, x0 + i * c, y0 + (20 - STACK.length + j) * c); }));
    for (const [i, j] of [[4, 5], [3, 6], [4, 6], [5, 6]]) block('t', x0 + i * c, y0 + j * c);
    const edge = board.blackBorder ? '#000000' : '#ffffff', t = Math.max(1.5, 0.1 * c);
    // HOLD, NEXT and the frame
    for (const [a, rows, pieces] of [[x0 - 5.3 * c, 4.2, ['i']], [x0 + W + 0.2 * c, 15.6, ['l', 'z', 'o', 's', 'j']]]) {
      x.fillStyle = '#000000d0'; x.fillRect(a, y0, 5.1 * c, rows * c);
      x.fillStyle = edge; x.fillRect(a, y0, 5.1 * c, 0.95 * c);
      x.strokeStyle = edge; x.lineWidth = t; x.strokeRect(a + t / 2, y0 + t / 2, 5.1 * c - t, rows * c - t);
      const shapes = { i: [[0, 0], [1, 0], [2, 0], [3, 0]], l: [[2, 0], [0, 1], [1, 1], [2, 1]], z: [[0, 0], [1, 0], [1, 1], [2, 1]], o: [[0, 0], [1, 0], [0, 1], [1, 1]], s: [[1, 0], [2, 0], [0, 1], [1, 1]], j: [[0, 0], [0, 1], [1, 1], [2, 1]] };
      pieces.forEach((m, n) => { const w = Math.max(...shapes[m].map((q) => q[0])) + 1; for (const [i, j] of shapes[m]) block(m, a + (2.55 - w / 2 + i) * c, y0 + (1.6 + n * 2.85 + j) * c); });
    }
    x.fillStyle = edge;
    x.fillRect(x0 - t, y0, t, H + t); x.fillRect(x0 + W, y0, t, H + t); x.fillRect(x0 - t, y0 + H, W + 2 * t, t);
    if (Math.abs(z - 1) > 0.005) { // where 100% would be
      const w = W / z, h = H / z;
      x.setLineDash([7, 6]); x.lineWidth = 2; x.strokeStyle = '#ffb547';
      x.strokeRect((S - w) / 2, (S - h) / 2, w, h);
      x.setLineDash([]);
    }
  }
  async function refreshZoom() {
    if (!zoomVisible) return;
    const run = ++zoomRun, load = (u) => (u ? imageFrom(u).catch(() => null) : null);
    const { bg, live } = await chrome.storage.local.get(['bg', 'live']);
    const own = await GridCells.inUse().catch(() => null);
    const [pic, skin] = await Promise.all([
      load(live && live.on && !String(live.id).startsWith('resim-') ? `presets/live/${live.id}.webp` : bg && bg.enabled !== false ? bg.url : null),
      typeof currentSkinSheet === 'function' ? currentSkinSheet().catch(() => null) : null
    ]);
    if (run !== zoomRun) return;
    let cell = own;
    if (!cell) { // "Game"
      cell = newCanvas(CELL * 2);
      const x = cell.getContext('2d'), one = tinted(styleCells(styleById('lines'))[0], board.grid.color || '#ffffff');
      each4((a, b) => x.drawImage(one, a, b));
    }
    zoomParts = { pic, skin, cell };
    drawZoom(Number($('boardZoom').value) / 100);
  }
  function showZoom(pct) {
    $('boardZoomOut').textContent = pct + '%';
    document.querySelectorAll('.zoomQuick').forEach((b) => b.classList.toggle('active', Number(b.dataset.zoom) === pct));
    // The name and the numbers under the board need about 90 more; beside it HOLD and NEXT, twice in a 1v1
    $('boardZoomWarn').hidden = 690 * stageScale() * pct / 100 <= screen.height && 640 * stageScale() * pct / 100 <= screen.width / 2;
    drawZoom(pct / 100);
  }
  async function setZoom(pct) {
    const p = Math.round(Math.min(ZOOM.max * 100, Math.max(ZOOM.min * 100, pct)));
    $('boardZoom').value = p;
    showZoom(p);
    if (p === Math.round(zoomOf() * 100)) return;
    board.zoom = p / 100;
    await save(p === 100 ? 'Board size: the game\'s own again. Reload the TETR.IO tab.' : `Board size set to ${p}%. Reload the TETR.IO tab.`);
  }
  $('boardZoom').addEventListener('input', () => showZoom(Number($('boardZoom').value)));
  $('boardZoom').addEventListener('change', () => setZoom(Number($('boardZoom').value)));
  $('boardZoomLess').addEventListener('click', () => setZoom(Number($('boardZoom').value) - 5));
  $('boardZoomMore').addEventListener('click', () => setZoom(Number($('boardZoom').value) + 5));
  document.querySelectorAll('.zoomQuick').forEach((b) => b.addEventListener('click', () => setZoom(Number(b.dataset.zoom))));
  new IntersectionObserver((entries) => { zoomVisible = entries[entries.length - 1].isIntersecting; refreshZoom(); }).observe($('zoomPreview'));
  document.addEventListener('boardchange', refreshZoom);
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.skin || ch.bg || ch.live)) refreshZoom(); });

  function render() {
    $('boardZoom').value = Math.round(zoomOf() * 100);
    showZoom(Math.round(zoomOf() * 100));
    renderGridStyles();
    renderGridMore();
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
