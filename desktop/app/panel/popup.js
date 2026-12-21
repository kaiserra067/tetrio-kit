const $ = (id) => document.getElementById(id);

if (new URLSearchParams(location.search).has('tab')) document.body.classList.add('wide');
// Settings window in TETR.IO Desktop (F9): panel-preload.js defines window.tskinDesktop
if (window.tskinDesktop) document.body.classList.add('desktop');
try { $('ver').textContent = 'v' + chrome.runtime.getManifest().version; } catch (_) { /* ignore */ }

let draft = { minos: null, ghost: null, name: '', format: '' };

// Clean Pro / Flat Color palette, order: Z L O S I J T hold garbage dark-garbage
const SADE_PALETTE = ['D9545B', 'E08A43', 'E3C24F', '5DB35F', '4CB3CF', '4A6FC7', '9460C2', '6B707C', '585C66', '3D4048'];

// Preset colors for Mono (low saturation, easy on the eyes)
const MONO_COLORS = [
  ['#a3a9b4', 'Gray'], ['#d9dce1', 'White'], ['#6c8fd6', 'Blue'], ['#5dbbd3', 'Cyan'],
  ['#6cc07a', 'Green'], ['#e3c24f', 'Yellow'], ['#e08a43', 'Orange'], ['#d9545b', 'Red'],
  ['#9b72cf', 'Purple'], ['#d77fb0', 'Pink']
];
const DEFAULT_MONO = MONO_COLORS[0][0];
let monoColor = DEFAULT_MONO;

// Built-in skins. They all use the same ghost (presets/ghost.png).
// minos: a file path or () => generated block sheet
const GHOST = 'presets/ghost.png';
const PRESETS = {
  'sade-pro': { name: 'Clean Pro', minos: () => SkinLib.flatSheet(SADE_PALETTE, 2) },
  'duz':      { name: 'Flat Color', minos: () => SkinLib.flatSheet(SADE_PALETTE, 0) },
  'mono':     { name: 'Mono',     minos: () => SkinLib.flatSheet(SkinLib.monoColors(monoColor), 2) }
};

// Skins drawn by the add-on itself (skinlib.js CELL_STYLES). Order: Z L O S I J T hold garbage dark-garbage
const VIVID_PALETTE = ['E0525C', 'E8893C', 'E8C547', '6CC34F', '45C3D9', '4E6FD6', 'A05BD1', '6B707C', '585C66', '3D4048'];
const NEON_PALETTE = ['FF3D6E', 'FF8A1F', 'FFE51F', '3DFF7A', '1FE4FF', '4D7BFF', 'C447FF', '9AA0B4', '8A90A4', '61667A'];
const RETRO_PALETTE = ['D8302F', 'F08A1C', 'F2CE1E', '39B54A', '2DB7E8', '2A5CD6', '9B3FD1', '808080', '6A6A6A', '4A4A4A'];
const PASTEL_PALETTE = ['F2A0A6', 'F5C197', 'F2E29B', 'B3E0A2', 'A3D8E6', 'A8B7EE', 'CCAEE8', 'B9BCC6', '9DA1AB', '7E828C'];
const STYLED = [
  ['cam', 'Glass', 'Shiny, like glass', VIVID_PALETTE],
  ['neon', 'Neon', 'Dark block, glowing edge', NEON_PALETTE],
  ['piksel', 'Pixel', '8-bit, retro', RETRO_PALETTE],
  ['seker', 'Candy', 'Rounded, like jelly', VIVID_PALETTE],
  ['metal', 'Metal', 'Brushed metal', VIVID_PALETTE],
  ['pastel', 'Pastel', 'Soft tones', PASTEL_PALETTE]
];
for (const [id, name, desc, pal] of STYLED) {
  PRESETS[id] = { name, minos: () => SkinLib.styledSheet(id, pal) };
  const b = document.createElement('button');
  b.className = 'preset';
  b.dataset.preset = id;
  const th = document.createElement('span');
  th.className = 'thumb';
  th.style.backgroundImage = `url(${SkinLib.styledSheet(id, pal, true).hd})`;
  const nm = document.createElement('b');
  nm.textContent = name;
  const sm = document.createElement('small');
  sm.textContent = desc;
  b.append(th, nm, sm);
  document.querySelector('.presets').appendChild(b);
}

// Skins made from openly licensed (CC0 / CC BY) art from the web (presets/skins, sources: CREDITS.txt)
const OGA = 'https://opengameart.org/';
const COMMUNITY = [
  ['kenney-kabartma', 'bevel', 'Bevel', 'Square with beveled edges', 'Kenney', 'CC0', OGA + 'content/puzzle-pack-2-795-assets'],
  ['kenney-parlak', 'glossy', 'Glossy Square', 'Shiny center, soft', 'Kenney', 'CC0', OGA + 'content/puzzle-pack-2-795-assets'],
  ['kenney-cikartma', 'sticker', 'Sticker', 'White outline', 'Kenney', 'CC0', OGA + 'content/puzzle-pack-2-795-assets'],
  ['sevimli', 'cute', 'Cute', 'Smiling blocks', 'antony_morar', 'CC BY 4.0', OGA + 'node/122988'],
  ['sulu-boya', 'watercolor', 'Watercolor', 'Brush texture, faded', 'TinyWorlds', 'CC0', OGA + 'content/colored-blocks-sketchy'],
  ['mermer', 'marble', 'Marble', 'Pixel stone block', 'Kenney', 'CC0', OGA + 'content/pixel-platformer-blocks'],
  ['tas-duvar', 'stone-wall', 'Stone Wall', 'Pixel, four stones', 'Kenney', 'CC0', OGA + 'content/pixel-platformer-blocks'],
  ['retro-konsol', 'retro-console', 'Retro Console', '8-bit, corner shine', 'devurandom', 'CC0', OGA + 'node/27804'],
  ['cracked', 'cracked', 'Cracked', 'Glowing cracks', 'Color Optimist', 'CC0', OGA + 'content/break-some-blocks'],
  ['classic-shine', 'classic-shine', 'Classic Shine', 'Bright, beveled', 'Color Optimist', 'CC0', OGA + 'content/break-some-blocks'],
  ['symbols', 'symbols', 'Symbols', 'A shape on every piece', 'Iwan Gabovitch', 'CC0', OGA + 'content/colorful-bricks'],
  ['pixel-arcade', 'pixel-arcade', 'Pixel Arcade', '16-bit, shiny edges', 'Buch', 'CC0', OGA + 'content/arcade-pack']
];
// [id (kept for saved settings), file name, name, description, author, license, source]
for (const [id, fname, name, desc, author, license, url] of COMMUNITY) {
  const file = `presets/skins/${fname}.png`;
  PRESETS[id] = { name, minos: file };
  const b = document.createElement('button');
  b.className = 'preset';
  b.dataset.preset = id;
  b.dataset.source = url;
  b.title = `Author: ${author} · License: ${license}`;
  const th = document.createElement('span');
  th.className = 'thumb';
  th.style.backgroundImage = `url(${file})`;
  const nm = document.createElement('b');
  nm.textContent = name;
  const sm = document.createElement('small');
  sm.textContent = desc;
  b.append(th, nm, sm);
  $('communityPresets').appendChild(b);
}

function refreshThumbs() {
  $('thumbSade').style.backgroundImage = `url(${SkinLib.flatSheet(SADE_PALETTE, 2).hd})`;
  $('thumbDuz').style.backgroundImage = `url(${SkinLib.flatSheet(SADE_PALETTE, 0).hd})`;
  $('thumbMono').style.backgroundImage = `url(${SkinLib.flatSheet(SkinLib.monoColors(monoColor), 2).hd})`;
}

// Mono color buttons
const monoRow = $('monoRow');
const customLabel = monoRow.querySelector('.customColor');
for (const [hex, label] of MONO_COLORS) {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.title = label;
  b.dataset.color = hex;
  b.style.background = hex;
  b.addEventListener('click', () => setMonoColor(hex));
  monoRow.insertBefore(b, customLabel);
}
$('monoCustom').addEventListener('change', (e) => setMonoColor(e.target.value));

function markMonoSwatch() {
  monoRow.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b.dataset.color === monoColor));
  $('monoCustom').value = monoColor;
}

async function setMonoColor(hex) {
  monoColor = hex.toLowerCase();
  await chrome.storage.local.set({ monoColor });
  markMonoSwatch();
  refreshThumbs();
  applyPreset('mono'); // picking a color also applies Mono
}

// Ghost color (for built-in skins). '' = the ghost's own color (white), '#rrggbb' = one color.
// Ghost type (works with every skin, even with no skin selected):
//   'ours'    = our ghost (frame + hatching), colorless
//   'piece'   = our ghost, in the falling piece's color, 50% transparent
//   'tp-skin' = the piece of the skin you use, in the falling piece's color, 50% transparent
// The old tp-tetrio / tp-sade / tp-duz choices count as tp-skin.
const GHOST_COLORS = [['', 'Default (white)'], ['#000000', 'Black'], ['#3a3d45', 'Dark gray'], ['#4a6fc7', 'Blue'], ['#d9545b', 'Red']];
const GHOST_STYLES = [
  ['ours', 'Our ghost', 'colorless'],
  ['piece', 'Our ghost', 'in the piece\'s color'],
  ['tp-skin', 'The skin\'s piece', '50% transparent, colored']
];
const isGhostStyle = (v) => GHOST_STYLES.some(([id]) => id === v);
const normGhost = (g) => (typeof g === 'string' && g.startsWith('tp-') ? 'tp-skin' : g);
// TETR.IO's standard piece colors (the game tints the colored ghost with these); for previews
const TETRIO_COLORS = ['CE5359', 'CE8052', 'CEC452', '80CE52', '52CEAC', '6652CE', 'C352CE'];
let ghostColor = '';
const ghostRow = $('ghostRow');
const ghostCustomLabel = ghostRow.querySelector('.customColor');
for (const [hex, label] of GHOST_COLORS) {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.title = label;
  b.dataset.color = hex;
  b.style.background = hex || 'repeating-linear-gradient(45deg, #f4f5f7 0 3px, #f4f5f766 3px 6px)';
  if (hex === '#000000') b.style.boxShadow = 'inset 0 0 0 1px #555';
  b.addEventListener('click', () => setGhostColor(hex));
  ghostRow.insertBefore(b, ghostCustomLabel);
}
$('ghostCustom').addEventListener('change', (e) => setGhostColor(e.target.value));

// Colored ghost buttons: each has a one-cell preview from the T, I and L pieces
function drawGhostStyleThumb(canvas, id) {
  const W = 66, H = 20, s = 18;
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, W, H);
  const cols = [TETRIO_COLORS[6], TETRIO_COLORS[4], TETRIO_COLORS[1]];
  cols.forEach((hex, k) => {
    const x = 3 + k * 21, y = 1, c = id === 'ours' ? '#f4f5f7' : '#' + hex;
    ctx.save();
    if (id === 'ours' || id === 'piece') { // frame + diagonal hatching
      ctx.globalAlpha = id === 'ours' ? 0.18 : 0.25; ctx.fillStyle = c; ctx.fillRect(x, y, s, s);
      ctx.globalAlpha = id === 'ours' ? 0.75 : 0.9; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1.25, y + 1.25, s - 2.5, s - 2.5);
      ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
      ctx.globalAlpha *= 0.55; ctx.lineWidth = 2;
      for (let d = -s; d < s; d += 6) { ctx.beginPath(); ctx.moveTo(x + d, y + s); ctx.lineTo(x + d + s, y); ctx.stroke(); }
    } else { // the piece itself, 50% transparent (light top / dark bottom edge)
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = c; ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#ffffff66'; ctx.fillRect(x, y, s, 3);
      ctx.fillStyle = '#00000055'; ctx.fillRect(x, y + s - 3, s, 3);
    }
    ctx.restore();
  });
}

const ghostStylesBox = $('ghostStyles');
for (const [id, label, sub] of GHOST_STYLES) {
  const b = document.createElement('button');
  b.className = 'gstyle';
  b.dataset.color = id;
  const cv = document.createElement('canvas');
  drawGhostStyleThumb(cv, id);
  const txt = document.createElement('span');
  const bb = document.createElement('b');
  bb.textContent = label;
  const sm = document.createElement('small');
  sm.textContent = sub;
  txt.append(bb, sm);
  b.append(cv, txt);
  b.addEventListener('click', () => setGhostColor(id));
  ghostStylesBox.appendChild(b);
}

function markGhostSwatch() {
  ghostRow.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b.dataset.color === ghostColor));
  ghostStylesBox.querySelectorAll('.gstyle').forEach((b) => b.classList.toggle('active', b.dataset.color === ghostColor));
  if (/^#[0-9a-f]{6}$/.test(ghostColor)) $('ghostCustom').value = ghostColor;
}

// Our ghost, white and ready for the game (128/256). Stored when a ghost type is picked; the add-on uses it
// as the ghost even with no skin selected.
async function ourGhostSheet() {
  const r = await fetch(chrome.runtime.getURL(GHOST));
  if (!r.ok) throw new Error(GHOST + ' not found');
  const g = await SkinLib.process(await r.blob(), 'ghost', 'tetrio');
  return g.ghost;
}

const ghostStyleLabel = (id) => {
  const s = GHOST_STYLES.find(([h]) => h === id);
  return s ? `${s[1]} (${s[2]})` : id;
};

async function setGhostColor(hex) {
  ghostColor = (hex || '').toLowerCase();
  const patch = { ghostColor };
  if (isGhostStyle(ghostColor)) {
    try {
      patch.ghostOurs = await ourGhostSheet();
    } catch (e) {
      setMsg('Couldn\'t load the ghost: ' + (e.message || e), 'err');
      return;
    }
  }
  await chrome.storage.local.set(patch);
  markGhostSwatch();
  const { skin } = await chrome.storage.local.get('skin');
  if (skin && skin.preset && PRESETS[skin.preset]) {
    await applyPreset(skin.preset); // rebuild the selected built-in skin with the new ghost color
  } else if (isGhostStyle(ghostColor)) {
    setMsg(`Ghost: ${ghostStyleLabel(ghostColor)}. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg('Ghost color saved. It applies when you pick a built-in skin.', 'ok');
  }
}

chrome.storage.local.get(['ghostColor', 'ghostOurs']).then(async ({ ghostColor: saved, ghostOurs }) => {
  if (typeof saved === 'string') ghostColor = normGhost(saved);
  // Move a choice left from an old version to the new layout (tp-tetrio/tp-sade/tp-duz → tp-skin, our ghost image)
  if (saved !== ghostColor || (isGhostStyle(ghostColor) && !ghostOurs)) {
    try { await chrome.storage.local.set({ ghostColor, ghostOurs: await ourGhostSheet() }); } catch (_) { /* ignore */ }
  }
  markGhostSwatch();
});

chrome.storage.local.get('monoColor').then(({ monoColor: saved }) => {
  if (saved) monoColor = saved;
  markMonoSwatch();
  refreshThumbs();
});

function colorName(hex) {
  const hit = MONO_COLORS.find(([h]) => h === hex);
  return hit ? hit[1] : hex;
}

function clearDraft() {
  draft = { minos: null, ghost: null, name: '', format: '' };
  ['minoPreview', 'ghostPreview'].forEach((id) => $(id).classList.remove('show'));
  $('minoFile').value = '';
  $('ghostFile').value = '';
  $('save').disabled = true;
}

async function applyPreset(id) {
  if (id === 'default') {
    await chrome.storage.local.remove('skin');
    clearDraft();
    setMsg('Default TETR.IO skin selected. Reload the TETR.IO tab.', 'ok');
    renderStatus();
    return;
  }
  const p = PRESETS[id];
  if (!p) return;
  setMsg('Loading…');
  try {
    const load = async (path) => {
      const r = await fetch(chrome.runtime.getURL(path));
      if (!r.ok) throw new Error(path + ' not found');
      return r.blob();
    };
    const minos = typeof p.minos === 'function'
      ? p.minos()
      : (await SkinLib.process(await load(p.minos), 'minos', 'tetrio')).minos;
    const g = await SkinLib.process(await load(GHOST), 'ghost', 'tetrio');
    // With colored ghosts the ghost must stay white: the game tints it by multiplying white with the piece color
    if (/^#[0-9a-f]{6}$/.test(ghostColor)) g.ghost = await SkinLib.recolorGhostSheet(g.ghost, ghostColor);
    const skin = {
      name: id === 'mono' ? `Mono (${colorName(monoColor)})` : p.name,
      preset: id,
      format: 'Built-in skin',
      minos,
      ghost: g.ghost,
      enabled: true,
      savedAt: Date.now()
    };
    await chrome.storage.local.set({ skin });
    clearDraft();
    const gLabel = isGhostStyle(ghostColor)
      ? ghostStyleLabel(ghostColor)
      : (GHOST_COLORS.find(([h]) => h === ghostColor) || [0, ghostColor])[1];
    setMsg(ghostColor
      ? `"${skin.name}" (ghost: ${gLabel}) selected. Reload the TETR.IO tab.`
      : `"${skin.name}" selected. Reload the TETR.IO tab.`, 'ok');
  } catch (e) {
    setMsg('Couldn\'t load the built-in skin: ' + (e.message || e), 'err');
  }
  renderStatus();
}

document.querySelectorAll('.preset').forEach((b) => {
  b.addEventListener('click', () => applyPreset(b.dataset.preset));
});

// Message line. We don't print the "Reload the TETR.IO tab" reminder; the reload button at the top shows that.
let msgTimer = 0;
function setMsg(text, kind = '') {
  const el = $('msg');
  const clean = String(text || '').replace(/\s*Reload the TETR\.IO tab( to see it)?\.?/g, '').trim();
  el.textContent = clean;
  el.className = 'msg' + (clean ? ' show' : '') + (kind ? ' ' + kind : '');
  clearTimeout(msgTimer);
  // Success and info messages disappear after a few seconds; errors stay
  if (clean && kind !== 'err' && !/…$/.test(clean)) msgTimer = setTimeout(() => setMsg(''), 4500);
}

// ---- "Reload needed" indicator ----
// When a setting that affects the game is saved, the reload button at the top turns amber.
const GAME_KEYS = new Set(['master', 'skin', 'bg', 'board', 'sfx', 'game', 'garbage', 'music']);
function setPending(on) {
  const b = $('reload');
  b.classList.toggle('pending', !!on);
  b.title = on
    ? 'Changes are not in the game yet. Click to reload open TETR.IO tabs.'
    : 'Reloads open TETR.IO tabs so your changes show up in the game';
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.skin && typeof renderGarbage === 'function') renderGarbage(); // "From skin" previews
  if (Object.keys(changes).some((k) => GAME_KEYS.has(k) || k.startsWith('sfxf_') || k.startsWith('musf_'))) {
    setPending(true);
    chrome.storage.local.set({ needsReload: true });
  }
});
chrome.storage.local.get('needsReload').then(({ needsReload }) => setPending(!!needsReload));

function drawPreview(canvasId, dataUrl, type) {
  const c = $(canvasId);
  const img = new Image();
  img.onload = () => {
    // For a simple sheet show only the filled area, for connected the whole thing
    let sw = img.width, sh = img.height;
    if (type === 'tetrio') {
      const isGhost = canvasId === 'ghostCanvas';
      sw = Math.round(img.width * (isGhost ? 96 / 128 : 240 / 256));
      sh = Math.round(img.height * (isGhost ? 48 / 128 : 96 / 256));
    }
    const maxW = c.parentElement.clientWidth || 340;
    const scale = Math.min(1, maxW / sw);
    c.width = Math.round(sw * scale);
    c.height = Math.round(sh * scale);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, sw, sh, 0, 0, c.width, c.height);
  };
  img.src = dataUrl;
}

async function renderStatus() {
  const { skin } = await chrome.storage.local.get('skin');
  const on = !!skin && skin.enabled !== false;
  // Thumbnail in the status card: the selected skin
  const th = $('statusThumb');
  th.className = 'thumb statusThumb';
  th.textContent = '';
  th.style.backgroundImage = '';
  if (!skin) {
    th.classList.add('def');
    th.textContent = 'TETR.IO';
  } else if (skin.preset) {
    const src = document.querySelector(`.preset[data-preset="${skin.preset}"] .thumb`);
    if (src) th.style.backgroundImage = src.style.backgroundImage;
  } else if (skin.minos) {
    th.style.backgroundImage = `url(${skin.minos.hd})`;
    if (skin.minos.type === 'connected') th.classList.add('conn');
  }
  th.classList.toggle('off', !!skin && !on);
  $('enabled').checked = skin ? skin.enabled !== false : true;
  $('enabled').disabled = !skin;
  const active = !skin ? 'default' : (skin.preset || '');
  document.querySelectorAll('.preset').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === active);
  });
  if (!skin) {
    $('statusTitle').textContent = 'Default skin';
    $('statusSub').textContent = 'No custom skin loaded.';
  } else {
    $('statusTitle').textContent = skin.name || 'Custom skin';
    const parts = [skin.format || ''];
    if (skin.ghost) parts.push('with ghost');
    if (!on) parts.push('OFF');
    $('statusSub').textContent = parts.filter(Boolean).join(' · ');
  }
  renderSkinLib();
}

async function handleFile(file, kind) {
  if (!file) return;
  setMsg('Processing…');
  try {
    const res = await SkinLib.process(file, kind);
    if (kind === 'minos') {
      draft.minos = res.minos;
      draft.name = file.name.replace(/\.[^.]+$/, '');
      draft.format = res.format;
      // The old strip also produces its own ghost (use it if no ghost was chosen separately)
      if (res.ghost && !draft.ghostFromUser) draft.ghost = res.ghost;
      drawPreview('minoCanvas', res.minos.hd, res.minos.type);
      $('minoMeta').textContent = res.format;
      $('minoPreview').classList.add('show');
      if (res.ghost && !draft.ghostFromUser) {
        drawPreview('ghostCanvas', res.ghost.hd, res.ghost.type);
        $('ghostMeta').textContent = 'Made from the block skin';
        $('ghostPreview').classList.add('show');
      }
    } else {
      draft.ghost = res.ghost;
      draft.ghostFromUser = true;
      drawPreview('ghostCanvas', res.ghost.hd, res.ghost.type);
      $('ghostMeta').textContent = res.format;
      $('ghostPreview').classList.add('show');
    }
    const warn = draft.minos && draft.ghost && draft.minos.type !== draft.ghost.type
      ? ' Note: block and ghost are different types; the ghost may not show in game.'
      : '';
    setMsg('Ready. Now press "Save skin".' + warn, 'ok');
  } catch (e) {
    setMsg(e.message || String(e), 'err');
  }
  $('save').disabled = !draft.minos && !draft.ghost;
}

function wireDrop(labelId, inputId, kind) {
  const label = $(labelId);
  const input = $(inputId);
  input.addEventListener('change', () => handleFile(input.files[0], kind));
  ['dragenter', 'dragover'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.add('drag');
  }));
  ['dragleave', 'drop'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.remove('drag');
  }));
  label.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0], kind));
}

wireDrop('minoDrop', 'minoFile', 'minos');
wireDrop('ghostDrop', 'ghostFile', 'ghost');

// ---- Library: saved skins (mySkins) and backgrounds (myBgs) ----
// Every uploaded skin / background is kept here; the selected one is also in the "skin" / "bg" key
// (that is the data sent to the game). The library entry of the selected one is tracked by libId.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sameSkin = (a, b) => !!a && !!b && (a.minos && a.minos.hd) === (b.minos && b.minos.hd) && (a.ghost && a.ghost.hd) === (b.ghost && b.ghost.hd);

// Adds the skin to the library (reuses an identical one); returns its library id.
async function addSkinToLib(skin) {
  if (!skin || !skin.minos) return null; // not added to the list if only a ghost was uploaded
  const { mySkins = [] } = await chrome.storage.local.get('mySkins');
  const hit = mySkins.find((s) => sameSkin(s, skin));
  if (hit) return hit.id;
  const item = { id: newId(), name: skin.name || 'Skin', format: skin.format || '', minos: skin.minos, ghost: skin.ghost || null, savedAt: Date.now() };
  await chrome.storage.local.set({ mySkins: [item, ...mySkins] });
  return item.id;
}

// Thumbnail for the background list (the full image can be up to 2560px; decoding it in the list is slow)
const makeThumb = (url, w = 360) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = Math.min(w, img.naturalWidth);
    c.height = Math.max(1, Math.round(img.naturalHeight * c.width / img.naturalWidth));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    resolve(c.toDataURL('image/jpeg', 0.8));
  };
  img.onerror = () => resolve(null);
  img.src = url;
});

async function addBgToLib(bg) {
  if (!bg || !bg.url) return null;
  const { myBgs = [] } = await chrome.storage.local.get('myBgs');
  const hit = myBgs.find((b) => b.url === bg.url);
  if (hit) return hit.id;
  const item = { id: newId(), name: bg.name || 'Background', url: bg.url, thumb: await makeThumb(bg.url), width: bg.width, height: bg.height, savedAt: Date.now() };
  await chrome.storage.local.set({ myBgs: [item, ...myBgs] });
  return item.id;
}

// Two-step delete button: the first click shows "Delete?", a second click within 3 s deletes.
function delButton(onDelete) {
  const d = document.createElement('button');
  d.className = 'del';
  d.type = 'button';
  d.textContent = '×';
  d.title = 'Delete';
  let t = 0;
  d.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!d.classList.contains('sure')) {
      d.classList.add('sure');
      d.textContent = 'Delete?';
      t = setTimeout(() => { d.classList.remove('sure'); d.textContent = '×'; }, 3000);
      return;
    }
    clearTimeout(t);
    onDelete();
  });
  return d;
}

async function renderSkinLib() {
  const { mySkins = [], skin } = await chrome.storage.local.get(['mySkins', 'skin']);
  const box = $('mySkins');
  box.textContent = '';
  $('mySkinsEmpty').style.display = mySkins.length ? 'none' : '';
  for (const s of mySkins) {
    const wrap = document.createElement('div');
    wrap.className = 'libItem';
    const b = document.createElement('button');
    b.className = 'preset';
    b.type = 'button';
    b.classList.toggle('active', !!skin && !skin.preset && skin.libId === s.id);
    const th = document.createElement('span');
    th.className = 'thumb' + (s.minos.type === 'connected' ? ' conn' : '');
    th.style.backgroundImage = `url(${s.minos.hd})`;
    const nm = document.createElement('b');
    nm.textContent = s.name;
    nm.title = s.name;
    const sm = document.createElement('small');
    sm.textContent = [s.minos.type === 'connected' ? 'Connected' : '', s.ghost ? 'with ghost' : ''].filter(Boolean).join(' · ') || 'Block skin';
    b.append(th, nm, sm);
    b.addEventListener('click', () => useLibSkin(s.id));
    wrap.append(b, delButton(() => deleteLibSkin(s.id)));
    box.appendChild(wrap);
  }
}

async function useLibSkin(id) {
  const { mySkins = [] } = await chrome.storage.local.get('mySkins');
  const s = mySkins.find((x) => x.id === id);
  if (!s) return;
  const skin = { name: s.name, format: s.format, minos: s.minos, ghost: s.ghost || null, preset: null, libId: s.id, enabled: true, savedAt: Date.now() };
  await chrome.storage.local.set({ skin });
  clearDraft();
  setMsg(`"${s.name}" selected. Reload the TETR.IO tab.`, 'ok');
  renderStatus();
}

async function deleteLibSkin(id) {
  const { mySkins = [], skin } = await chrome.storage.local.get(['mySkins', 'skin']);
  const s = mySkins.find((x) => x.id === id);
  await chrome.storage.local.set({ mySkins: mySkins.filter((x) => x.id !== id) });
  if (skin && !skin.preset && skin.libId === id) {
    await chrome.storage.local.remove('skin'); // the skin in use was deleted: back to default
    setMsg(`"${s ? s.name : 'Skin'}" deleted, switched back to the default skin. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg(`"${s ? s.name : 'Skin'}" deleted.`, 'ok');
  }
  renderStatus();
}

async function renderBgLib() {
  const { myBgs = [], bg } = await chrome.storage.local.get(['myBgs', 'bg']);
  const box = $('myBgs');
  box.textContent = '';
  box.style.display = myBgs.length ? '' : 'none';
  for (const it of myBgs) {
    const wrap = document.createElement('div');
    wrap.className = 'libItem';
    const b = document.createElement('button');
    b.className = 'pick';
    b.type = 'button';
    b.title = `${it.name} (${it.width}×${it.height})`;
    b.classList.toggle('active', !!bg && bg.libId === it.id);
    const img = document.createElement('img');
    img.alt = it.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = it.thumb || it.url;
    b.appendChild(img);
    b.addEventListener('click', () => useLibBg(it.id));
    wrap.append(b, delButton(() => deleteLibBg(it.id)));
    box.appendChild(wrap);
  }
}

async function useLibBg(id) {
  const { myBgs = [] } = await chrome.storage.local.get('myBgs');
  const it = myBgs.find((x) => x.id === id);
  if (!it) return;
  await chrome.storage.local.set({ bg: { url: it.url, width: it.width, height: it.height, name: it.name, libId: it.id, enabled: true, savedAt: Date.now() } });
  setMsg(`Background "${it.name}" selected. Reload the TETR.IO tab.`, 'ok');
  renderBg();
}

async function deleteLibBg(id) {
  const { myBgs = [], bg } = await chrome.storage.local.get(['myBgs', 'bg']);
  const it = myBgs.find((x) => x.id === id);
  await chrome.storage.local.set({ myBgs: myBgs.filter((x) => x.id !== id) });
  if (bg && bg.libId === id) {
    await chrome.storage.local.remove('bg'); // the background in use was deleted: the game's own backgrounds
    setMsg(`"${it ? it.name : 'Background'}" deleted; the game's own backgrounds will return. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg(`"${it ? it.name : 'Background'}" deleted.`, 'ok');
  }
  renderBg();
}

// Move a skin / background uploaded before this feature into the library
async function migrateLib() {
  const { skin, bg } = await chrome.storage.local.get(['skin', 'bg']);
  if (skin && !skin.preset && skin.minos && !skin.libId) {
    skin.libId = await addSkinToLib(skin);
    await chrome.storage.local.set({ skin });
  }
  if (bg && bg.url && !bg.libId) {
    bg.libId = await addBgToLib(bg);
    await chrome.storage.local.set({ bg });
  }
  // Entries without a thumbnail (old records from a backup)
  const { myBgs = [] } = await chrome.storage.local.get('myBgs');
  if (myBgs.some((b) => !b.thumb)) {
    for (const b of myBgs) if (!b.thumb) b.thumb = await makeThumb(b.url);
    await chrome.storage.local.set({ myBgs });
  }
}

$('save').addEventListener('click', async () => {
  const { skin: old } = await chrome.storage.local.get('skin');
  const skin = {
    name: draft.minos ? draft.name : (old && old.name) || 'Custom ghost',
    format: draft.minos ? draft.format : (old && old.format) || '',
    minos: draft.minos || (old && old.minos) || null,
    ghost: draft.ghost || (old && old.ghost) || null,
    preset: null, // a manually uploaded skin is no longer a preset
    enabled: true,
    savedAt: Date.now()
  };
  try {
    if (draft.minos) {
      skin.libId = await addSkinToLib(skin);
    } else if (old && !old.preset && old.libId) {
      // Only a ghost was added to a saved skin: update the library entry too
      skin.libId = old.libId;
      const { mySkins = [] } = await chrome.storage.local.get('mySkins');
      await chrome.storage.local.set({ mySkins: mySkins.map((s) => (s.id === skin.libId ? { ...s, ghost: skin.ghost } : s)) });
    }
    await chrome.storage.local.set({ skin });
    clearDraft();
    setMsg(skin.libId ? 'Saved and added to "Your skins". Reload the TETR.IO tab.' : 'Saved! Reload the TETR.IO tab to see it.', 'ok');
  } catch (e) {
    setMsg('Couldn\'t save: ' + (e.message || e), 'err');
  }
  renderStatus();
});

$('reset').addEventListener('click', async () => {
  await chrome.storage.local.remove('skin');
  clearDraft();
  setMsg('Switched back to the default skin. Your saved skins are still in the list. Reload the TETR.IO tab.', 'ok');
  renderStatus();
});

$('enabled').addEventListener('change', async () => {
  const { skin } = await chrome.storage.local.get('skin');
  if (!skin) return;
  skin.enabled = $('enabled').checked;
  await chrome.storage.local.set({ skin });
  setMsg(skin.enabled ? 'Turned on. Reload the TETR.IO tab.' : 'Turned off. Reload the TETR.IO tab.', 'ok');
  renderStatus();
});

async function reloadTetrio() {
  const tabs = await chrome.tabs.query({ url: 'https://tetr.io/*' });
  if (!tabs.length) {
    // No open tab means nothing to reload: tetr.io comes up with the new settings next time
    await chrome.storage.local.set({ needsReload: false });
    setPending(false);
    setMsg('No TETR.IO tab is open. Settings load automatically when you open the game.', '');
    return;
  }
  for (const t of tabs) chrome.tabs.reload(t.id);
  await chrome.storage.local.set({ needsReload: false });
  setPending(false);
  setMsg(tabs.length > 1 ? `Reloaded ${tabs.length} TETR.IO tab(s).` : 'TETR.IO reloaded.', 'ok');
}
$('reload').addEventListener('click', reloadTetrio);

// ---- Sekmeler ----
function showTab(id) {
  document.querySelectorAll('nav.tabs button').forEach((b) => {
    b.classList.toggle('on', b.dataset.tab === id);
    b.setAttribute('aria-selected', b.dataset.tab === id ? 'true' : 'false');
  });
  document.querySelectorAll('section[data-tab]').forEach((s) => s.classList.toggle('on', s.dataset.tab === id));
  try { localStorage.setItem('tskinTab', id); } catch (_) { /* ignore */ }
}
document.querySelectorAll('nav.tabs button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
try {
  const last = localStorage.getItem('tskinTab');
  if (last && document.querySelector(`section[data-tab="${last}"]`)) showTab(last);
} catch (_) { /* ignore */ }

$('openTab').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') });
  window.close();
});

// ---- Arka plan ----
// The image is scaled down to at most 2560px and stored as JPEG (keeps storage and page load small).
const BG_MAX = 2560;

function bgFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) return reject(new Error('Couldn\'t read the image size.'));
      const k = Math.min(1, BG_MAX / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#000'; // transparent areas become black
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve({ url: c.toDataURL('image/jpeg', 0.9), width: c.width, height: c.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Couldn\'t open the image. Is it a valid PNG/JPG/WebP?'));
    };
    img.src = url;
  });
}

async function renderBg() {
  const { bg } = await chrome.storage.local.get('bg');
  $('bgPreview').classList.toggle('show', !!bg);
  $('bgEnabled').checked = bg ? bg.enabled !== false : true;
  $('bgEnabled').disabled = !bg;
  $('bgRemove').disabled = !bg;
  $('bgPreview').classList.toggle('inLib', !!(bg && bg.libId));
  if (bg) {
    // If it's in the list, the large preview is hidden (no need to decode the full image for nothing)
    if (bg.libId) $('bgImg').removeAttribute('src'); else $('bgImg').src = bg.url;
    const kb = Math.round(bg.url.length * 0.75 / 1024);
    $('bgMeta').textContent = `${bg.name || 'Background'} · ${bg.width}×${bg.height} · ~${kb} KB` +
      (bg.enabled === false ? ' · OFF' : '');
  }
  renderBgLib();
}

async function handleBgFile(file) {
  if (!file) return;
  setMsg('Processing background…');
  try {
    const res = await bgFromFile(file);
    const bg = { ...res, name: file.name.replace(/\.[^.]+$/, ''), enabled: true, savedAt: Date.now() };
    bg.libId = await addBgToLib(bg);
    await chrome.storage.local.set({ bg });
    setMsg('Background saved and added to the list. Reload the TETR.IO tab.', 'ok');
  } catch (e) {
    setMsg('Couldn\'t save the background: ' + (e.message || e), 'err');
  }
  $('bgFile').value = '';
  renderBg();
}

(() => {
  const label = $('bgDrop');
  $('bgFile').addEventListener('change', () => handleBgFile($('bgFile').files[0]));
  ['dragenter', 'dragover'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.add('drag');
  }));
  ['dragleave', 'drop'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.remove('drag');
  }));
  label.addEventListener('drop', (e) => handleBgFile(e.dataTransfer.files[0]));
})();

$('bgEnabled').addEventListener('change', async () => {
  const { bg } = await chrome.storage.local.get('bg');
  if (!bg) return;
  bg.enabled = $('bgEnabled').checked;
  await chrome.storage.local.set({ bg });
  setMsg(bg.enabled ? 'Background turned on. Reload the TETR.IO tab.' : 'Background turned off. Reload the TETR.IO tab.', 'ok');
  renderBg();
});

$('bgRemove').addEventListener('click', async () => {
  await chrome.storage.local.remove('bg');
  setMsg('Background removed (still in the list); the game\'s own backgrounds will return. Reload the TETR.IO tab.', 'ok');
  renderBg();
});

// ---- Garbage blocks ----
// chrome.storage.local.garbage = { preset, enabled, tile, tileDark, custom: { tile, tileDark, name } }
// In game, the two garbage cells on the block sheet of the skin in use (or the game's own) are replaced with these.
const GB_PRESETS = [
  ['default', 'Default', 'the skin\'s own garbage'],
  ['tetrio-black', 'TETR.IO black', 'the game\'s piece, black'],
  ['tetrio-gray', 'TETR.IO gray', 'the game\'s piece, garbage gray'],
  ['skin-black', 'Black from skin', 'selected skin\'s piece, black'],
  ['skin-gray', 'Gray from skin', 'selected skin\'s piece, garbage gray'],
  ['tetrio-red', 'TETR.IO red', 'the game\'s piece, red'],
  ['skin-red', 'Red from skin', 'selected skin\'s piece, red'],
  ['siyah', 'Flat black', 'thin edge'],
  ['tarama', 'Hatched', 'gray, striped'],
  ['acik', 'Light gray', 'for light backgrounds'],
  ['kirmizi', 'Dark red', 'stands out'],
  ['custom', 'Your image', 'the block you uploaded']
];
// Made in game from the piece texture (no image stored)
const GB_DERIVED = new Set(['tetrio-black', 'tetrio-gray', 'tetrio-red', 'skin-black', 'skin-gray', 'skin-red']);
const loadImg = (url) => new Promise((resolve) => {
  const i = new Image();
  i.onload = () => resolve(i);
  i.onerror = () => resolve(null);
  i.src = url;
});
// Block sheet of the selected skin for previews (simple/tetrio type only; otherwise the game's own skin is used)
let gbSkinSheet = { key: null, img: null };
async function currentSkinSheet() {
  const { skin } = await chrome.storage.local.get('skin');
  const m = skin && skin.enabled !== false && skin.minos && skin.minos.type === 'tetrio' ? skin.minos : null;
  const url = m ? (m.hd || m.uhd) : null;
  if (gbSkinSheet.key !== url) gbSkinSheet = { key: url, img: url ? await loadImg(url) : null };
  return gbSkinSheet.img;
}
async function gbTilesFor(id, garbage) {
  if (id === 'custom') return garbage && garbage.custom;
  if (id === 'default') return null;
  if (id.startsWith('skin-')) {
    const img = await currentSkinSheet();
    const tone = id.slice(5);
    if (img) return { tile: SkinLib.toneCell(img, tone, false).toDataURL(), tileDark: SkinLib.toneCell(img, tone, true).toDataURL() };
    return SkinLib.garbageTiles('tetrio-' + tone, 48); // no skin: the game's own piece
  }
  return SkinLib.garbageTiles(id, 48);
}
async function drawGbThumb(canvas, id, garbage) {
  const W = 66, H = 20, s = 18;
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, W, H);
  const t = await gbTilesFor(id, garbage);
  if (!t) { // default: looks like TETR.IO's gray garbage
    [0, 1, 2].forEach((k) => { ctx.fillStyle = k === 2 ? '#3a3a3a' : '#5a5a5a'; ctx.fillRect(3 + k * 21, 1, s, s); });
    return;
  }
  const [a, b] = await Promise.all([loadImg(t.tile), loadImg(t.tileDark || t.tile)]);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, W, H);
  [a, a, b].forEach((img, k) => { if (img) ctx.drawImage(img, 3 + k * 21, 1, s, s); });
}

let gbButtonsBuilt = false;
async function renderGarbage() {
  const { garbage } = await chrome.storage.local.get('garbage');
  const active = garbage && garbage.preset ? garbage.preset : 'default';
  const box = $('gbPresets');
  if (!gbButtonsBuilt) {
    gbButtonsBuilt = true;
    for (const [id, name, desc] of GB_PRESETS) {
      const b = document.createElement('button');
      b.className = 'gstyle';
      b.type = 'button';
      b.dataset.gb = id;
      const cv = document.createElement('canvas');
      const tx = document.createElement('span');
      const nb = document.createElement('b');
      nb.textContent = name;
      const sm = document.createElement('small');
      sm.textContent = desc;
      tx.append(nb, sm);
      b.append(cv, tx);
      b.addEventListener('click', () => setGarbage(id));
      box.appendChild(b);
    }
  }
  for (const b of box.querySelectorAll('button')) {
    const id = b.dataset.gb;
    b.classList.toggle('active', id === active);
    if (id === 'custom') b.style.display = garbage && garbage.custom ? '' : 'none';
    drawGbThumb(b.querySelector('canvas'), id, garbage);
  }
  $('gbEnabled').checked = active !== 'default' && garbage.enabled !== false;
  $('gbEnabled').disabled = active === 'default';
}

async function setGarbage(id, custom) {
  const { garbage: old } = await chrome.storage.local.get('garbage');
  const keep = custom || (old && old.custom) || null;
  if (id === 'default') {
    if (keep) await chrome.storage.local.set({ garbage: { preset: 'default', enabled: true, custom: keep } });
    else await chrome.storage.local.remove('garbage');
    setMsg('Garbage blocks are back to default. Reload the TETR.IO tab.', 'ok');
  } else {
    const t = id === 'custom' ? keep : GB_DERIVED.has(id) ? { tile: null, tileDark: null } : SkinLib.garbageTiles(id);
    if (!t) return;
    await chrome.storage.local.set({ garbage: { preset: id, enabled: true, tile: t.tile, tileDark: t.tileDark, custom: keep } });
    const name = (GB_PRESETS.find(([k]) => k === id) || [0, id])[1];
    setMsg(`Garbage blocks: ${name}. Reload the TETR.IO tab.`, 'ok');
  }
  renderGarbage();
}

async function handleGarbageFile(file) {
  if (!file) return;
  try {
    const t = await SkinLib.garbageFromFile(file);
    await setGarbage('custom', { tile: t.tile, tileDark: t.tileDark, name: file.name.replace(/\.[^.]+$/, '') });
  } catch (e) {
    setMsg('Couldn\'t load the garbage block: ' + (e.message || e), 'err');
  }
  $('gbFile').value = '';
}
(() => {
  const label = $('gbDrop');
  $('gbFile').addEventListener('change', () => handleGarbageFile($('gbFile').files[0]));
  ['dragenter', 'dragover'].forEach((ev) => label.addEventListener(ev, (e) => { e.preventDefault(); label.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => label.addEventListener(ev, (e) => { e.preventDefault(); label.classList.remove('drag'); }));
  label.addEventListener('drop', (e) => handleGarbageFile(e.dataTransfer.files[0]));
})();
$('gbEnabled').addEventListener('change', async () => {
  const { garbage } = await chrome.storage.local.get('garbage');
  if (!garbage) return;
  garbage.enabled = $('gbEnabled').checked;
  await chrome.storage.local.set({ garbage });
  setMsg(garbage.enabled ? 'Garbage skin turned on. Reload the TETR.IO tab.' : 'Garbage skin turned off. Reload the TETR.IO tab.', 'ok');
});

migrateLib().catch(() => {}).then(() => { renderStatus(); renderBg(); renderGarbage(); });
