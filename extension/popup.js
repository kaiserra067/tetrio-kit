const $ = (id) => document.getElementById(id);

if (new URLSearchParams(location.search).has('tab')) document.body.classList.add('wide');
// Settings window in TETR.IO Desktop (F9): panel-preload.js defines window.tskinDesktop
if (window.tskinDesktop) document.body.classList.add('desktop');
try { $('ver').textContent = 'v' + chrome.runtime.getManifest().version; } catch (_) { /* ignore */ }

// A tab's content is filled when the tab is opened for the first time: onTab(tab, fn). The Skin tab has three parts:
// 'skin/skin', 'skin/garbage' and 'skin/wallpaper'
const SUBS = ['skin', 'garbage', 'wallpaper'];
let sub = 'skin'; // the part of the Skin tab that is open
try { const s = localStorage.getItem('tskinSub'); if (SUBS.includes(s)) sub = s; } catch (_) { /* ignore */ }
const tabWait = new Map(), tabOpened = new Set(['skin', 'skin/' + sub]);
try { // the tab open last time (showTab, below)
  const t = localStorage.getItem('tskinTab');
  if (t && t !== 'skin' && document.querySelector(`section[data-tab="${t}"]`)) { tabOpened.clear(); tabOpened.add(t); }
} catch (_) { /* ignore */ }
function onTab(id, fn) {
  if (tabOpened.has(id)) fn();
  else tabWait.set(id, [...(tabWait.get(id) || []), fn]);
}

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
// Seven colors that stay apart with red, green and blue color blindness (computed with the Machado 2009 model)
const COLORBLIND_PALETTE = ['B81534', 'E97E51', 'FFFF3C', '9FF4C9', '049792', '5152B2', 'DFA6FF', '8A8F9C', '6B6F7A', '45484F'];
const LAVA_PALETTE = ['FF3B30', 'FF8A1C', 'FFE03A', '5BEB4A', '2EDCF5', '4A78FF', 'C04DFF', '6E7078', '5A5C63', '3A3C42'];
const WINDOW_PALETTE = ['D9303E', 'EE8420', 'F4CB2E', '35B257', '35BFDD', '2F5CD8', '9240CF', '6B707C', '5A5E68', '3D4048'];
const WOOD_PALETTE = ['BE3F36', 'D97C2C', 'E3BC4A', '6FA043', '46A9B4', '3F62B5', '8A4AA3', '6E6A68', '5D5A59', '403E3E'];
const PAPER_PALETTE = ['E2474F', 'F28C38', 'F0C22F', '57B560', '3DB4D1', '4467CB', '9B5CC9', '74777F', '62656D', '45474E'];
const INK_PALETTE = ['D42F3A', 'EE7A1E', 'EDB711', '3FA84C', '27AFD0', '2F56C8', '8C3FC4', '74777F', '62656D', '45474E'];
const STYLED = [
  ['cam', 'Glass', 'Shiny, like glass', VIVID_PALETTE],
  ['neon', 'Neon', 'Dark block, glowing edge', NEON_PALETTE],
  ['piksel', 'Pixel', '8-bit, retro', RETRO_PALETTE],
  ['seker', 'Candy', 'Rounded, like jelly', VIVID_PALETTE],
  ['metal', 'Metal', 'Brushed metal', VIVID_PALETTE],
  ['pastel', 'Pastel', 'Soft tones', PASTEL_PALETTE],
  ['gloss', 'Arcade Gloss', 'Beveled, strong shine', VIVID_PALETTE],
  ['bit16', '16-bit', 'Pixel shading, sharp edges', RETRO_PALETTE],
  ['pixeljelly', 'Pixel Jelly', 'Round pixels, wet shine', VIVID_PALETTE],
  ['colorblind', 'Color-blind friendly', 'Colors that stay apart', COLORBLIND_PALETTE],
  ['lav', 'Lava Crust', 'Cooled rock, molten cracks', LAVA_PALETTE],
  ['vitray', 'Stained Glass', 'Colored panes set in lead', WINDOW_PALETTE],
  ['kakma', 'Wood Inlay', 'Dyed wood with a pale star', WOOD_PALETTE],
  ['origami', 'Origami', 'Folded paper pinwheel', PAPER_PALETTE],
  ['devre', 'Circuit Board', 'Gold lines and a small chip', VIVID_PALETTE],
  ['galaksi', 'Galaxy', 'A spiral of stars in every block', LAVA_PALETTE],
  ['nakis', 'Embroidery', 'Stitched thread on cloth', PAPER_PALETTE],
  ['fener', 'Paper Lantern', 'Lit from inside, bamboo ribs', PAPER_PALETTE],
  ['holo', 'Holo Foil', 'Crinkled foil, shifting colors', VIVID_PALETTE],
  ['firca', 'Ink Brush', 'One brush stroke on rice paper', INK_PALETTE]
];
// ---- Favorites: a star on every skin and wallpaper card; the starred ones are shown again at the top ----
// chrome.storage.local.favs = { skins: [key], bgs: [key] }. Keys: set-<preset id>, ready-<wallpaper>, live-<scene>, my-<library id>
const favs = { skins: [], bgs: [] };
const favItems = { skins: new Map(), bgs: new Map() }; // key -> { make: () => card (a button), on: () => is it in use }
const FAV_BOX = { skins: 'favSkins', bgs: 'favBgs' };
const favRead = chrome.storage.local.get('favs').then(({ favs: v }) => takeFavs(v));
function takeFavs(v) {
  for (const k of Object.keys(favs)) favs[k] = v && Array.isArray(v[k]) ? v[k].filter((x) => typeof x === 'string') : [];
  for (const k of Object.keys(favs)) renderFavs(k);
}
function starButton(kind, key) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'star';
  b.dataset.fav = key;
  b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6l1.9 4 4.4.6-3.2 3 .8 4.4L8 11.5l-3.9 2.1.8-4.4-3.2-3 4.4-.6z"/></svg>';
  markStar(b, favs[kind].includes(key));
  b.addEventListener('click', (e) => { e.stopPropagation(); toggleFav(kind, key); });
  return b;
}
function markStar(b, on) {
  b.classList.toggle('on', on);
  b.title = on ? 'Remove from favorites' : 'Add to favorites';
  b.setAttribute('aria-label', b.title);
  b.setAttribute('aria-pressed', String(on));
}
// Puts a card into a box with its star; returns the box
function withStar(kind, key, card) {
  const wrap = document.createElement('div');
  wrap.className = 'libItem';
  if (card.parentElement) card.replaceWith(wrap);
  wrap.append(card, starButton(kind, key));
  return wrap;
}
async function saveFavs() {
  const value = { skins: [...favs.skins], bgs: [...favs.bgs] };
  PanelSync.mine('favs', value);
  await chrome.storage.local.set({ favs: value });
}
async function toggleFav(kind, key) {
  await favRead;
  const on = !favs[kind].includes(key);
  favs[kind] = on ? [...favs[kind], key] : favs[kind].filter((k) => k !== key);
  renderFavs(kind);
  try { await saveFavs(); } catch (e) { setMsg('Couldn\'t save: ' + (e.message || e), 'err'); }
}
// An upload was deleted: its star goes with it
async function dropFav(kind, key) {
  await favRead;
  favItems[kind].delete(key);
  if (!favs[kind].includes(key)) return;
  favs[kind] = favs[kind].filter((k) => k !== key);
  renderFavs(kind);
  await saveFavs();
}
const favShown = {};
function renderFavs(kind) {
  const box = $(FAV_BOX[kind]), items = favItems[kind];
  const keys = favs[kind].filter((k) => items.has(k));
  const now = keys.map((k) => k + ':' + (items.get(k).ver || '')).join('\n');
  if (favShown[kind] !== now) { // the cards are made again only if the list changed
    favShown[kind] = now;
    box.replaceChildren(...keys.map((k) => withStar(kind, k, items.get(k).make())));
  }
  keys.forEach((k, i) => box.children[i].firstChild.classList.toggle('active', !!items.get(k).on()));
  $(FAV_BOX[kind] + 'Hint').hidden = keys.length > 0;
  for (const b of document.querySelectorAll(`[data-sub="${kind === 'bgs' ? 'wallpaper' : 'skin'}"] .star`)) {
    const on = favs[kind].includes(b.dataset.fav);
    if (on !== b.classList.contains('on')) markStar(b, on);
  }
}
// Cards at the top: a skin card (picture, name, text) and a wallpaper card (picture only, name on hover)
function favCard(name, text, thumb, use) {
  const b = document.createElement('button'), nm = document.createElement('b'), sm = document.createElement('small');
  b.type = 'button';
  b.className = 'preset';
  nm.textContent = nm.title = name;
  sm.textContent = text;
  b.append(thumb, nm, ...(text ? [sm] : []));
  b.addEventListener('click', use);
  return b;
}
function wallCard(name, src, use) {
  const b = document.createElement('button'), img = document.createElement('img');
  b.type = 'button';
  b.className = 'pick';
  b.title = name;
  img.alt = name;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = src;
  b.append(img);
  b.addEventListener('click', use);
  return b;
}
let skinInUse = 'default', bgInUse = null; // preset id or 'my-<id>' of the skin in use; key of the background in use
let sceneCovers = false; // a live scene is shown instead of the background (live.js)
// A ready skin: its star, and how it looks among the favorites
function presetFav(card, name, text) {
  const id = card.dataset.preset;
  favItems.skins.set('set-' + id, {
    on: () => skinInUse === id,
    make: () => {
      const th = document.createElement('span');
      copyThumb(id, th);
      const b = favCard(name, text, th, () => applyPreset(id));
      if (card.title) b.title = card.title;
      return b;
    }
  });
  return withStar('skins', 'set-' + id, card);
}
// The picture of a ready skin's card, on another element
function copyThumb(id, th) {
  th.className = 'thumb';
  return loadThumb(id).then(() => {
    const src = document.querySelector(`.preset[data-preset="${id}"] .thumb`);
    if (!src) return;
    th.style.backgroundImage = src.style.backgroundImage;
    th.textContent = src.textContent;
    for (const c of ['small', 'def']) th.classList.toggle(c, src.classList.contains(c));
  });
}
// The four cards written in popup.html (i18n.js has already translated them there: the English text is needed)
for (const [id, name, text] of [['default', 'Default', "The game's own skin"], ['sade-pro', 'Clean Pro', 'Flat blocks, thin edge'], ['duz', 'Flat Color', 'Each piece in its own color'], ['mono', 'Mono', 'One color, the plainest']]) {
  presetFav(document.querySelector(`.presets > [data-preset="${id}"]`), name, text);
}

// Pictures on the skin cards: small files made by tools/stills.js (presets/thumbs/<name>.webp), loaded when the card comes
// into view. Without the file: the whole sheet (community skins), or the skin is drawn here (drawn skins).
const thumbs = new Map(); // preset id -> { el, file, full: () => url of the whole sheet, done: promise }
function loadThumb(id) {
  const t = thumbs.get(id);
  if (!t) return Promise.resolve();
  if (!t.done) {
    thumbSeen.unobserve(t.el);
    t.done = new Promise((resolve) => {
      const show = (url, small) => { t.el.classList.toggle('small', small); t.el.style.backgroundImage = `url(${url})`; resolve(); };
      const img = new Image();
      img.onload = () => show(t.file, true);
      img.onerror = () => show(t.full(), false);
      img.src = t.file;
    });
  }
  return t.done;
}
const thumbSeen = new IntersectionObserver((list) => {
  for (const e of list) if (e.isIntersecting) loadThumb(e.target.parentElement.dataset.preset);
}, { rootMargin: '150px' });
function addThumb(id, el, name, full) {
  thumbs.set(id, { el, file: `presets/thumbs/${name}.webp`, full });
  thumbSeen.observe(el);
}
// A long grid of cards: the first ones and the selected one, with a button for the rest
function foldGrid(box, first) {
  const cards = box.querySelectorAll(':scope > .libItem');
  if (cards.length <= first + 2) return;
  cards.forEach((c, i) => c.classList.toggle('past', i >= first));
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'btn quiet moreBtn';
  const label = () => {
    const open = box.classList.contains('open');
    more.textContent = open ? 'Show less' : `Show all (${cards.length})`;
    more.setAttribute('aria-expanded', String(open));
  };
  more.addEventListener('click', () => {
    box.classList.toggle('open');
    label();
    if (!box.classList.contains('open')) box.parentElement.scrollIntoView({ block: 'nearest' });
  });
  label();
  box.after(more);
}
for (const [id, name, desc, pal] of STYLED) {
  // Styles with their own drawing (skinlib.js CELL_STYLES); the others are flat blocks with a thin edge
  const make = (onlyHd) => (SkinLib.CELL_STYLES[id] ? SkinLib.styledSheet(id, pal, onlyHd) : SkinLib.flatSheet(pal, 2));
  PRESETS[id] = { name, minos: () => make(false) };
  const b = document.createElement('button');
  b.className = 'preset';
  b.dataset.preset = id;
  const th = document.createElement('span');
  th.className = 'thumb';
  addThumb(id, th, 'drawn-' + id, () => make(true).hd);
  const nm = document.createElement('b');
  nm.textContent = name;
  const sm = document.createElement('small');
  sm.textContent = desc;
  b.append(th, nm, sm);
  document.querySelector('.presets').appendChild(presetFav(b, name, desc));
}
foldGrid(document.querySelector('.presets'), 12);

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
  ['pixel-arcade', 'pixel-arcade', 'Pixel Arcade', '16-bit, shiny edges', 'Buch', 'CC0', OGA + 'content/arcade-pack'],
  ['pixel-ruby', 'pixel-ruby', 'Pixel Ruby', 'Cut gem, pixel shine', 'Kutejnikov', 'CC0', OGA + 'content/metal-blocks-and-misc-elements'],
  ['pixel-plate', 'pixel-plate', 'Pixel Plate', 'Shiny metal plate', 'Kutejnikov', 'CC0', OGA + 'content/metal-blocks-and-misc-elements'],
  ['arcade-gem', 'arcade-gem', 'Arcade Gem', '8-bit, shiny stripes', 'R3tr0BoiDX', 'CC0', OGA + 'content/nes-gems'],
  ['puzzle-panel', 'puzzle-panel', 'Puzzle Panel', 'Pixel, soft corners', 'Haley Halcyon', 'CC0', OGA + 'content/color-match-puzzle-rainbow-panels'],
  ['crystal', 'crystal', 'Crystal', 'Bright, faceted', 'Matriax', 'CC0', OGA + 'content/match-3-tiles'],
  ['gloss-button', 'gloss-button', 'Gloss Button', 'Two tones, clean', 'Kenney', 'CC0', OGA + 'content/ui-pack'],
  ['soft-fold', 'soft-fold', 'Soft Fold', 'Round, soft shadow', 'PunyGames', 'CC0', OGA + 'content/puzzle-tiles'],
  ['googly-eyes', 'googly-eyes', 'Googly Eyes', 'Big eyes, glossy jelly', 'GameArtForge', 'CC BY 3.0', 'https://opengameart.org/content/blocks-set-01'],
  ['letter-tiles', 'letter-tiles', 'Letter Tiles', 'Every piece has its letter', 'Kenney', 'CC0', 'https://opengameart.org/content/letter-tiles'],
  ['dice', 'dice', 'Dice', 'Colored dice, white dots', 'JamesWhite', 'CC0', 'https://opengameart.org/content/dice-4'],
  ['rune-stone', 'rune-stone', 'Rune Stone', 'Carved rock, a rune each', 'ztn', 'CC0', 'https://opengameart.org/content/collection-of-rune-stones-seamless-tiles'],
  ['pebble-signs', 'pebble-signs', 'Pebble Signs', 'Pixel pebble, carved sign', 'Buch', 'CC0', 'https://opengameart.org/content/match-3'],
  ['hazard-plate', 'hazard-plate', 'Hazard Plate', 'Warning stripes, four screws', 'qubodup', 'CC0', 'https://opengameart.org/content/space-blocks'],
  ['candy-swirl', 'candy-swirl', 'Candy Swirl', 'Hard candy with a swirl', 'pzUH', 'CC0', 'https://opengameart.org/content/candy-button-pack'],
  ['cut-gem', 'cut-gem', 'Cut Gem', 'Square gem, small sparkles', 'Sylly', 'CC0', 'https://opengameart.org/content/gem-match-3-set'],
  ['painted-crate', 'painted-crate', 'Painted Crate', 'Hand-drawn wooden box', 'Cpt_Flash', 'CC0', 'https://opengameart.org/content/2d-wooden-box'],
  ['truffle-box', 'truffle-box', 'Truffle Box', 'Hearts, drizzle, sprinkles', 'Darkvinter', 'CC BY 4.0', 'https://opengameart.org/content/neapolitan-dessert-game-kit-ui'],
  ['temple-carving', 'temple-carving', 'Temple Carving', 'Pixel rings cut in stone', 'etqws3', 'CC0', 'https://opengameart.org/content/square-block-textures'],
  ['folk-tile', 'folk-tile', 'Folk Tile', 'Pixel flower, checked frame', 'second', 'CC0', 'https://opengameart.org/content/leaning-into-the-grid-16x16-tiles'],
  ['kaomoji', 'kaomoji', 'Kaomoji', 'A text face on every piece', 'Epic Runes', 'CC0', 'https://opengameart.org/content/match-tiles-emoji-asset-public-domain'],
  ['w-candy-cane', 'candy-cane', 'Candy Cane', 'White and colored stripes', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Candy001'],
  ['w-ice-block', 'ice-block', 'Ice Block', 'Frosted edge, real ice', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Ice002'],
  ['w-ornament', 'ornament', 'Snowflake Ornament', 'Engraved, for winter', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=ChristmasTreeOrnament022'],
  ['w-agate', 'agate', 'Agate', 'Polished stone, wavy bands', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Onyx006'],
  ['w-terrazzo', 'terrazzo', 'Terrazzo', 'Stone chips, polished', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Terrazzo018'],
  ['w-old-paint', 'old-paint', 'Peeling Paint', 'Worn paint on steel', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Metal064'],
  ['w-dark-marble', 'dark-marble', 'Dark Marble', 'Black stone, colored veins', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Marble016'],
  ['w-tufted-leather', 'tufted-leather', 'Tufted Leather', 'Padded, with a button', 'ambientCG', 'CC0', 'https://ambientcg.com/view?id=Leather037'],
  ['w-tread-plate', 'tread-plate', 'Tread Plate', 'Painted steel, four rivets', 'Rob Tuytel (Poly Haven)', 'CC0', 'https://polyhaven.com/a/metal_plate'],
  ['w-picnic', 'picnic', 'Picnic Cloth', 'Checked fabric, stitched', 'colormass, Rico Cilliers (Poly Haven)', 'CC0', 'https://polyhaven.com/a/gingham_check'],
  ['w-denim-patch', 'denim-patch', 'Denim Patch', 'Double seam, copper rivet', 'colormass, Rico Cilliers (Poly Haven)', 'CC0', 'https://polyhaven.com/a/denim_fabric_03'],
  ['w-waffle-knit', 'waffle-knit', 'Waffle Cotton', 'Soft fabric, deep squares', 'colormass, Rico Cilliers (Poly Haven)', 'CC0', 'https://polyhaven.com/a/waffle_pique_cotton']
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
  addThumb(id, th, fname, () => file);
  const nm = document.createElement('b');
  nm.textContent = name;
  const sm = document.createElement('small');
  sm.textContent = desc;
  b.append(th, nm, sm);
  $('communityPresets').appendChild(presetFav(b, name, desc));
}
foldGrid($('communityPresets'), 8);

function refreshThumbs() {
  $('thumbSade').style.backgroundImage = `url(${SkinLib.flatSheet(SADE_PALETTE, 2, true).hd})`;
  $('thumbDuz').style.backgroundImage = `url(${SkinLib.flatSheet(SADE_PALETTE, 0, true).hd})`;
  $('thumbMono').style.backgroundImage = `url(${SkinLib.flatSheet(SkinLib.monoColors(monoColor), 2, true).hd})`;
  favItems.skins.get('set-mono').ver = monoColor; // its picture changed
  renderFavs('skins');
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
//   'piece'   = our ghost, in the falling piece's color, transparent (ghostAlpha)
//   'tp-skin' = the piece of the skin you use, in the falling piece's color, transparent (ghostAlpha)
//   'frame'   = only an outline in the piece's color (ghostAlpha)
//   'skin-frame' = only the border of the skin's piece, made by inject.js while the game loads (ghostAlpha)
// The old tp-tetrio / tp-sade / tp-duz choices count as tp-skin.
const GHOST_COLORS = [['', 'Default (white)'], ['#000000', 'Black'], ['#3a3d45', 'Dark gray'], ['#4a6fc7', 'Blue'], ['#d9545b', 'Red']];
const GHOST_STYLES = [
  ['ours', 'Our ghost', 'colorless'],
  ['piece', 'Our ghost', 'in the piece\'s color'],
  ['tp-skin', 'The skin\'s piece', 'transparent, colored'],
  ['frame', 'Frame', 'only the outline'],
  ['skin-frame', 'The skin\'s frame', 'made from the skin\'s border']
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
    } else if (id === 'frame') { // a thin outline, almost empty inside
      ctx.fillStyle = c; ctx.globalAlpha = 0.13; ctx.fillRect(x + 0.5, y + 0.5, s - 1, s - 1);
      ctx.globalAlpha = 0.85; ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(x + 1.25, y + 1.25, s - 2.5, s - 2.5);
    } else if (id === 'skin-frame') { // a block's own border: round corners, light top, dark bottom
      const g = ctx.createLinearGradient(0, y, 0, y + s);
      g.addColorStop(0, SkinLib.shade(c, 1.3)); g.addColorStop(0.45, c); g.addColorStop(1, SkinLib.shade(c, 0.5));
      ctx.beginPath(); ctx.roundRect(x + 1.75, y + 1.75, s - 3.5, s - 3.5, 3.5);
      ctx.globalAlpha = 0.13; ctx.fillStyle = c; ctx.fill();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.stroke();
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
  const own = isGhostStyle(ghostColor) && ghostColor !== 'ours'; // these are drawn with our opacity
  $('ghostAlpha').disabled = !own;
  $('ghostAlphaBox').style.opacity = own ? '' : '.5';
}

// Opacity of the colored ghosts
const renderGhostAlpha = (v) => {
  $('ghostAlpha').value = String(Math.round((typeof v === 'number' ? v : 0.5) * 100));
  $('ghostAlphaOut').textContent = $('ghostAlpha').value + '%';
};
$('ghostAlpha').addEventListener('input', () => { $('ghostAlphaOut').textContent = $('ghostAlpha').value + '%'; });
$('ghostAlpha').addEventListener('change', async () => {
  await chrome.storage.local.set({ ghostAlpha: Number($('ghostAlpha').value) / 100 });
  setMsg(`Ghost opacity set to ${$('ghostAlpha').value}%. Reload the TETR.IO tab.`, 'ok');
});
// The small settings of the Skin tab, read once
const firstRead = chrome.storage.local.get(['ghostAlpha', 'ghostColor', 'ghostOurs', 'monoColor', 'needsReload']);
firstRead.then(({ ghostAlpha }) => renderGhostAlpha(ghostAlpha));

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

// A ghost picked under "Your ghosts" (ghostPick = its id) stays when the skin changes, until another ghost type or
// color is picked. type: the skin's layout; a ghost with another layout wouldn't show, so the skin's own is used then.
async function pickedGhost(type) {
  const { ghostPick, myGhosts = [] } = await chrome.storage.local.get(['ghostPick', 'myGhosts']);
  const g = ghostPick && !isGhostStyle(ghostColor) ? myGhosts.find((x) => x.id === ghostPick) : null;
  return g && (!type || g.ghost.type === type) ? g : null;
}
// "skin" value with only a ghost: the game's own blocks
const ghostOnlySkin = (g) => ({ name: g.name, format: '', minos: null, ghost: g.ghost, ghostLib: g.id, preset: null, enabled: true, savedAt: Date.now() });
// Back to the game's blocks; a picked ghost stays
async function useDefaultSkin() {
  const g = await pickedGhost();
  if (g) await chrome.storage.local.set({ skin: ghostOnlySkin(g) });
  else await chrome.storage.local.remove('skin');
}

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
  await chrome.storage.local.remove('ghostPick');
  markGhostSwatch();
  const { skin, mySkins = [] } = await chrome.storage.local.get(['skin', 'mySkins']);
  if (skin && !skin.preset && skin.ghostLib && !isGhostStyle(ghostColor)) { // give up the picked ghost: the skin's own again
    const own = mySkins.find((s) => s.id === skin.libId);
    if (skin.minos) await chrome.storage.local.set({ skin: { ...skin, ghost: (own && own.ghost) || null, ghostLib: null } });
    else await chrome.storage.local.remove('skin');
    renderStatus();
  }
  if (skin && skin.preset && PRESETS[skin.preset]) {
    await applyPreset(skin.preset); // rebuild the selected built-in skin with the new ghost color
  } else if (isGhostStyle(ghostColor)) {
    setMsg(`Ghost: ${ghostStyleLabel(ghostColor)}. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg('Ghost color saved. It applies when you pick a built-in skin.', 'ok');
  }
}

firstRead.then(async ({ ghostColor: saved, ghostOurs }) => {
  if (typeof saved === 'string') ghostColor = normGhost(saved);
  // Move a choice left from an old version to the new layout (tp-tetrio/tp-sade/tp-duz → tp-skin, our ghost image)
  if (saved !== ghostColor || (isGhostStyle(ghostColor) && !ghostOurs)) {
    try { await chrome.storage.local.set({ ghostColor, ghostOurs: await ourGhostSheet() }); } catch (_) { /* ignore */ }
  }
  markGhostSwatch();
});

firstRead.then(({ monoColor: saved }) => {
  if (saved) monoColor = saved;
  markMonoSwatch();
  onTab('skin', refreshThumbs);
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
    await useDefaultSkin();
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
    const picked = await pickedGhost('tetrio');
    const skin = {
      name: id === 'mono' ? `Mono (${colorName(monoColor)})` : p.name,
      preset: id,
      format: 'Built-in skin',
      minos,
      ghost: picked ? picked.ghost : g.ghost,
      ghostLib: picked ? picked.id : null,
      enabled: true,
      savedAt: Date.now()
    };
    await chrome.storage.local.set({ skin });
    clearDraft();
    const gLabel = picked ? picked.name : isGhostStyle(ghostColor)
      ? ghostStyleLabel(ghostColor)
      : (GHOST_COLORS.find(([h]) => h === ghostColor) || [0, ghostColor])[1];
    setMsg(picked || ghostColor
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
// The game page stores a fingerprint of the settings it was loaded with (loadedSig, bridge.js / main.js); if the
// current settings give the same one, nothing is waiting (e.g. a setting was turned on and off again).
const GAME_KEYS = new Set(['master', 'skin', 'bg', 'board', 'sfx', 'game', 'garbage', 'theme', 'music', 'ghostColor', 'ghostOurs', 'ghostAlpha', 'live']);
function setPending(on) {
  const b = $('reload');
  b.classList.toggle('pending', !!on);
  b.title = on
    ? 'Changes are not in the game yet. Click to reload open TETR.IO tabs.'
    : 'Reloads open TETR.IO tabs so your changes show up in the game';
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.skin) { skinRead = null; renderGarbage(); } // "From skin" previews
  if (Object.keys(changes).some((k) => GAME_KEYS.has(k) || k.startsWith('sfxf_') || k.startsWith('musf_'))) {
    checkPendingSoon();
  } else if (changes.loadedSig) {
    checkPendingSoon();
  }
});
const currentSig = async () => (window.tskinDesktop ? window.tskinDesktop.sig() : TSkinPayload.sig(await TSkinPayload.build((keys) => chrome.storage.local.get(keys))));
let pendingTimer = 0;
function checkPendingSoon() {
  clearTimeout(pendingTimer);
  pendingTimer = setTimeout(async () => {
    const { loadedSig, needsReload } = await chrome.storage.local.get(['loadedSig', 'needsReload']);
    const on = loadedSig !== await currentSig();
    setPending(on);
    if (!!needsReload !== on) await chrome.storage.local.set({ needsReload: on });
  }, 150);
}
firstRead.then(({ needsReload }) => setPending(!!needsReload));

// ---- Two panels open at once (popup + large window) ----
// Each tab keeps its settings in memory. When another panel saves, take its version over, otherwise the next save
// here would undo it. follow(key, adopt): adopt(newValue) is called only for changes made elsewhere.
// Key order isn't kept by chrome.storage, so values are compared with sorted keys.
const stable = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const ownWrites = new Map(); // key -> values saved by this panel whose change event hasn't arrived yet
window.PanelSync = {
  // Call right before saving
  mine(key, value) {
    const list = ownWrites.get(key) || [];
    list.push(stable(value));
    ownWrites.set(key, list.slice(-20));
  },
  follow(key, adopt) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes[key]) return;
      const list = ownWrites.get(key) || [];
      const at = list.indexOf(stable(changes[key].newValue));
      if (at >= 0) { list.splice(0, at + 1); return; }
      adopt(changes[key].newValue);
    });
  }
};
PanelSync.follow('ghostColor', (v) => { ghostColor = typeof v === 'string' ? normGhost(v) : ''; markGhostSwatch(); });
PanelSync.follow('ghostAlpha', renderGhostAlpha);
PanelSync.follow('monoColor', (v) => { if (v) { monoColor = v; markMonoSwatch(); refreshThumbs(); } });
PanelSync.follow('favs', takeFavs);
for (const k of ['skin', 'mySkins', 'myGhosts']) PanelSync.follow(k, () => renderStatusSoon());
for (const k of ['bg', 'myBgs']) PanelSync.follow(k, () => renderBgSoon());
PanelSync.follow('garbage', () => renderGarbage());
let statusTimer = 0, bgTimer = 0;
function renderStatusSoon() { clearTimeout(statusTimer); statusTimer = setTimeout(renderStatus, 50); }
function renderBgSoon() { clearTimeout(bgTimer); bgTimer = setTimeout(renderBg, 50); }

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

// got: { skin, mySkins, myGhosts } if they were just read
let statusRun = 0;
async function renderStatus(got) {
  if (!tabOpened.has('skin/skin')) return; // done when it is opened
  const run = ++statusRun;
  const all = got || await chrome.storage.local.get(['skin', 'mySkins', 'myGhosts']);
  if (run !== statusRun) return; // a newer one is under way
  const { skin } = all;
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
    const pic = document.createElement('span');
    copyThumb(skin.preset, pic).then(() => { // may not be there yet
      if (run !== statusRun) return;
      th.style.backgroundImage = pic.style.backgroundImage;
      th.classList.toggle('small', pic.classList.contains('small'));
    });
  } else if (skin.minos) {
    th.style.backgroundImage = `url(${skin.minos.hd})`;
    if (skin.minos.type === 'connected') th.classList.add('conn');
  }
  th.classList.toggle('off', !!skin && !on);
  $('enabled').checked = skin ? skin.enabled !== false : true;
  $('enabled').disabled = !skin;
  const active = !skin || (!skin.minos && !skin.preset) ? 'default' : (skin.preset || ''); // only a ghost: the game's own blocks
  document.querySelectorAll('.preset').forEach((b) => {
    const on = b.dataset.preset === active;
    b.classList.toggle('active', on);
    b.parentElement.classList.toggle('inUse', on); // stays visible in a folded grid
  });
  skinInUse = active || (skin && skin.libId ? 'my-' + skin.libId : '');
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
  renderSkinLib(all);
  renderGhostLib(all);
  renderFavs('skins');
}

const TYPE_SELECT = { minos: 'minoType', ghost: 'ghostType' };
const draftFiles = { minos: null, ghost: null };

// type: 'tetrio' | 'connected' when picked by hand under the preview; otherwise detected
async function handleFile(file, kind, type) {
  if (!file) return;
  setMsg('Processing…');
  try {
    const res = await SkinLib.process(file, kind, type);
    draftFiles[kind] = file;
    const sel = $(TYPE_SELECT[kind]);
    sel.value = res[kind].type;
    sel.parentElement.hidden = !res.square; // the old strip has only one layout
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
    if (res.small) setMsg(`This image is very small (${res.width}×${res.height}); it will look blurry in game. 256 px or more is best.`, 'err');
    else setMsg('Ready. Now press "Save skin".' + warn, 'ok');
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
for (const kind of ['minos', 'ghost']) {
  $(TYPE_SELECT[kind]).addEventListener('change', (e) => handleFile(draftFiles[kind], kind, e.target.value));
}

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
  const hit = myBgs.find((b) => b.url === bg.url && (b.video && b.video.id) === (bg.video && bg.video.id) && stable(b.fx) === stable(bg.fx));
  if (hit) return hit.id;
  const item = { id: newId(), name: bg.name || 'Background', url: bg.url, thumb: await makeThumb(bg.url), width: bg.width, height: bg.height, savedAt: Date.now(), ...(bg.video ? { video: bg.video } : null), ...(bg.fx ? { fx: bg.fx } : null) };
  await chrome.storage.local.set({ myBgs: [item, ...myBgs] });
  return item.id;
}

// Stores the file of a moving wallpaper; returns bg.video. The same one again gets the file that is already here (and puts it
// back if it is gone, e.g. after a backup was loaded: backups don't contain it).
async function storeVideo(bytes, { url, fx, type, name }) {
  const { myBgs = [] } = await chrome.storage.local.get('myBgs');
  const hit = myBgs.find((b) => b.video && b.url === url && b.video.type === type && b.video.size === bytes.size && stable(b.fx) === stable(fx));
  const video = hit ? hit.video : { id: 'video-' + newId(), type, name: name.slice(0, 200), size: bytes.size };
  if (hit) {
    const there = await TSkinFiles.read(video.id).catch(() => null);
    if (there && there.byteLength === bytes.size) return video;
  }
  await TSkinFiles.write(video.id, bytes);
  return video;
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

// Small picture of an uploaded sheet (the block area of a simple sheet, the top of a connected one); null if it can't be read
async function smallSheet(url, type) {
  const img = await loadImg(url);
  if (!img) return null;
  const c = document.createElement('canvas'), w = img.naturalWidth * (type === 'connected' ? 1 : 480 / 512);
  c.width = 320; c.height = 128;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, w * 0.4, 0, 0, 320, 128);
  const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/webp', 0.9));
  return blob && URL.createObjectURL(blob);
}
// Cards of uploaded skins and ghosts: the picture is made when the card comes into view and kept while the panel is open
const smallSheets = new Map(); // library id -> { of: sheet, url: promise }
const libSeen = new IntersectionObserver((list) => {
  for (const e of list) {
    if (!e.isIntersecting) continue;
    libSeen.unobserve(e.target);
    const { id, sheet } = e.target.libPic;
    let s = smallSheets.get(id);
    if (!s || s.of !== sheet.hd) smallSheets.set(id, s = { of: sheet.hd, url: smallSheet(sheet.hd, sheet.type) });
    s.url.then((url) => { if (url) e.target.style.backgroundImage = `url(${url})`; });
  }
}, { rootMargin: '150px' });
function libThumb(id, sheet, cls = '') {
  const th = document.createElement('span');
  th.className = 'thumb small' + cls;
  th.libPic = { id, sheet };
  libSeen.observe(th);
  return th;
}
// The cards are built again only if the list itself changed; otherwise just the mark moves
const libKeys = new Map();
const sameLib = (box, key) => { const same = libKeys.get(box) === key; libKeys.set(box, key); return same; };

async function renderSkinLib(got) {
  const { mySkins = [], skin } = got || await chrome.storage.local.get(['mySkins', 'skin']);
  const box = $('mySkins');
  const isOn = (s) => !!skin && !skin.preset && skin.libId === s.id;
  if (sameLib(box, JSON.stringify(mySkins.map((s) => [s.id, s.name, s.minos.type, s.minos.hd.length, !!s.ghost])))) {
    mySkins.forEach((s, i) => box.children[i].firstChild.classList.toggle('active', isOn(s)));
    return;
  }
  for (const k of favItems.skins.keys()) if (k.startsWith('my-')) favItems.skins.delete(k);
  box.textContent = '';
  $('mySkinsEmpty').style.display = mySkins.length ? 'none' : '';
  for (const s of mySkins) {
    const wrap = document.createElement('div');
    wrap.className = 'libItem';
    const b = document.createElement('button');
    b.className = 'preset';
    b.type = 'button';
    b.classList.toggle('active', isOn(s));
    const th = libThumb(s.id, s.minos);
    const nm = document.createElement('b');
    nm.textContent = s.name;
    nm.title = s.name;
    const sm = document.createElement('small');
    sm.textContent = [s.minos.type === 'connected' ? 'Connected' : '', s.ghost ? 'with ghost' : ''].filter(Boolean).join(' · ') || 'Block skin';
    b.append(th, nm, sm);
    b.addEventListener('click', () => useLibSkin(s.id));
    const key = 'my-' + s.id, text = sm.textContent;
    favItems.skins.set(key, { ver: s.name, on: () => skinInUse === key, make: () => favCard(s.name, text, libThumb(s.id, s.minos), () => useLibSkin(s.id)) });
    wrap.append(b, starButton('skins', key), delButton(() => deleteLibSkin(s.id)));
    box.appendChild(wrap);
  }
}

// ---- Ghost library (myGhosts): ghosts uploaded on their own ----
async function addGhostToLib(name, ghost) {
  const { myGhosts = [] } = await chrome.storage.local.get('myGhosts');
  const hit = myGhosts.find((g) => g.ghost.hd === ghost.hd);
  if (hit) return hit.id;
  const item = { id: newId(), name: name || 'Ghost', ghost, savedAt: Date.now() };
  await chrome.storage.local.set({ myGhosts: [item, ...myGhosts] });
  return item.id;
}

async function renderGhostLib(got) {
  const { myGhosts = [], skin } = got || await chrome.storage.local.get(['myGhosts', 'skin']);
  const box = $('myGhosts');
  const isOn = (g) => !!skin && !!skin.ghost && skin.ghost.hd === g.ghost.hd && !isGhostStyle(ghostColor);
  if (sameLib(box, JSON.stringify(myGhosts.map((g) => [g.id, g.name, g.ghost.type, g.ghost.hd.length])))) {
    myGhosts.forEach((g, i) => box.children[i].firstChild.classList.toggle('active', isOn(g)));
    return;
  }
  box.textContent = '';
  $('myGhostsBox').hidden = !myGhosts.length;
  for (const g of myGhosts) {
    const wrap = document.createElement('div');
    wrap.className = 'libItem';
    const b = document.createElement('button');
    b.className = 'preset';
    b.type = 'button';
    b.classList.toggle('active', isOn(g));
    const th = libThumb(g.id, g.ghost, ' ghostThumb');
    const nm = document.createElement('b');
    nm.textContent = g.name;
    nm.title = g.name;
    b.append(th, nm);
    b.addEventListener('click', () => useLibGhost(g.id));
    wrap.append(b, delButton(async () => {
      const { myGhosts: cur = [] } = await chrome.storage.local.get('myGhosts');
      await chrome.storage.local.set({ myGhosts: cur.filter((x) => x.id !== g.id) });
      const { ghostPick } = await chrome.storage.local.get('ghostPick');
      if (ghostPick === g.id) await chrome.storage.local.remove('ghostPick');
      setMsg(`"${g.name}" deleted.`, 'ok');
      renderGhostLib();
    }));
    box.appendChild(wrap);
  }
}

// Puts a saved ghost on the skin in use (any skin, also a built-in one or none)
async function useLibGhost(id) {
  const { myGhosts = [], skin } = await chrome.storage.local.get(['myGhosts', 'skin']);
  const g = myGhosts.find((x) => x.id === id);
  if (!g) return;
  const next = skin && (skin.minos || skin.preset) ? { ...skin, ghost: g.ghost, ghostLib: g.id } : ghostOnlySkin(g);
  const patch = { skin: next, ghostPick: g.id };
  // "Our ghost" / "the skin's piece" would cover it: back to the normal ghost
  if (isGhostStyle(ghostColor)) { ghostColor = ''; patch.ghostColor = ''; }
  await chrome.storage.local.set(patch);
  markGhostSwatch();
  const warn = next.minos && next.minos.type !== g.ghost.type
    ? ' Note: block and ghost are different types; the ghost may not show in game.' : '';
  setMsg(`Ghost: ${g.name}. Reload the TETR.IO tab.${warn}`, 'ok');
  renderStatus();
}

async function useLibSkin(id) {
  const { mySkins = [] } = await chrome.storage.local.get('mySkins');
  const s = mySkins.find((x) => x.id === id);
  if (!s) return;
  const picked = s.ghost ? null : await pickedGhost(s.minos.type); // a skin saved with its own ghost keeps that one
  const skin = {
    name: s.name, format: s.format, minos: s.minos, ghost: s.ghost || (picked && picked.ghost) || null, ghostLib: picked ? picked.id : null,
    preset: null, libId: s.id, enabled: true, savedAt: Date.now()
  };
  await chrome.storage.local.set({ skin });
  clearDraft();
  setMsg(`"${s.name}" selected. Reload the TETR.IO tab.`, 'ok');
  renderStatus();
}

async function deleteLibSkin(id) {
  const { mySkins = [], skin } = await chrome.storage.local.get(['mySkins', 'skin']);
  const s = mySkins.find((x) => x.id === id);
  await chrome.storage.local.set({ mySkins: mySkins.filter((x) => x.id !== id) });
  await dropFav('skins', 'my-' + id);
  if (skin && !skin.preset && skin.libId === id) {
    await useDefaultSkin(); // the skin in use was deleted: back to default
    setMsg(`"${s ? s.name : 'Skin'}" deleted, switched back to the default skin. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg(`"${s ? s.name : 'Skin'}" deleted.`, 'ok');
  }
  renderStatus();
}

async function renderBgLib(got) {
  const { myBgs = [], bg } = got || await chrome.storage.local.get(['myBgs', 'bg']);
  const box = $('myBgs');
  if (sameLib(box, JSON.stringify(myBgs.map((b) => [b.id, b.name, !!b.thumb])))) {
    myBgs.forEach((b, i) => box.children[i].firstChild.classList.toggle('active', !!bg && bg.libId === b.id));
    return;
  }
  for (const k of favItems.bgs.keys()) if (k.startsWith('my-')) favItems.bgs.delete(k);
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
    const key = 'my-' + it.id, src = it.thumb || it.url;
    favItems.bgs.set(key, { ver: it.name + !!it.thumb, on: () => bgInUse === key && !sceneCovers, make: () => wallCard(it.name, src, () => useLibBg(it.id)) });
    wrap.append(b, starButton('bgs', key), delButton(() => deleteLibBg(it.id)));
    box.appendChild(wrap);
  }
}

// Ready wallpapers: presets/bg/<id>.webp, small picture <id>-s.webp. In "bg" they have libId 'ready-<id>'.
const READY_BGS = [
  ['kedi-pencere', 'Window cats', 'Sweet'],
  ['uzay-kedi', 'Space cat', 'Sweet'],
  ['bulut-koyun', 'Cloud sheep', 'Sweet'],
  ['tavsan-ay', 'Moon bunnies', 'Sweet'],
  ['ayicik', 'Teddy bears', 'Sweet'],
  ['penguen', 'Penguins', 'Sweet'],
  ['mantar-orman', 'Mushroom forest', 'Sweet'],
  ['kurbaga', 'Pond frogs', 'Sweet'],
  ['cicek-tarla', 'Smiling flowers', 'Sweet'],
  ['dondurma', 'Ice cream mountains', 'Sweet'],
  ['ahtapot', 'Baby octopuses', 'Sweet'],
  ['kirpi', 'Autumn hedgehogs', 'Sweet'],
  ['panda', 'Bamboo pandas', 'Sweet'],
  ['tilki-kar', 'Snow foxes', 'Sweet'],
  ['boba-kafe', 'Boba friends', 'Sweet'],
  ['pasta', 'Cake party', 'Sweet'],
  ['ejder-bebek', 'Baby dragons', 'Sweet'],
  ['ari-bal', 'Honey bees', 'Sweet'],
  ['hayalet', 'Tiny ghosts', 'Sweet'],
  ['ordek', 'Duck pond', 'Sweet'],
  ['sis-dag', 'Misty mountains', 'Atmosphere'],
  ['kutup-isik', 'Northern lights', 'Atmosphere'],
  ['yagmur-sokak', 'Rainy street', 'Atmosphere'],
  ['gun-batimi', 'Sunset sea', 'Atmosphere'],
  ['fener-gece', 'Floating lanterns', 'Atmosphere'],
  ['kis-orman', 'Winter forest', 'Atmosphere'],
  ['col-gece', 'Desert night', 'Atmosphere'],
  ['derin-deniz', 'Deep sea', 'Atmosphere'],
  ['sakura-tapinak', 'Blossom temple', 'Atmosphere'],
  ['samanyolu', 'Milky Way lake', 'Atmosphere'],
  ['samuray', 'Samurai duel', 'War'],
  ['kale-kusatma', 'Castle siege', 'War'],
  ['viking-gemi', 'Viking fleet', 'War'],
  ['ejder-savas', 'Dragon fire', 'War'],
  ['tank', 'Tank battle', 'War'],
  ['hava-savas', 'Dogfight', 'War'],
  ['savas-alani', 'Field of swords', 'War'],
  ['mecha', 'War mechs', 'War'],
  ['uzay-savas', 'Space battle', 'War'],
  ['siper', 'Night trenches', 'War']
];
for (const [id, name, group] of READY_BGS) {
  const wrap = document.createElement('div');
  wrap.className = 'libItem';
  const b = document.createElement('button');
  b.className = 'pick';
  b.type = 'button';
  b.title = name;
  b.dataset.ready = id;
  const img = document.createElement('img');
  img.alt = name;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = `presets/bg/${id}-s.webp`;
  b.appendChild(img);
  b.addEventListener('click', () => useReadyBg(id, name));
  const key = 'ready-' + id;
  favItems.bgs.set(key, { on: () => bgInUse === key && !sceneCovers, make: () => wallCard(name, img.getAttribute('src'), () => useReadyBg(id, name)) });
  wrap.append(b, starButton('bgs', key));
  wrap.dataset.group = group;
  $('readyBgs').appendChild(wrap);
}
// One group at a time
function showBgGroup(group) {
  for (const w of $('readyBgs').children) w.hidden = w.dataset.group !== group;
  for (const c of $('readyBgGroups').children) { c.classList.toggle('active', c.dataset.group === group); c.setAttribute('aria-pressed', String(c.dataset.group === group)); }
  try { localStorage.setItem('tskinBgGroup', group); } catch (_) { /* ignore */ }
}
{
  const groups = [...new Set(READY_BGS.map((b) => b[2]))];
  for (const g of groups) {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'chip';
    c.textContent = g;
    c.dataset.group = g;
    c.addEventListener('click', () => showBgGroup(g));
    $('readyBgGroups').appendChild(c);
  }
  let last = null;
  try { last = localStorage.getItem('tskinBgGroup'); } catch (_) { /* ignore */ }
  showBgGroup(groups.includes(last) ? last : groups[0]);
}

// A wallpaper was picked or added: the profile in use keeps it (profiles.js)
const wallPicked = () => document.dispatchEvent(new Event('tskin:wallpaper'));

// A moving scene that is on would stay in front of a picture that is picked: turned off with it
async function sceneOff() {
  const { live } = await chrome.storage.local.get('live');
  return live && live.on && !String(live.id).startsWith('resim-') ? { live: { ...live, on: false } } : null;
}

// The "bg" setting for a ready wallpaper
async function readyBg(id, name) {
  const r = await fetch(chrome.runtime.getURL(`presets/bg/${id}.webp`));
  if (!r.ok) throw new Error(id + ' not found');
  const blob = await r.blob();
  const url = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(new Blob([blob], { type: 'image/webp' })); // the game only takes data:image/...
  });
  return { url, width: 1920, height: 1080, name, libId: 'ready-' + id, enabled: true, savedAt: Date.now() };
}

async function useReadyBg(id, name) {
  try {
    await chrome.storage.local.set({ bg: await readyBg(id, name), ...await sceneOff() });
    wallPicked();
    setMsg(`Background "${name}" selected. Reload the TETR.IO tab.`, 'ok');
  } catch (e) {
    setMsg('Couldn\'t save the background: ' + (e.message || e), 'err');
  }
  renderBg();
}

async function useLibBg(id) {
  const { myBgs = [] } = await chrome.storage.local.get('myBgs');
  const it = myBgs.find((x) => x.id === id);
  if (!it) return;
  await chrome.storage.local.set({ bg: { url: it.url, width: it.width, height: it.height, name: it.name, libId: it.id, enabled: true, savedAt: Date.now(), ...(it.video ? { video: it.video } : null), ...(it.fx ? { fx: it.fx } : null) }, ...(it.video || it.fx ? null : await sceneOff()) });
  wallPicked();
  setMsg(`Background "${it.name}" selected. Reload the TETR.IO tab.`, 'ok');
  await renderBg();
  if (it.video || it.fx) document.dispatchEvent(new CustomEvent('tskin:live-video', { detail: { keep: true, fx: !!it.fx } }));
}

async function deleteLibBg(id) {
  const { myBgs = [], bg } = await chrome.storage.local.get(['myBgs', 'bg']);
  const it = myBgs.find((x) => x.id === id);
  await chrome.storage.local.set({ myBgs: myBgs.filter((x) => x.id !== id) });
  await dropFav('bgs', 'my-' + id);
  if (bg && bg.libId === id) {
    await chrome.storage.local.remove('bg'); // the background in use was deleted: the game's own backgrounds
    setMsg(`"${it ? it.name : 'Background'}" deleted; the game's own backgrounds will return. Reload the TETR.IO tab.`, 'ok');
  } else {
    setMsg(`"${it ? it.name : 'Background'}" deleted.`, 'ok');
  }
  if (it) dropVideo(it.video);
  renderBg();
}

// Move a skin / background uploaded before this feature into the library
// got: what was read at the start; true if something was changed
async function migrateLib(got) {
  const { skin, bg } = got;
  const old = (s) => s && !s.preset && s.minos && !s.libId;
  if (!old(skin) && !(bg && bg.url && !bg.libId) && !(got.myBgs || []).some((b) => !b.thumb)) return false;
  if (old(skin)) {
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
  return true;
}

$('save').addEventListener('click', async () => {
  if (!draft.minos && draft.ghost) { // only a ghost: goes to its own list and onto the skin in use
    try {
      const file = draftFiles.ghost;
      const id = await addGhostToLib(file ? file.name.replace(/\.[^.]+$/, '') : '', draft.ghost);
      const ghost = draft.ghost;
      clearDraft();
      await useLibGhost(id);
      // On one of your saved skins: keep it with that skin too
      const { skin, mySkins = [] } = await chrome.storage.local.get(['skin', 'mySkins']);
      if (skin && !skin.preset && skin.libId) {
        await chrome.storage.local.set({ mySkins: mySkins.map((s) => (s.id === skin.libId ? { ...s, ghost } : s)) });
        renderSkinLib();
      }
    } catch (e) {
      setMsg('Couldn\'t save: ' + (e.message || e), 'err');
    }
    return;
  }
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
    if (draft.minos) skin.libId = await addSkinToLib(skin);
    if (draft.ghostFromUser && draft.ghost) await addGhostToLib(draft.name, draft.ghost);
    await chrome.storage.local.set({ skin });
    clearDraft();
    setMsg(skin.libId ? 'Saved and added to "Your skins". Reload the TETR.IO tab.' : 'Saved! Reload the TETR.IO tab to see it.', 'ok');
  } catch (e) {
    setMsg('Couldn\'t save: ' + (e.message || e), 'err');
  }
  renderStatus();
});

$('reset').addEventListener('click', async () => {
  await chrome.storage.local.remove(['skin', 'ghostPick']);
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

// Asks a TETR.IO tab something (bridge.js); null if it can't answer (e.g. opened before the add-on was installed)
const askTab = (id, msg) => new Promise((resolve) => {
  chrome.tabs.sendMessage(id, msg).then((r) => resolve(r || null), () => resolve(null));
});

// Open tabs with the game itself; tetr.io's ordinary pages (patch notes, about…) don't count
async function gameTabs() {
  const tabs = await chrome.tabs.query({ url: 'https://tetr.io/*' });
  return window.tskinDesktop ? tabs : tabs.filter((t) => /^https:\/\/tetr\.io\/(?:index\.html)?(?:[?#]|$)/.test(t.url || ''));
}

// The "reload needed" light isn't turned off here: the game page does that when it has really loaded again.
async function reloadTetrio() {
  const tabs = await gameTabs();
  if (!tabs.length) {
    // No open tab means nothing to reload: tetr.io comes up with the new settings next time
    await chrome.storage.local.set({ loadedSig: await currentSig(), needsReload: false });
    setPending(false);
    setMsg('No TETR.IO tab is open. Settings load automatically when you open the game.', '');
    return;
  }
  if (!window.tskinDesktop) { // on desktop main.js asks
    const states = await Promise.all(tabs.map((t) => askTab(t.id, { type: 'tskin:ingame' })));
    if (states.some((s) => s && s.ingame) &&
        !confirm(window.tskinT('You\'re in a match right now. Reloading drops you from it (you may get a penalty in Tetra League). Reload anyway?'))) return;
  }
  setMsg('Reloading TETR.IO…');
  for (const t of tabs) chrome.tabs.reload(t.id);
}
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'tskin:loaded') setMsg('TETR.IO reloaded.', 'ok');
});
$('reload').addEventListener('click', reloadTetrio);

// ---- Tabs ----
function showTab(id) {
  document.querySelectorAll('nav.tabs button').forEach((b) => {
    b.classList.toggle('on', b.dataset.tab === id);
    b.setAttribute('aria-selected', b.dataset.tab === id ? 'true' : 'false');
    b.tabIndex = b.dataset.tab === id ? 0 : -1;
  });
  document.querySelectorAll('section[data-tab]').forEach((s) => s.classList.toggle('on', s.dataset.tab === id));
  try { localStorage.setItem('tskinTab', id); } catch (_) { /* ignore */ }
  $('skinSubs').hidden = id !== 'skin';
  openTab(id);
  if (id === 'skin') openTab('skin/' + sub);
}
function openTab(id) {
  tabOpened.add(id);
  const wait = tabWait.get(id) || [];
  tabWait.delete(id);
  for (const fn of wait) fn();
}
// The parts of the Skin tab
function showSub(id) {
  const moved = sub !== id;
  sub = id;
  for (const b of $('skinSubs').children) {
    b.classList.toggle('on', b.dataset.subtab === id);
    b.setAttribute('aria-selected', String(b.dataset.subtab === id));
    b.tabIndex = b.dataset.subtab === id ? 0 : -1;
  }
  for (const d of document.querySelectorAll('[data-sub]')) d.hidden = d.dataset.sub !== id;
  try { localStorage.setItem('tskinSub', id); } catch (_) { /* ignore */ }
  if (tabOpened.has('skin')) openTab('skin/' + id);
  if (moved) scrollTo(0, 0);
}
document.querySelectorAll('nav.tabs button').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
for (const b of $('skinSubs').children) b.addEventListener('click', () => showSub(b.dataset.subtab));
// Left / right arrows, Home and End move between tabs
for (const [bar, show] of [[document.querySelector('nav.tabs'), (b) => showTab(b.dataset.tab)], [$('skinSubs'), (b) => showSub(b.dataset.subtab)]]) {
  bar.addEventListener('keydown', (e) => {
    const all = [...bar.querySelectorAll('button')];
    const i = all.indexOf(document.activeElement);
    const to = { ArrowRight: (i + 1) % all.length, ArrowLeft: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    show(all[to]);
    all[to].focus();
  });
}
showSub(sub);
try {
  const last = localStorage.getItem('tskinTab');
  if (last && document.querySelector(`section[data-tab="${last}"]`)) showTab(last);
} catch (_) { /* ignore */ }

$('openTab').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') });
  window.close();
});

// ---- Background ----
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

async function renderBg(got) {
  if (!tabOpened.has('skin/wallpaper')) return; // done when it is opened
  const all = got || await chrome.storage.local.get(['bg', 'myBgs']);
  const { bg } = all;
  // live.js shows the picture in the "Your picture" scenes
  const mine = bg && (all.myBgs || []).find((b) => b.id === bg.libId);
  window.TSkinPicture = bg && bg.url ? { url: bg.url, thumb: (mine && mine.thumb) || bg.url, video: bg.video || null, fx: bg.fx || null, name: bg.name } : null;
  document.dispatchEvent(new Event('tskin:picture'));
  $('bgPreview').classList.toggle('show', !!bg);
  $('bgEnabled').checked = bg ? bg.enabled !== false : true;
  $('bgEnabled').disabled = !bg;
  $('bgRemove').disabled = !bg;
  $('bgPreview').classList.toggle('inLib', !!(bg && bg.libId));
  if (bg) {
    // If it's in the list, the large preview is hidden (no need to decode the full image for nothing)
    if (bg.libId) $('bgImg').removeAttribute('src'); else $('bgImg').src = bg.url;
    const kb = Math.round(((bg.video ? bg.video.size : bg.url.length * 0.75) + (bg.fx ? bg.fx.layers.join('').length * 0.75 : 0)) / 1024);
    $('bgMeta').textContent = `${bg.name || 'Background'} · ${bg.width}×${bg.height} · ~${kb} KB` +
      (bg.enabled === false ? ' · OFF' : '');
  }
  for (const b of $('readyBgs').querySelectorAll('.pick')) b.classList.toggle('active', !!bg && bg.libId === 'ready-' + b.dataset.ready);
  bgInUse = bg && bg.libId ? (String(bg.libId).startsWith('ready-') ? bg.libId : 'my-' + bg.libId) : null;
  await renderBgLib(all);
  renderFavs('bgs');
}

// ---- Moving wallpaper: MP4, WebM or GIF ----
// The file is stored like a song (music.js: TSkinFiles, id video-*). Its first frame is an ordinary background, so
// everything that can't play it shows that; bg.video = { id, type, name, size }. The "Your picture" scenes play it.
const MOVING = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', gif: 'image/gif' };
const movingType = (f) => (Object.values(MOVING).includes(f.type) ? f.type : MOVING[(/\.(\w+)$/.exec(f.name) || [])[1]?.toLowerCase()] || null);

function videoStill(file, type) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([file], { type })), el = document.createElement('video');
    const end = (f, v) => { clearTimeout(timer); el.onerror = el.onloadeddata = el.onseeked = null; el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); f(v); };
    const bad = () => end(reject, new Error('unreadable'));
    const timer = setTimeout(bad, 20000);
    el.muted = true;
    el.preload = 'auto';
    el.onerror = bad;
    el.onloadeddata = () => {
      if (!el.videoWidth) { bad(); return; } // only sound, or a codec that isn't there
      el.onseeked = () => {
        try {
          const k = Math.min(1, 1920 / el.videoWidth), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(el.videoWidth * k));
          c.height = Math.max(1, Math.round(el.videoHeight * k));
          c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
          end(resolve, { url: c.toDataURL('image/jpeg', 0.88), width: c.width, height: c.height });
        } catch (_) { bad(); }
      };
      el.currentTime = 0.05; // the very first frame is often black
    };
    el.src = url;
  });
}

async function handleMovingFile(file) {
  if (!file) return;
  $('bgVideoFile').value = '';
  const type = movingType(file);
  if (!type) { setMsg('Only MP4, WebM and GIF files can be used as a moving wallpaper.', 'err'); return; }
  if (file.size > 60 * 1024 * 1024) { setMsg('This file is too large. A moving wallpaper can be up to 60 MB.', 'err'); return; }
  setMsg('Processing moving wallpaper…');
  let still = null;
  try { still = type === 'image/gif' ? await bgFromFile(file) : await videoStill(file, type); } catch (_) { /* below */ }
  if (!still) { setMsg('This file can\'t be played. Try an MP4 (H.264) or WebM video.', 'err'); return; }
  let video = null;
  try {
    video = await storeVideo(file, { url: still.url, type, name: file.name });
    const bg = { ...still, name: file.name.replace(/\.[^.]+$/, ''), enabled: true, savedAt: Date.now(), video };
    bg.libId = await addBgToLib(bg);
    await chrome.storage.local.set({ bg });
    wallPicked();
  } catch (_) {
    await dropVideo(video);
    setMsg('Couldn\'t save the moving wallpaper. Is the disk full?', 'err');
    return;
  }
  await renderBg();
  document.dispatchEvent(new CustomEvent('tskin:live-video', { detail: { msg: 'Moving wallpaper saved and turned on.' } })); // live.js turns it on
  setMsg('Moving wallpaper saved and turned on. Reload the TETR.IO tab.', 'ok');
}

// ---- Special wallpaper: a .rakbg file, a picture or video together with its own effects (clean.js "wallpaper") ----
// Becomes an ordinary background of the library with bg.fx = { glsl, color, warp, layers, by, desc }; the live background
// "Special wallpaper" (resim-ozel) draws it. It stays on this computer; only a backup the player makes contains it.
const isSpecial = (f) => /\.rakbg$/i.test(f.name);
const imageSize = (url) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => (img.naturalWidth ? resolve({ width: img.naturalWidth, height: img.naturalHeight }) : reject(new Error('empty')));
  img.onerror = () => reject(new Error('unreadable'));
  img.src = url;
});
// Draws it once, small: effects this graphics card can't run are refused here and not in the game
const fxWorks = (bg) => new Promise((resolve) => {
  const el = document.createElement('script');
  const test = () => {
    el.remove();
    let ok = false;
    try {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      const scene = TSkinLive.create(c, 'resim-ozel', { image: bg.url, fx: bg.fx });
      ok = !!scene && scene.frame(1) && scene.state() === 'ready';
      if (scene) scene.destroy();
    } catch (_) { /* not usable */ }
    resolve(ok);
  };
  if (TSkinLive.has('resim-ozel')) { test(); return; }
  el.onload = el.onerror = test;
  el.src = 'scenes/resim-ozel.js';
  document.head.appendChild(el);
});

async function handleSpecialFile(file) {
  if (!file) return;
  $('bgSpecialFile').value = '';
  if (!isSpecial(file)) { setMsg('Only special wallpaper files (.rakbg) can be loaded here.', 'err'); return; }
  if (file.size > 100 * 1024 * 1024) { setMsg('This file is too large. A special wallpaper can be up to 100 MB.', 'err'); return; }
  setMsg('Loading special wallpaper…');
  let w = null, size = null;
  try {
    w = TSkinClean.wallpaper(JSON.parse(await file.text()));
    size = w && await imageSize(w.url);
    if (w) for (const l of w.fx.layers) await imageSize(l);
  } catch (_) { w = null; }
  if (!w) { setMsg('This special wallpaper file is damaged or was made for a newer version.', 'err'); return; }
  if (!await fxWorks(w)) { setMsg('This wallpaper\'s effects don\'t work on this graphics card.', 'err'); return; }
  let video = null;
  try {
    if (w.video) {
      const bytes = new Blob([Uint8Array.from(atob(w.video.data), (c) => c.charCodeAt(0))], { type: w.video.type });
      video = await storeVideo(bytes, { url: w.url, fx: w.fx, type: w.video.type, name: w.name });
    }
    const bg = { url: w.url, ...size, name: w.name, enabled: true, savedAt: Date.now(), fx: w.fx, ...(video ? { video } : null) };
    bg.libId = await addBgToLib(bg);
    await chrome.storage.local.set({ bg });
    wallPicked();
  } catch (_) {
    if (video) await dropVideo(video);
    setMsg('Couldn\'t save the special wallpaper. Is the disk full?', 'err');
    return;
  }
  await renderBg();
  document.dispatchEvent(new CustomEvent('tskin:live-video', { detail: { fx: true, msg: 'Special wallpaper saved and turned on.' } }));
  setMsg('Special wallpaper saved and turned on. Reload the TETR.IO tab.', 'ok');
}

// Deletes the file unless a background or a profile still uses it
async function dropVideo(video) {
  if (!video || !video.id) return;
  const { bg, myBgs = [], profiles } = await chrome.storage.local.get(['bg', 'myBgs', 'profiles']);
  if ([bg, ...myBgs].some((b) => b && b.video && b.video.id === video.id)) return;
  if (profiles && [...(profiles.list || []).map((p) => p.info), ...Object.values(profiles.undo || {})].some((p) => p && p.video === video.id)) return;
  await TSkinFiles.remove(video.id).catch(() => {});
}

async function handleBgFile(file) {
  if (!file) return;
  if (isSpecial(file)) { $('bgFile').value = ''; handleSpecialFile(file); return; }
  if (movingType(file)) { $('bgFile').value = ''; handleMovingFile(file); return; }
  setMsg('Processing background…');
  try {
    const res = await bgFromFile(file);
    const bg = { ...res, name: file.name.replace(/\.[^.]+$/, ''), enabled: true, savedAt: Date.now() };
    bg.libId = await addBgToLib(bg);
    await chrome.storage.local.set({ bg, ...await sceneOff() });
    wallPicked();
    setMsg('Background saved and added to the list. Reload the TETR.IO tab.', 'ok');
  } catch (e) {
    setMsg('Couldn\'t save the background: ' + (e.message || e), 'err');
  }
  $('bgFile').value = '';
  renderBg();
}

for (const [box, input, take] of [['bgDrop', 'bgFile', handleBgFile], ['bgVideoDrop', 'bgVideoFile', handleMovingFile], ['bgSpecialDrop', 'bgSpecialFile', handleSpecialFile]]) {
  const label = $(box);
  $(input).addEventListener('change', () => take($(input).files[0]));
  ['dragenter', 'dragover'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.add('drag');
  }));
  ['dragleave', 'drop'].forEach((ev) => label.addEventListener(ev, (e) => {
    e.preventDefault();
    label.classList.remove('drag');
  }));
  label.addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
}

$('bgEnabled').addEventListener('change', async () => {
  const { bg } = await chrome.storage.local.get('bg');
  if (!bg) return;
  bg.enabled = $('bgEnabled').checked;
  await chrome.storage.local.set({ bg });
  setMsg(bg.enabled ? 'Background turned on. Reload the TETR.IO tab.' : 'Background turned off. Reload the TETR.IO tab.', 'ok');
  renderBg();
});

$('bgRemove').addEventListener('click', async () => {
  const { bg } = await chrome.storage.local.get('bg');
  await chrome.storage.local.remove('bg');
  if (bg) dropVideo(bg.video);
  setMsg('Background removed (still in the list); the game\'s own backgrounds will return. Reload the TETR.IO tab.', 'ok');
  renderBg();
});

// ---- Garbage blocks ----
// chrome.storage.local.garbage = { preset, tone, enabled, tile, tileDark, custom: { tile, tileDark, name }, fade }
// fade: color by height, { on, style: 'two' | 'rainbow', from, to, flip, rows } (colors: payload.js fadeColors)
// tone (only for "From skin"): 'black' | 'gray' | 'red' | '#rrggbb'
// In game, the two garbage cells on the block sheet of the skin in use (or the game's own) are replaced with these.
const GB_PRESETS = [
  ['default', 'Default', 'the skin\'s own garbage'],
  ['skin', 'From skin', 'selected skin\'s piece, in your color'],
  ['tetrio-black', 'TETR.IO black', 'the game\'s piece, black'],
  ['tetrio-gray', 'TETR.IO gray', 'the game\'s piece, garbage gray'],
  ['tetrio-red', 'TETR.IO red', 'the game\'s piece, red'],
  ['siyah', 'Flat black', 'thin edge'],
  ['tarama', 'Hatched', 'gray, striped'],
  ['acik', 'Light gray', 'for light backgrounds'],
  ['kirmizi', 'Dark red', 'stands out'],
  ['custom', 'Your image', 'the block you uploaded']
];
// Made in game from the piece texture (no image stored)
const GB_DERIVED = new Set(['skin', 'tetrio-black', 'tetrio-gray', 'tetrio-red']);
// Colors for "From skin": [tone, name, color of the button]
const GB_TONES = [
  ['black', 'Black', '#26272b'], ['gray', 'Gray', '#75777d'], ['red', 'Red', '#b3282c'], ['#3a56b8', 'Blue', '#3a56b8'],
  ['#2f8f4a', 'Green', '#2f8f4a'], ['#7a45b5', 'Purple', '#7a45b5'], ['#b8722a', 'Orange', '#b8722a']
];
const isTone = (v) => typeof v === 'string' && (/^(black|gray|red)$/.test(v) || /^#[0-9a-f]{6}$/i.test(v));
// Before 1.14 "from skin" was three options (skin-black, skin-gray, skin-red)
const normGarbage = (g) => {
  const old = g && /^skin-(black|gray|red)$/.exec(g.preset || '');
  return old ? { ...g, preset: 'skin', tone: old[1] } : g;
};
const loadImg = (url) => new Promise((resolve) => {
  const i = new Image();
  i.onload = () => resolve(i);
  i.onerror = () => resolve(null);
  i.src = url;
});
// Block sheet of the selected skin for previews (simple/tetrio type only; otherwise the game's own skin is used)
let gbSkinSheet = { key: null, img: null };
let skinRead = null; // the selected skin, read once until it changes
async function currentSkinSheet() {
  if (!skinRead) skinRead = chrome.storage.local.get('skin');
  const { skin } = await skinRead;
  const m = skin && skin.enabled !== false && skin.minos && skin.minos.type === 'tetrio' ? skin.minos : null;
  const url = m ? (m.hd || m.uhd) : null;
  if (gbSkinSheet.key !== url) gbSkinSheet = { key: url, img: url ? loadImg(url) : null };
  return gbSkinSheet.img;
}
// The selected skin's own garbage block (4th column, 2nd row)
async function skinGarbage() {
  const img = await currentSkinSheet();
  if (!img) return null;
  const c = document.createElement('canvas'), s = img.naturalWidth / 256 * 48;
  c.width = c.height = 48;
  c.getContext('2d').drawImage(img, 3 * s, s, s, s, 0, 0, 48, 48);
  return { tile: c.toDataURL() };
}
async function gbTilesFor(id, garbage) {
  if (id === 'custom') return garbage && garbage.custom;
  if (id === 'default') return null;
  if (id === 'skin') {
    const img = await currentSkinSheet();
    const tone = garbage && isTone(garbage.tone) ? garbage.tone : 'black';
    if (img) return { tile: SkinLib.toneCell(img, tone, false).toDataURL(), tileDark: SkinLib.toneCell(img, tone, true).toDataURL() };
    return SkinLib.garbageTiles(tone[0] === '#' ? tone : 'tetrio-' + tone, 48); // no skin: the game's own piece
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
async function renderGarbage(got) {
  if (!tabOpened.has('skin/garbage')) return; // done when it is opened
  const garbage = normGarbage((got || await chrome.storage.local.get('garbage')).garbage);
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
    for (const [tone, label, color] of GB_TONES) {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.type = 'button';
      b.title = label;
      b.dataset.tone = tone;
      b.style.background = color;
      if (tone === 'black') b.style.boxShadow = 'inset 0 0 0 1px #555';
      b.addEventListener('click', () => setGarbage('skin', null, tone));
      $('gbColors').insertBefore(b, $('gbColors').querySelector('.customColor'));
    }
  }
  const fade = fadeOf(garbage);
  $('gbColors').hidden = active !== 'skin' || fade.on;
  if (active === 'skin') {
    const tone = isTone(garbage.tone) ? garbage.tone : 'black';
    const own = !GB_TONES.some(([t]) => t === tone);
    $('gbColors').querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b.dataset.tone === tone));
    $('gbColors').querySelector('.customColor').classList.toggle('active', own);
    if (own) $('gbCustom').value = tone;
  }
  for (const b of box.querySelectorAll('button')) {
    const id = b.dataset.gb;
    b.classList.toggle('active', id === active);
    if (id === 'custom') b.style.display = garbage && garbage.custom ? '' : 'none';
    // only these two can change; the others are drawn once
    if (id === 'skin' || id === 'custom' ? b.style.display !== 'none' : !b.dataset.drawn) drawGbThumb(b.querySelector('canvas'), id, garbage);
    b.dataset.drawn = '1';
  }
  const used = active !== 'default' || fade.on;
  $('gbEnabled').checked = used && garbage.enabled !== false;
  $('gbEnabled').disabled = !used;
  renderFade(fade, active, garbage);
}

// ---- Color by height ----
const { fadeColors, FADE_DEFAULT } = globalThis.TSkinPayload;
const fadeOf = (g) => ({ ...FADE_DEFAULT, ...(g && g.fade) });
const FADE_PRESETS = [
  // [name, settings]
  ['Rainbow', { style: 'rainbow' }],
  ['Lava', { style: 'two', from: '#000000', to: '#e03131' }],
  ['Danger', { style: 'two', from: '#2fa84f', to: '#e03131' }],
  ['Ocean', { style: 'two', from: '#123a8c', to: '#35d0e0' }],
  ['Sunset', { style: 'two', from: '#6a2fc0', to: '#ff8a3c' }],
  ['Candy', { style: 'two', from: '#6b7cff', to: '#ff5fa8' }]
];
const sameFade = (f, p) => f.style === p.style && (p.style === 'rainbow' || (f.from === p.from && f.to === p.to));

function renderFade(fade, active, garbage) {
  $('fadeOn').checked = fade.on;
  $('fadeBox').hidden = !fade.on;
  if (!fade.on) return;
  const box = $('fadePresets');
  if (!box.children.length) {
    for (const [name, p] of FADE_PRESETS) {
      const b = document.createElement('button');
      b.className = 'gstyle';
      b.type = 'button';
      const cv = document.createElement('canvas');
      cv.width = 16;
      cv.height = 1;
      fadeColors({ ...FADE_DEFAULT, ...p }).forEach((c, i) => { const x = cv.getContext('2d'); x.fillStyle = c; x.fillRect(i, 0, 1, 1); });
      const nb = document.createElement('b');
      nb.textContent = name;
      b.append(cv, nb);
      b.addEventListener('click', () => setFade({ ...p, flip: false }));
      box.appendChild(b);
    }
  }
  FADE_PRESETS.forEach(([, p], i) => box.children[i].classList.toggle('active', sameFade(fade, p)));
  const colors = fadeColors(fade);
  $('fadeFrom').value = colors[0];
  $('fadeTo').value = colors[colors.length - 1];
  $('fadeRows').value = $('fadeRowsOut').textContent = fade.rows;
  drawFade(colors, active, garbage);
}

// A full board of garbage in these colors, made from the garbage block in use
let fadeDraw = 0;
async function drawFade(colors, active, garbage) {
  const run = ++fadeDraw;
  const t = (await gbTilesFor(active, garbage)) || (await skinGarbage()) || SkinLib.garbageTiles('tetrio-gray', 48);
  const img = await loadImg(t.tile);
  if (run !== fadeDraw || !img) return; // a newer one is being drawn
  const tiles = SkinLib.fadeTiles(img, colors, 32), ctx = $('fadePreview').getContext('2d');
  ctx.clearRect(0, 0, 160, 320);
  const holes = [3, 3, 3, 7, 7, 1, 1, 1, 1, 5, 5, 8, 8, 8, 2, 6, 6, 4, 4, 4]; // the open column of each row, from the bottom
  holes.forEach((hole, row) => {
    for (let x = 0; x < 10; x++) if (x !== hole) ctx.drawImage(tiles[Math.min(row, tiles.length - 1)], x * 16, 304 - row * 16, 16, 16);
  });
}

async function setFade(change) {
  const g = normGarbage((await chrome.storage.local.get('garbage')).garbage) || { preset: 'default', tone: 'black', custom: null };
  const fade = { ...fadeOf(g), ...change };
  await chrome.storage.local.set({ garbage: { ...g, enabled: fade.on || g.enabled !== false, fade } });
  setMsg(fade.on ? 'Garbage color by height is on. Reload the TETR.IO tab.' : 'Garbage color by height is off. Reload the TETR.IO tab.', 'ok');
  renderGarbage();
}
$('fadeOn').addEventListener('change', (e) => setFade({ on: e.target.checked }));
for (const [id, key] of [['fadeFrom', 'from'], ['fadeTo', 'to']]) {
  // Changing one color of the rainbow gives a two-color fade with the other end as it was
  $(id).addEventListener('change', () => setFade({ style: 'two', flip: false, from: $('fadeFrom').value, to: $('fadeTo').value, [key]: $(id).value }));
}
$('fadeFlip').addEventListener('click', async () => {
  const f = fadeOf((await chrome.storage.local.get('garbage')).garbage);
  setFade(f.style === 'rainbow' ? { flip: !f.flip } : { from: f.to, to: f.from });
});
$('fadeRows').addEventListener('input', () => { $('fadeRowsOut').textContent = $('fadeRows').value; });
$('fadeRows').addEventListener('change', () => setFade({ rows: Number($('fadeRows').value) }));

// tone: the color for "From skin"; without it the last one stays
async function setGarbage(id, custom, tone) {
  const old = normGarbage((await chrome.storage.local.get('garbage')).garbage);
  const keep = custom || (old && old.custom) || null;
  const color = isTone(tone) ? tone.toLowerCase() : old && isTone(old.tone) ? old.tone : 'black';
  const fade = (old && old.fade) || null;
  if (id === 'default') {
    if (keep || fade) await chrome.storage.local.set({ garbage: { preset: 'default', tone: color, enabled: true, custom: keep, fade } });
    else await chrome.storage.local.remove('garbage');
    setMsg('Garbage blocks are back to default. Reload the TETR.IO tab.', 'ok');
  } else {
    const t = id === 'custom' ? keep : GB_DERIVED.has(id) ? { tile: null, tileDark: null } : SkinLib.garbageTiles(id);
    if (!t) return;
    await chrome.storage.local.set({ garbage: { preset: id, tone: color, enabled: true, tile: t.tile, tileDark: t.tileDark, custom: keep, fade } });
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
$('gbCustom').addEventListener('change', (e) => setGarbage('skin', null, e.target.value));
$('gbEnabled').addEventListener('change', async () => {
  const { garbage } = await chrome.storage.local.get('garbage');
  if (!garbage) return;
  garbage.enabled = $('gbEnabled').checked;
  await chrome.storage.local.set({ garbage });
  setMsg(garbage.enabled ? 'Garbage skin turned on. Reload the TETR.IO tab.' : 'Garbage skin turned off. Reload the TETR.IO tab.', 'ok');
});

// Each part reads only what it shows: the pictures of the backgrounds can be many megabytes
const fillPart = async (keys, show) => {
  let all = await chrome.storage.local.get(keys);
  if (await migrateLib(all).catch(() => true)) all = await chrome.storage.local.get(keys);
  show(all);
};
onTab('skin/skin', () => fillPart(['skin', 'mySkins', 'myGhosts'], (all) => {
  if (!skinRead) skinRead = Promise.resolve(all);
  renderStatus(all);
}));
onTab('skin/garbage', () => renderGarbage());
onTab('skin/wallpaper', () => fillPart(['bg', 'myBgs'], renderBg));
