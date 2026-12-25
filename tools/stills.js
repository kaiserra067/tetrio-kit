// Makes the small pictures the settings panel shows: extension/presets/live/<scene>.webp (live backgrounds) and
// extension/presets/thumbs/<file>.webp, drawn-<id>.webp (skin cards). Run it after changing a scene or a skin:
//   node tools/stills.js
// It opens stills.html in a hidden Edge or Chrome with an empty temporary profile. Exit code 1 if anything failed.
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'extension', 'presets');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png' };
const LIMIT = 55000; // ms

const base = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
const browser = [
  ...base.map((d) => path.join(d, 'Microsoft/Edge/Application/msedge.exe')), ...base.map((d) => path.join(d, 'Google/Chrome/Application/chrome.exe')),
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find((f) => fs.existsSync(f));
if (!browser) { console.error('Edge or Chrome not found'); process.exit(1); }

const made = new Map(); // path -> bytes
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-'));
let child = null, timer = 0;
function end(errors) {
  clearTimeout(timer);
  server.close();
  server.closeAllConnections();
  const finish = () => {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch (_) { /* a temporary folder */ }
    if (!errors.length) { // files of scenes and skins that are gone
      for (const dir of ['live', 'thumbs']) for (const f of fs.readdirSync(path.join(OUT, dir))) if (f.endsWith('.webp') && !made.has(dir + '/' + f)) fs.unlinkSync(path.join(OUT, dir, f));
    }
    const sizes = [...made.values()];
    console.log(`${sizes.length} pictures, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB, largest ${Math.round(Math.max(0, ...sizes) / 1024)} KB`);
    for (const e of errors) console.error('FAILED ' + e);
    process.exit(errors.length ? 1 : 0);
  };
  child.once('exit', finish);
  child.kill();
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST') {
    const parts = [];
    req.on('data', (d) => parts.push(d)).on('end', () => {
      res.end();
      const body = Buffer.concat(parts);
      if (url.pathname === '/done') { end(JSON.parse(body)); return; }
      const name = url.searchParams.get('path');
      if (!/^(live|thumbs)\/[\w-]+\.webp$/.test(name)) return;
      fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true });
      fs.writeFileSync(path.join(OUT, name), body);
      made.set(name, body.length);
    });
    return;
  }
  if (url.pathname === '/list') {
    res.end(JSON.stringify(fs.readdirSync(path.join(ROOT, 'extension', 'scenes')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3))));
    return;
  }
  const file = path.join(ROOT, path.normalize(decodeURIComponent(url.pathname)));
  if (!/^\/(extension|tools)\//.test(url.pathname) || !file.startsWith(ROOT) || !fs.existsSync(file)) { res.statusCode = 404; res.end(); return; }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
server.listen(0, '127.0.0.1', () => {
  child = spawn(browser, ['--headless=new', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--mute-audio',
    '--enable-unsafe-swiftshader', '--remote-debugging-port=0', `http://127.0.0.1:${server.address().port}/tools/stills.html`], { stdio: 'ignore' });
  timer = setTimeout(() => end([`not finished after ${LIMIT / 1000} s (${made.size} pictures made)`]), LIMIT);
});
