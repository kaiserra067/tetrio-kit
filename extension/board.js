// "Board" tab: grid opacity, background color, black frame, placed pieces.
// Settings are kept in chrome.storage.local.board:
// { gridAlpha: 0..1, invert: bool, blackBorder: bool, bgColor: '#rrggbb' | null,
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
    await chrome.storage.local.set({ board });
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

  function render() {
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

  chrome.storage.local.get('board').then(({ board: saved }) => {
    if (saved) {
      board = { ...structuredClone(DEFAULTS), ...saved, stack: { ...DEFAULTS.stack, ...(saved.stack || {}) } };
    }
    render();
    buildBgSwatches();
  });
})();
