// Packs a special wallpaper: one .rakbg file with a picture (or video) and the effects made for it. The player loads it in the
// panel (Skin > Background > "+ Load special wallpaper"); nothing of it is part of the add-on.
//   node tools/wallpaper.js <folder> [out.rakbg]
// The folder:
//   wallpaper.json   { "name": "...", "by": "...", "desc": "...", "color": "#rrggbb", "warp": [warmth, attack, damage] }
//   scene.glsl       vec3 scene(vec2 p, vec2 q, float C), as in extension/scenes/ (helpers and values: extension/livebg.js);
//                    use uS to show the B2B chain
//   image.webp|png|jpg            the picture, pic(p); 1600 pixels wide is all the scene uses. With a video: its still picture
//   layer1..3.webp|png|jpg        optional, the same shape as the picture: lay1(p) .. lay3(p), color already multiplied by alpha
//   video.mp4|webm|gif            optional: pic(p) then shows the video
// Keep pictures you may not share, and the finished file, outside the repository (*.rakbg is in .gitignore).
'use strict';
const fs = require('fs'), path = require('path');
const { wallpaper } = require('../extension/clean.js');

const TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm', gif: 'image/gif' };
const PICTURES = ['webp', 'png', 'jpg', 'jpeg'], VIDEOS = ['mp4', 'webm', 'gif'];

function pack(dir) {
  const find = (name, types) => types.map((t) => path.join(dir, name + '.' + t)).find((f) => fs.existsSync(f));
  const url = (f) => `data:${TYPES[path.extname(f).slice(1)]};base64,${fs.readFileSync(f).toString('base64')}`;
  const info = JSON.parse(fs.readFileSync(path.join(dir, 'wallpaper.json'), 'utf8'));
  const image = find('image', PICTURES), video = find('video', VIDEOS), layers = [1, 2, 3].map((n) => find('layer' + n, PICTURES));
  if (!image) throw new Error('image.webp, .png or .jpg is missing');
  if (layers.some((f, i) => f && i && !layers[i - 1])) throw new Error('layers have to be numbered without a gap');
  // comments go: the graphics card doesn't need them, and WebGL only takes plain ASCII
  const glsl = fs.readFileSync(path.join(dir, 'scene.glsl'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').trim();
  if (/[^\x09\x0a\x0d\x20-\x7e]/.test(glsl)) throw new Error('scene.glsl has characters that are not ASCII');
  const out = {
    rakit: 'wallpaper', v: 1, name: info.name, by: info.by || '', desc: info.desc || '', color: info.color || null, warp: info.warp || [0, 0, 0],
    glsl, image: url(image), layers: layers.filter(Boolean).map(url), ...(video ? { video: url(video) } : null)
  };
  if (!wallpaper(out)) throw new Error('the panel would refuse this file: is there a scene() in scene.glsl, and is it under 64 KB?');
  return out;
}

if (require.main === module) {
  const dir = process.argv[2];
  if (!dir) { console.error('node tools/wallpaper.js <folder> [out.rakbg]'); process.exit(1); }
  try {
    const out = pack(dir), file = process.argv[3] || path.join(dir, path.basename(path.resolve(dir)) + '.rakbg');
    fs.writeFileSync(file, JSON.stringify(out));
    console.log(`${file}: "${out.name}", ${out.layers.length} layers${out.video ? ', video' : ''}, ${Math.round(fs.statSync(file).size / 1024)} KB`);
  } catch (e) { console.error('FAILED ' + e.message); process.exit(1); }
}
module.exports = { pack };
