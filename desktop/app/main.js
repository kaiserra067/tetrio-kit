// RA Kit for TETR.IO — for TETR.IO Desktop.
//
// Install (in %LOCALAPPDATA%\Programs\tetrio-desktop\resources, with TETR.IO closed):
//   1) rename app.asar -> tetrio.asar and app.asar.unpacked -> tetrio.asar.unpacked
//   2) drag this "app" folder in there
// To uninstall: F9 > More > "Uninstall add-on" (or delete the app folder and rename the files back).
//
// When TETR.IO updates, the updater deletes this folder. We catch the update as it starts and, once it
// finishes, restore the add-on from its own backup (%APPDATA%\tetrio-desktop\tetrio-skin\app-backup)
// (can be turned off in the panel). Details below.
//
// How it works: on startup Electron looks for resources\app.asar, and if it's missing, the resources\app folder.
// With app.asar renamed our folder is opened; we prepare the add-on and start the real app (tetrio.asar)
// as is. None of the real app's files are changed.
//  - On every page load tskin-preload.js runs before the game's code (session preload).
//  - It asks here for the settings and the add-on's code (tskin\inject.js — the same file as the browser extension).
//  - Settings: the settings window opened with F9 in game (panel\ — the same as the extension's popup) saves
//    them to %APPDATA%\tetrio-desktop\tetrio-skin\settings.json. If a newer tetrio-kit-settings*.json (made with
//    "Save settings for desktop" in the browser add-on) is in Downloads, we ask once whether to use it.
'use strict';
const { app, ipcMain, session, BrowserWindow, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ORIGINAL = path.join(process.resourcesPath, 'tetrio.asar');
const LOG_FILE = path.join(HERE, 'log.txt');
const PANEL_DIR = path.join(HERE, 'panel');
let STORE_FILE;
try { STORE_FILE = path.join(app.getPath('userData'), 'tetrio-skin', 'settings.json'); } catch (_) { STORE_FILE = path.join(HERE, 'settings.json'); }
// Before v1.9 the files had Turkish names: move them to the new names once
const renameOld = (from, to) => { try { if (fs.existsSync(from) && !fs.existsSync(to)) fs.renameSync(from, to); } catch (_) { /* ignore */ } };
renameOld(path.join(path.dirname(STORE_FILE), 'ayarlar.json'), STORE_FILE);
const VERSION = (() => { try { return require('./tskin/manifest.json').version; } catch (_) { return '?'; } })();
const DATA_DIR = path.dirname(STORE_FILE);           // %APPDATA%\tetrio-desktop\tetrio-skin
const BACKUP_DIR = path.join(DATA_DIR, 'app-backup'); // a copy of this folder (to restore it after an update)
const PANEL_STATE = path.join(DATA_DIR, 'panel.json');
const INSTALL_DIR = path.dirname(process.execPath);
// The real app's version (not our package.json's)
const TETRIO_VERSION = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ORIGINAL, 'package.json'), 'utf8')).version || null; } catch (_) { return null; }
})();

// log.txt is only written when "Keep a log" is on (More tab; off by default). Until the settings are read the
// lines wait in memory; with logging off they are dropped and an old log.txt is deleted.
let logOn = null; // null = not known yet
const logQueue = [];
const writeLog = (line) => { try { fs.appendFileSync(LOG_FILE, line); } catch (_) { /* ignore */ } };
const log = (...a) => {
  if (logOn === false) return;
  const line = `[${new Date().toLocaleString('en-GB')}] ${a.join(' ')}\n`;
  if (logOn === null) { if (logQueue.length < 200) logQueue.push(line); return; }
  writeLog(line);
};
const setLogOn = (on) => {
  if (logOn === !!on) return;
  logOn = !!on;
  if (logOn) {
    try { if (fs.statSync(LOG_FILE).size > 200000) fs.unlinkSync(LOG_FILE); } catch (_) { /* none */ }
    for (const line of logQueue.splice(0)) writeLog(line);
  } else {
    logQueue.length = 0;
    try { fs.unlinkSync(LOG_FILE); } catch (_) { /* none */ }
  }
};
const logWanted = (s) => !!(s && s.game && s.game.log);

// Make the app version and user agent look like the real app's
if (TETRIO_VERSION) {
  app.getVersion = () => TETRIO_VERSION;
  try { app.userAgentFallback = app.userAgentFallback.replace(/tetrio-desktop\/[\d.]+/i, 'tetrio-desktop/' + TETRIO_VERSION); } catch (_) { /* ignore */ }
}

// ---------------------------------------------------------------- settings
const BROKEN_FILE = path.join(DATA_DIR, 'settings.broken.json'); // a settings.json that could not be read
const OLD_FILE = path.join(DATA_DIR, 'settings.backup.json');    // the settings before the last import (or file from Downloads)
const SEEN_FILE = path.join(DATA_DIR, 'downloads-seen.json');    // files from Downloads we already asked about
const newest = (paths) => paths
  .map((p) => { try { return { p, t: fs.statSync(p).mtimeMs }; } catch (_) { return null; } })
  .filter(Boolean).sort((a, b) => b.t - a.t)[0] || null;
const findSettings = () => newest([STORE_FILE, path.join(HERE, 'settings.json'), path.join(HERE, 'ayarlar.json')]);

// { data, version } from an export file or a plain settings file; throws if it isn't valid JSON
const parseFile = (p) => {
  const raw = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')); // ignore a leading BOM
  const data = raw && raw.app === 'tetrio-skin' && raw.data ? raw.data : raw;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not a settings file');
  return { data, version: raw.version };
};

let settingsBroken = false;
const readSettings = (file) => {
  if (!file) return {};
  try {
    return takeMusicOut(parseFile(file.p).data);
  } catch (e) {
    log('could not read settings file:', file.p, e.message);
    // The next save would overwrite it: keep a copy that can still be repaired by hand
    if (!settingsBroken) {
      settingsBroken = true;
      try { fs.copyFileSync(file.p, BROKEN_FILE); log('unreadable settings kept as', BROKEN_FILE); } catch (_) { /* ignore */ }
    }
    return {};
  }
};

// A settings file from the browser add-on in Downloads. Never used by itself: askDownload() asks first.
const findDownload = () => {
  let dl = null;
  try { dl = app.getPath('downloads'); } catch (_) { dl = path.join(require('os').homedir(), 'Downloads'); }
  let names = [];
  try { names = fs.readdirSync(dl).filter((f) => /^tetrio-(kit-settings|skin-ayarlar).*\.json$/i.test(f)); } catch (_) { return null; }
  const file = newest(names.map((f) => path.join(dl, f)));
  if (!file) return null;
  const own = findSettings();
  if (own && own.t >= file.t) return null;
  try { if (JSON.parse(fs.readFileSync(SEEN_FILE, 'utf8')).key === file.p + '|' + file.t) return null; } catch (_) { /* none */ }
  return file;
};

// ---------------------------------------------------------------- music files
// Music files (the panel's musf_<id> keys) are megabytes each, so they are kept as separate files in
// %APPDATA%\tetrio-desktop\tetrio-skin\music\<id> instead of settings.json. The game asks for one through
// tskin-preload.js when it is about to play it; the panel reads and writes them like any other setting.
const MUSIC_DIR = path.join(DATA_DIR, 'music');
const MUSIC_KEY = /^musf_([\w-]{1,64})$/;
const musicFile = (id) => path.join(MUSIC_DIR, id);
const musicRead = (id) => { try { return fs.readFileSync(musicFile(id)); } catch (_) { return null; } };
const musicRemove = (id) => { try { fs.unlinkSync(musicFile(id)); } catch (_) { /* none */ } };
const musicWrite = (id, dataUrl) => {
  const m = /^data:[^,]*;base64,/.exec(String(dataUrl || ''));
  if (!m) return false;
  const bytes = Buffer.from(String(dataUrl).slice(m[0].length), 'base64');
  try { if (fs.statSync(musicFile(id)).size === bytes.length) return true; } catch (_) { /* new file */ }
  fs.mkdirSync(MUSIC_DIR, { recursive: true });
  fs.writeFileSync(musicFile(id) + '.tmp', bytes);
  fs.renameSync(musicFile(id) + '.tmp', musicFile(id));
  return true;
};
// Profiles (the panel's prof_<id> keys: a copy of the settings with their pictures and sounds) are files of their own too,
// profiles\<id>.json: in settings.json every small change would have to write all of them again.
const PROF_DIR = path.join(DATA_DIR, 'profiles');
const PROF_KEY = /^prof_([\w-]{1,64})$/;
const profFile = (id) => path.join(PROF_DIR, id + '.json');
const profRead = (id) => { try { return JSON.parse(fs.readFileSync(profFile(id), 'utf8')); } catch (_) { return null; } };
const profRemove = (id) => { try { fs.unlinkSync(profFile(id)); } catch (_) { /* none */ } };
const profWrite = (id, v) => {
  fs.mkdirSync(PROF_DIR, { recursive: true });
  fs.writeFileSync(profFile(id) + '.tmp', JSON.stringify(v));
  fs.renameSync(profFile(id) + '.tmp', profFile(id));
};
// A settings file saved by the browser extension may carry music files and profiles inside: move them out to files
function takeMusicOut(store) {
  for (const k of Object.keys(store)) {
    const p = PROF_KEY.exec(k);
    if (p) {
      try { profWrite(p[1], store[k]); } catch (e) { log('could not save profile:', e.message); }
      delete store[k];
      continue;
    }
    const m = MUSIC_KEY.exec(k);
    if (!m) continue;
    try { musicWrite(m[1], store[k]); } catch (e) { log('could not save music file:', e.message); }
    delete store[k];
  }
  return store;
}

// ---------------------------------------------------------------- fullscreen cursor freeze
// In fullscreen Windows switches the game window to a mode that skips DWM and presents directly (independent flip /
// overlay). With some GPU drivers (AMD included) the cursor image freezes on screen in this mode: the real
// cursor moves invisibly, clicks work, and Alt+Tab or a window on top fixes it.
// With Chromium's DirectComposition turned off TETR.IO never enters that mode. Read at startup (panel:
// More > Desktop > "Prevent cursor freeze in fullscreen"; TETR.IO must be restarted after changing it).
// On a new install both Windows fixes stay off until the player has chosen (first-run screen in the panel); installs
// from before that question keep them on. With a damaged settings file we don't know the answer: off, and ask again.
const NEW_INSTALL = !findSettings();
// The settings can be many megabytes (pictures, sounds). They are read once here; boot() takes them over for the first
// page and nobody keeps them after that.
let firstRead = null; // { key, store }
const fileKey = (file) => (file ? file.p + '|' + file.t : '-');
const STARTUP = (() => {
  const file = findSettings();
  let store = {};
  try { store = readSettings(file); } catch (_) { /* defaults */ }
  firstRead = { key: fileKey(file), store };
  return { desktop: store.desktop, lang: store.lang, game: store.game };
})();
setLogOn(logWanted(STARTUP));
if (NEW_INSTALL || settingsBroken) STARTUP.desktop = { cursorFix: false, altTabFix: false, asked: false };
let desk = STARTUP.desktop || {}; // current "desktop" settings (kept up to date by the panel)
let fixesAsked = desk.asked !== false;
// Without DirectComposition every frame takes an extra copy on its way to the screen, also in a window, where the cursor
// never freezes. So it is only turned off for people who play in fullscreen: TETR.IO starts in fullscreen, or was in
// fullscreen during the last two weeks (display.json). Not known yet (first start with this version): turned off.
const DISPLAY_FILE = path.join(DATA_DIR, 'display.json');
const FULLSCREEN_DAYS = 14;
const usesFullscreen = () => {
  try { if (JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'config.json'), 'utf8'))['window-fullscreen'] === true) return true; } catch (_) { /* none */ }
  try { return !(Date.now() - JSON.parse(fs.readFileSync(DISPLAY_FILE, 'utf8')).lastFullscreen > FULLSCREEN_DAYS * 864e5); } catch (_) { return true; }
};
let fullscreenNoted = 0;
const noteFullscreen = (t) => { // t: now, or 0 = "none seen yet" (only written if there is no file)
  if (t && t - fullscreenNoted < 3600e3) return;
  fullscreenNoted = t;
  fs.promises.mkdir(DATA_DIR, { recursive: true })
    .then(() => fs.promises.writeFile(DISPLAY_FILE, JSON.stringify({ lastFullscreen: t }), t ? {} : { flag: 'wx' })).catch(() => {});
};
// cursorFixAlways: the player switched it on by hand in the panel
const CURSOR_FIX = desk.cursorFix !== false && (desk.cursorFixAlways === true || usesFullscreen());
if (CURSOR_FIX) app.commandLine.appendSwitch('disable-direct-composition');

// ---------------------------------------------------------------- language (window and dialog texts)
// In the panel: More > Language. "auto" = Windows' language; English if it isn't supported.
const LANGS = ['tr', 'en', 'de', 'ru', 'zh', 'ja', 'ko'];
let langPref = STARTUP.lang || 'auto';
let langChosen = !!STARTUP.lang;
const sysLocale = () => { try { return app.getSystemLocale() || app.getLocale() || ''; } catch (_) { return ''; } };
const uiLang = () => {
  const pref = (pstore && pstore.lang) || langPref;
  if (LANGS.includes(pref)) return pref;
  const p = String(sysLocale()).toLowerCase().slice(0, 2);
  return LANGS.includes(p) ? p : 'en';
};
const TXT = {
  app: ['RA Kit for TETR.IO', 'RA Kit for TETR.IO', 'RA Kit for TETR.IO', 'RA Kit for TETR.IO', 'RA Kit for TETR.IO'],
  panelTitle: ['RA Kit for TETR.IO — Ayarlar', 'RA Kit for TETR.IO — Settings', 'RA Kit for TETR.IO — Einstellungen', 'RA Kit for TETR.IO — Настройки', 'RA Kit for TETR.IO — 设置'],
  f9hint: ['RA Kit for TETR.IO: ayarlar için F9', 'RA Kit for TETR.IO: F9 for settings', 'RA Kit for TETR.IO: F9 für Einstellungen', 'RA Kit for TETR.IO: настройки — F9', 'RA Kit for TETR.IO：按 F9 打开设置'],
  ingame: ['Şu an maçtasın.', "You're in a match right now.", 'Du bist gerade in einem Match.', 'Ты сейчас в матче.', '你正在对局中。'],
  ingameDetail: ["Yenilersen maçtan düşersin (Tetra League'de ceza alabilirsin). Yine de yenilensin mi?",
    'Reloading drops you from the match (you may get a penalty in Tetra League). Reload anyway?',
    'Beim Neuladen fliegst du aus dem Match (in Tetra League droht eine Strafe). Trotzdem neu laden?',
    'После перезагрузки ты вылетишь из матча (в Tetra League возможен штраф). Всё равно перезагрузить?',
    '重新加载会使你退出对局（在 Tetra League 中可能受到惩罚）。仍要重新加载吗？'],
  reload: ['Yenile', 'Reload', 'Neu laden', 'Перезагрузить', '重新加载'],
  cancel: ['Vazgeç', 'Cancel', 'Abbrechen', 'Отмена', '取消'],
  exportTitle: ['Ayarları dışa aktar', 'Export settings', 'Einstellungen exportieren', 'Экспорт настроек', '导出设置'],
  exportFilter: ['Ayar yedeği', 'Settings backup', 'Einstellungs-Sicherung', 'Резервная копия настроек', '设置备份'],
  panelMissing: ['Ayar paneli bulunamadı (resources\\app\\panel). app klasörünü yeniden sürükle.',
    'Settings panel not found (resources\\app\\panel). Drag the app folder in again.',
    'Einstellungsfenster nicht gefunden (resources\\app\\panel). Ziehe den Ordner app erneut hinein.',
    'Панель настроек не найдена (resources\\app\\panel). Перетащи папку app заново.',
    '找不到设置面板（resources\\app\\panel）。请重新拖入 app 文件夹。'],
  dlTitle: ['İndirilenler klasöründe tarayıcıdan kaydedilmiş ayarlar var.', 'There are settings saved from the browser in your Downloads folder.',
    'Im Download-Ordner liegen im Browser gespeicherte Einstellungen.', 'В папке загрузок есть настройки, сохранённые в браузере.', '下载文件夹中有从浏览器保存的设置。'],
  dlDetail: ['{0} ({1})\n\nBuradaki ayarların yerine kullanılsın mı? Şimdiki ayarların settings.backup.json olarak saklanır; müziklerin yerinde kalır.',
    '{0} ({1})\n\nUse them instead of the settings here? Your current settings are kept as settings.backup.json; your music stays.',
    '{0} ({1})\n\nStatt der Einstellungen hier verwenden? Die jetzigen bleiben als settings.backup.json erhalten; deine Musik bleibt.',
    '{0} ({1})\n\nИспользовать их вместо здешних? Текущие настройки сохранятся как settings.backup.json, музыка останется.',
    '{0}（{1}）\n\n要用它替换这里的设置吗？当前设置会保存为 settings.backup.json，音乐保持不变。'],
  dlUse: ['Kullan', 'Use them', 'Verwenden', 'Использовать', '使用'],
  dlKeep: ['Şimdikiler kalsın', 'Keep mine', 'Meine behalten', 'Оставить мои', '保留当前设置'],
  dlBad: ['Bu dosya okunamadı; ayarların değişmedi.', "This file couldn't be read; your settings were not changed.", 'Diese Datei konnte nicht gelesen werden; deine Einstellungen sind unverändert.',
    'Файл не удалось прочитать; настройки не изменены.', '无法读取该文件，设置未更改。'],
  broken: ['Ayar dosyan bozulmuş, okunamadı.', "Your settings file is damaged and couldn't be read.", 'Deine Einstellungsdatei ist beschädigt und konnte nicht gelesen werden.',
    'Файл настроек повреждён, прочитать его не удалось.', '设置文件已损坏，无法读取。'],
  brokenDetail: ['Eklenti varsayılan ayarlarla açıldı. Eski dosya silinmedi: settings.broken.json. Bir yedeğin varsa F9 > Diğer > İçe aktar ile geri yükleyebilirsin.',
    'The add-on started with default settings. The old file is kept as settings.broken.json. If you have a backup, load it with F9 > More > Import.',
    'Die Erweiterung startet mit Standardwerten. Die alte Datei bleibt als settings.broken.json erhalten. Eine Sicherung lädst du mit F9 > Mehr > Importieren.',
    'Расширение запущено со стандартными настройками. Старый файл сохранён как settings.broken.json. Резервную копию можно загрузить: F9 > Ещё > Импорт.',
    '扩展已使用默认设置启动。旧文件保留为 settings.broken.json。如有备份，可通过 F9 > 更多 > 导入 恢复。'],
  saved: ['Ayarlar kaydedildi.', 'Settings saved.', 'Einstellungen gespeichert.', 'Настройки сохранены.', '设置已保存。'],
  savedDetail: ['Değişiklikleri oyunda görmek için TETR.IO yenilensin mi? (Maçtaysan "Sonra"yı seç; bir sonraki açılışta da yüklenir.)',
    'Reload TETR.IO to see the changes in game? (If you\'re in a match, choose "Later"; they also load next time you start.)',
    'TETR.IO neu laden, um die Änderungen im Spiel zu sehen? (Im Match „Später“ wählen; sie werden auch beim nächsten Start geladen.)',
    'Перезагрузить TETR.IO, чтобы увидеть изменения в игре? (Если ты в матче, выбери «Позже»; они загрузятся и при следующем запуске.)',
    '要重新加载 TETR.IO 以在游戏中查看更改吗？（如果正在对局，请选择“稍后”；下次启动时也会加载。）'],
  now: ['Şimdi yenile', 'Reload now', 'Jetzt neu laden', 'Перезагрузить сейчас', '立即重新加载'],
  later: ['Sonra', 'Later', 'Später', 'Позже', '稍后'],
  uninstTitle: ['Eklentiyi kaldır', 'Uninstall add-on', 'Erweiterung entfernen', 'Удалить расширение', '卸载扩展'],
  uninstMsg: ["Eklenti TETR.IO Desktop'tan kaldırılsın mı?", 'Remove the add-on from TETR.IO Desktop?', 'Erweiterung aus TETR.IO Desktop entfernen?', 'Удалить расширение из TETR.IO Desktop?', '要从 TETR.IO Desktop 中移除扩展吗？'],
  uninstDetail: ["TETR.IO kapanır, eklenti silinir ve TETR.IO eklentisiz (orijinal haliyle) yeniden açılır. Ayarların ve kayıtlı skin'lerin silinmez; eklentiyi tekrar kurarsan geri gelir.",
    "TETR.IO closes, the add-on is deleted and TETR.IO reopens without it (in its original state). Your settings and saved skins aren't deleted; they come back if you reinstall.",
    'TETR.IO schließt, die Erweiterung wird gelöscht und TETR.IO startet ohne sie neu (im Originalzustand). Deine Einstellungen und gespeicherten Skins bleiben; nach einer Neuinstallation sind sie wieder da.',
    'TETR.IO закроется, расширение удалится, и TETR.IO откроется без него (в исходном виде). Настройки и сохранённые скины не удаляются и вернутся при повторной установке.',
    'TETR.IO 会关闭，扩展将被删除，然后不带扩展（以原始状态）重新打开。你的设置和已保存的皮肤不会被删除，重新安装后会恢复。'],
  remove: ['Kaldır', 'Uninstall', 'Entfernen', 'Удалить', '卸载'],
  asarMissing: ["TETR.IO bulunamadı (resources\\tetrio.asar).\n\nresources klasöründe app.asar dosyasının adını tetrio.asar, app.asar.unpacked klasörünün adını tetrio.asar.unpacked yap. (TETR.IO güncellendiyse yeni gelen app.asar için de aynısını yap.)",
    'TETR.IO not found (resources\\tetrio.asar).\n\nIn the resources folder, rename the file app.asar to tetrio.asar and the folder app.asar.unpacked to tetrio.asar.unpacked. (If TETR.IO was updated, do the same for the new app.asar.)',
    'TETR.IO nicht gefunden (resources\\tetrio.asar).\n\nBenenne im Ordner resources die Datei app.asar in tetrio.asar und den Ordner app.asar.unpacked in tetrio.asar.unpacked um. (Nach einem TETR.IO-Update dasselbe für die neue app.asar tun.)',
    'TETR.IO не найден (resources\\tetrio.asar).\n\nВ папке resources переименуй файл app.asar в tetrio.asar, а папку app.asar.unpacked — в tetrio.asar.unpacked. (Если TETR.IO обновился, сделай то же с новым app.asar.)',
    '找不到 TETR.IO（resources\\tetrio.asar）。\n\n请在 resources 文件夹中将 app.asar 文件重命名为 tetrio.asar，将 app.asar.unpacked 文件夹重命名为 tetrio.asar.unpacked。（如果 TETR.IO 已更新，请对新的 app.asar 做同样操作。）']
};
// Japanese and Korean, appended in LANGS order
const TXT_JA_KO = {
  app: ['RA Kit for TETR.IO', 'RA Kit for TETR.IO'],
  panelTitle: ['RA Kit for TETR.IO — 設定', 'RA Kit for TETR.IO — 설정'],
  f9hint: ['RA Kit for TETR.IO: 設定は F9', 'RA Kit for TETR.IO: 설정은 F9'],
  ingame: ['いま試合中です。', '지금 경기 중입니다.'],
  ingameDetail: ['再読み込みすると試合から落ちます(Tetra League ではペナルティの可能性があります)。それでも再読み込みしますか?',
    '새로고침하면 경기에서 나가게 됩니다 (Tetra League에서는 페널티를 받을 수 있습니다). 그래도 새로고침할까요?'],
  reload: ['再読み込み', '새로고침'],
  cancel: ['キャンセル', '취소'],
  exportTitle: ['設定をエクスポート', '설정 내보내기'],
  exportFilter: ['設定のバックアップ', '설정 백업'],
  panelMissing: ['設定パネルが見つかりません(resources\\app\\panel)。app フォルダをもう一度ドラッグしてください。',
    '설정 패널을 찾을 수 없습니다 (resources\\app\\panel). app 폴더를 다시 끌어 넣으세요.'],
  dlTitle: ['ダウンロードフォルダにブラウザから保存した設定があります。', '다운로드 폴더에 브라우저에서 저장한 설정이 있습니다.'],
  dlDetail: ['{0} ({1})\n\nここの設定の代わりに使いますか?現在の設定は settings.backup.json として残り、音楽はそのままです。',
    '{0} ({1})\n\n여기 설정 대신 사용할까요? 지금 설정은 settings.backup.json으로 보관되고 음악은 그대로 남습니다.'],
  dlUse: ['使う', '사용'],
  dlKeep: ['今の設定のまま', '지금 설정 유지'],
  dlBad: ['このファイルを読み込めませんでした。設定は変わっていません。', '이 파일을 읽을 수 없습니다. 설정은 바뀌지 않았습니다.'],
  broken: ['設定ファイルが壊れていて読み込めませんでした。', '설정 파일이 손상되어 읽을 수 없습니다.'],
  brokenDetail: ['アドオンは初期設定で起動しました。古いファイルは settings.broken.json として残っています。バックアップがあれば F9 > その他 > インポートで戻せます。',
    '애드온이 기본 설정으로 시작했습니다. 이전 파일은 settings.broken.json으로 보관됩니다. 백업이 있으면 F9 > 더보기 > 가져오기로 불러오세요.'],
  saved: ['設定を保存しました。', '설정을 저장했습니다.'],
  savedDetail: ['変更をゲームに反映するため TETR.IO を再読み込みしますか?(試合中なら「後で」を選んでください。次回起動時にも読み込まれます。)',
    '변경 사항을 게임에서 보려면 TETR.IO를 새로고침할까요? (경기 중이라면 "나중에"를 고르세요. 다음 실행 때도 적용됩니다.)'],
  now: ['今すぐ再読み込み', '지금 새로고침'],
  later: ['後で', '나중에'],
  uninstTitle: ['アドオンをアンインストール', '애드온 제거'],
  uninstMsg: ['TETR.IO Desktop からアドオンを削除しますか?', 'TETR.IO Desktop에서 애드온을 제거할까요?'],
  uninstDetail: ['TETR.IO が閉じ、アドオンが削除され、TETR.IO がアドオンなし(元の状態)で再び開きます。設定と保存したスキンは削除されず、再インストールすると戻ります。',
    'TETR.IO가 닫히고 애드온이 삭제된 뒤 TETR.IO가 애드온 없이 (원래 상태로) 다시 열립니다. 설정과 저장한 스킨은 삭제되지 않으며 다시 설치하면 돌아옵니다.'],
  remove: ['アンインストール', '제거'],
  asarMissing: ['TETR.IO が見つかりません(resources\\tetrio.asar)。\n\nresources フォルダで、ファイル app.asar の名前を tetrio.asar に、フォルダ app.asar.unpacked の名前を tetrio.asar.unpacked に変えてください。(TETR.IO が更新された場合は、新しい app.asar にも同じことをしてください。)',
    'TETR.IO를 찾을 수 없습니다 (resources\\tetrio.asar).\n\nresources 폴더에서 파일 app.asar의 이름을 tetrio.asar로, 폴더 app.asar.unpacked의 이름을 tetrio.asar.unpacked로 바꾸세요. (TETR.IO가 업데이트됐다면 새 app.asar에도 똑같이 하세요.)']
};
for (const k of Object.keys(TXT)) TXT[k].push(...(TXT_JA_KO[k] || []));
const T = (key) => { const r = TXT[key]; return r ? r[LANGS.indexOf(uiLang())] || r[0] : key; };

let loadedSig = null;   // fingerprint of the settings the game runs with (payload.js sig)
const payloadLib = require('./tskin/payload.js');
const sigOf = (store) => payloadLib.sig(payloadLib.buildFrom(store || {}));
const gameTrOf = (store) => (store.master === false ? null : store.gameTr || null);
const gameLang = () => ['gamelang-data.js', 'gamelang.js'].map((f) => fs.readFileSync(path.join(HERE, 'tskin', f), 'utf8')).join('\n');
const boot = () => {
  flushStore(); // changes made in the panel a moment ago
  const file = findSettings();
  const store = firstRead && firstRead.key === fileKey(file) ? firstRead.store : readSettings(file);
  firstRead = null;
  setLogOn(logWanted(store));
  if (store.desktop) desk = store.desktop;
  else if (!NEW_INSTALL && !settingsBroken) desk = {};
  langPref = store.lang || 'auto';
  langChosen = !!store.lang;
  if (file) log('settings loaded:', file.p);
  else log('no settings file, using defaults (press F9 in game to open settings)');

  let value;
  try {
    const data = payloadLib.buildFrom(store);
    const read = (f) => fs.readFileSync(path.join(HERE, 'tskin', f), 'utf8');
    const sig = payloadLib.sig(data); // of the settings as they are: the panel compares it with its own
    let live = '';
    if (data.live) {
      try {
        if (!/^[a-z-]{1,40}$/.test(data.live.id)) throw new Error('unknown scene');
        live = read('livebg.js') + '\n;' + read(path.join('scenes', data.live.id + '.js'));
      } catch (e) {
        log('live background is off, its files could not be read:', e.message);
        if (data.live.image && !data.bg) data.bg = { url: data.live.image };
        data.live = null;
        live = '';
      }
    }
    const gameTr = gameTrOf(store);
    value = {
      inject: read('inject.js'),
      live, // the animated background's code with the chosen scene; empty when it is off
      gameLang: gameTr && gameTr.on ? gameLang() : '', // 220 KB; asked for later if it is turned on while the game runs
      gameTr,
      payload: JSON.stringify(data),
      sig,
      version: VERSION,
      hint: T('f9hint'),
      log: logWanted(store)
    };
  } catch (e) {
    log('could not prepare the add-on:', e.message);
    value = null;
  }
  if (!panel) payloadLib.forget();
  return value;
};

ipcMain.on('tskin:boot', (e) => {
  let b = null;
  try { b = boot(); } catch (err) { log('error:', err.message); }
  e.returnValue = b;
  if (!b) return;
  // The game now runs with these settings: the panel's "reload needed" light goes out
  loadedSig = b.sig;
  if (panel && !panel.isDestroyed() && pstore) {
    pstore.loadedSig = loadedSig;
    pstore.needsReload = false;
    panel.webContents.send('tskin:st-changed', { loadedSig: { newValue: loadedSig }, needsReload: { newValue: false } });
    panel.webContents.send('tskin:msg', { type: 'tskin:loaded' });
  }
});
ipcMain.on('tskin:gamelang', (e) => {
  let code = '';
  try { code = gameLang(); } catch (err) { log('game language:', err.message); }
  e.returnValue = code;
});
ipcMain.on('tskin:log', (_e, msg) => log(String(msg)));

// ---------------------------------------------------------------- settings window (F9)
// The extension's popup (panel\popup.html) opens in a separate window. Settings are kept here in memory and
// written to STORE_FILE; the game picks up the new settings on its next reload (or via the panel's "reload" button).
let panel = null;
let pstore = null;     // settings while the panel is open
let writeTimer = null;
let changedThisSession = false; // did anything change in the panel during this run

// This process also passes the keys you press on to the game, so it must never be busy for long. Each setting is kept as
// ready-to-write text (a change only makes that one anew), and the file is written in the background.
let pieces = new Map(); // key -> { value, bytes }
const storeBytes = () => {
  const now = new Map();
  const out = [Buffer.from(`{"app":"tetrio-skin","version":${JSON.stringify(VERSION)},"savedAt":"${new Date().toISOString()}","data":{`)];
  for (const [k, value] of Object.entries(pstore)) {
    let p = pieces.get(k);
    if (!p || p.value !== value) {
      const text = JSON.stringify(value);
      if (text === undefined) continue;
      p = { value, bytes: Buffer.from(JSON.stringify(k) + ':' + text) };
    }
    if (now.size) out.push(Buffer.from(','));
    now.set(k, p);
    out.push(p.bytes);
  }
  pieces = now;
  out.push(Buffer.from('}}'));
  return out;
};
let writeNo = 0;           // the newest write; an older one still on its way must not replace the file after it
let writing = null;        // the write in the background
const writeStoreNow = () => { // at once: before the game reloads or the app closes
  if (!pstore) return;
  writeNo++;
  try {
    fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });
    const tmp = STORE_FILE + '.tmp';
    fs.writeFileSync(tmp, Buffer.concat(storeBytes()));
    fs.renameSync(tmp, STORE_FILE);
    writing = null;
  } catch (e) {
    log('could not save settings:', e.message);
  }
};
const writeStoreSoon = async () => {
  if (!pstore) return;
  const no = ++writeNo;
  const tmp = STORE_FILE + '.tmp' + no;
  let fh = null;
  try {
    const parts = storeBytes();
    await fs.promises.mkdir(path.dirname(STORE_FILE), { recursive: true });
    fh = await fs.promises.open(tmp, 'w');
    for (const b of parts) await fh.writeFile(b);
    await fh.close();
    fh = null;
    if (no === writeNo) fs.renameSync(tmp, STORE_FILE); // nothing can come between the check and this
    else await fs.promises.unlink(tmp);
  } catch (e) {
    log('could not save settings:', e.message);
    if (fh) await fh.close().catch(() => {});
    await fs.promises.unlink(tmp).catch(() => {});
    if (no === writeNo) throw e;
  }
};
const flushStore = () => {
  if (!writeTimer && !writing) return;
  clearTimeout(writeTimer);
  writeTimer = null;
  writeStoreNow();
};
const scheduleWrite = () => {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    writeTimer = null;
    const w = writeStoreSoon().then(() => { if (writing === w) writing = null; }, () => { /* flushStore tries again */ });
    writing = w;
  }, 400);
};

const gameWindows = () => BrowserWindow.getAllWindows().filter((w) =>
  w !== panel && !w.isDestroyed() && /^https:\/\/tetr\.io\//.test(w.webContents.getURL()));

// Reload the game. In TETR.IO Desktop the game asks "EXIT TETR.IO?" on every exit/reload and blocks
// leaving the page (beforeunload); Electron then silently cancels the reload, and after 5 tries in a row
// the game closes the app. When we ask for a reload we skip this block once.
// If you're in a match (the game's own "in game" markers) we ask first: reloading drops you from the match.
const reloadWindow = async (w, parent) => {
  if (!w || w.isDestroyed()) return false;
  flushStore();
  let ingame = false;
  try {
    ingame = await w.webContents.executeJavaScript(`(() => { const m = document.getElementById('menus');
      return !!(document.body && document.body.classList.contains('ingame_phys') && m && m.classList.contains('hidden')); })()`);
  } catch (_) { /* ignore */ }
  if (ingame) {
    const owner = parent && !parent.isDestroyed() ? parent : w;
    const { response } = await dialog.showMessageBox(owner, {
      type: 'warning',
      title: T('app'),
      message: T('ingame'),
      detail: T('ingameDetail'),
      buttons: [T('reload'), T('cancel')],
      defaultId: 1,
      cancelId: 1,
      noLink: true
    });
    if (response !== 0 || w.isDestroyed()) return false;
  }
  const allow = (e) => e.preventDefault(); // ignore the game's exit block for this reload
  const done = () => { if (!w.isDestroyed()) w.webContents.removeListener('will-prevent-unload', allow); };
  w.webContents.on('will-prevent-unload', allow);
  w.webContents.once('did-start-navigation', () => setTimeout(done, 1000));
  setTimeout(done, 10000);
  w.webContents.reload();
  log('game reloaded');
  return true;
};

const reloadGame = (parent) => Promise.all(gameWindows().map((w) => reloadWindow(w, parent)));

const fromPanel = (e) => panel && !panel.isDestroyed() && e.sender === panel.webContents;
const keyList = (keys) => (keys == null ? null : typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys));

ipcMain.on('tskin:panel-info', (e) => {
  e.returnValue = fromPanel(e) ? { firstRun: !fixesAsked, version: VERSION, addon: VERSION, tetrio: TETRIO_VERSION, electron: process.versions.electron, locale: sysLocale() } : null;
});
ipcMain.handle('tskin:save-file', async (e, name, text) => {
  if (!fromPanel(e)) return null;
  const { canceled, filePath } = await dialog.showSaveDialog(panel, {
    title: T('exportTitle'),
    defaultPath: path.join(app.getPath('documents'), path.basename(String(name))),
    filters: [{ name: T('exportFilter'), extensions: ['json'] }]
  });
  if (canceled || !filePath) return null;
  fs.writeFileSync(filePath, String(text));
  log('settings exported:', filePath);
  return filePath;
});
ipcMain.handle('tskin:open', async (e, what) => {
  if (!fromPanel(e)) return;
  if (what === 'log') return fs.existsSync(LOG_FILE) ? shell.openPath(LOG_FILE) : shell.openPath(HERE);
  if (what === 'data') { fs.mkdirSync(DATA_DIR, { recursive: true }); return shell.openPath(DATA_DIR); }
  if (what === 'install') return shell.openPath(process.resourcesPath);
});
// The panel's "importUndo" key (the settings from before the last import) is a file of its own, settings.backup.json:
// in settings.json it would double what every small change has to write.
const UNDO_KEY = 'importUndo';
const undoRead = () => { try { return JSON.parse(fs.readFileSync(OLD_FILE, 'utf8')); } catch (_) { return null; } };
const undoWrite = (v) => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(OLD_FILE + '.tmp', JSON.stringify(v));
  fs.renameSync(OLD_FILE + '.tmp', OLD_FILE);
};
ipcMain.handle('tskin:st-get', (e, keys) => {
  if (!fromPanel(e)) return {};
  if (keys == null) return { ...pstore };
  const out = {};
  if (typeof keys === 'object' && !Array.isArray(keys)) Object.assign(out, keys); // default values
  for (const k of keyList(keys)) {
    const m = MUSIC_KEY.exec(k);
    if (m) {
      const b = musicRead(m[1]);
      if (b) out[k] = 'data:application/octet-stream;base64,' + b.toString('base64');
    } else if (PROF_KEY.test(k)) {
      const p = profRead(PROF_KEY.exec(k)[1]);
      if (p) out[k] = p;
    } else if (k === UNDO_KEY) {
      const u = undoRead();
      if (u) out[k] = u;
    } else if (k in pstore) {
      out[k] = pstore[k];
    }
  }
  return out;
});
const applyChanges = (e, fn) => {
  if (!fromPanel(e)) return;
  const changes = fn();
  if (!Object.keys(changes).length) return;
  changedThisSession = true;
  if (changes.game) setLogOn(logWanted(pstore)); // "Keep a log" applies right away
  if (changes.desktop) {
    desk = pstore.desktop || {};
    if (desk.asked !== false) fixesAsked = true;
    applyAltTabFix();
  }
  if (changes.gameTr || changes.master) { // the game's language changes without a reload
    for (const w of gameWindows()) w.webContents.send('tskin:gametr', gameTrOf(pstore));
  }
  scheduleWrite();
  // The panel only looks at the new values, and of the sound files only at their names: don't send megabytes back
  const news = {};
  for (const [k, c] of Object.entries(changes)) news[k] = !('newValue' in c) ? {} : { newValue: k.startsWith('sfxf_') ? '(file)' : c.newValue };
  panel.webContents.send('tskin:st-changed', news);
};
ipcMain.handle('tskin:st-set', (e, items) => applyChanges(e, () => {
  const changes = {};
  for (const [k, v] of Object.entries(items || {})) {
    const m = MUSIC_KEY.exec(k);
    if (m) { // a music file: to its own file, not settings.json
      try { if (musicWrite(m[1], v)) changes[k] = { newValue: '(file)' }; } catch (e) { log('could not save music file:', e.message); }
      continue;
    }
    const p = PROF_KEY.exec(k);
    if (p) { profWrite(p[1], v); changes[k] = { newValue: '(file)' }; continue; } // an error stops the save before the list names it
    if (k === UNDO_KEY) { undoWrite(v); continue; } // an error here stops the import before anything is replaced
    changes[k] = { oldValue: pstore[k], newValue: v };
    pstore[k] = v;
  }
  return changes;
}));
ipcMain.handle('tskin:st-remove', (e, keys) => applyChanges(e, () => {
  const changes = {};
  for (const k of keyList(keys) || []) {
    const m = MUSIC_KEY.exec(k);
    const p = PROF_KEY.exec(k);
    if (p) { profRemove(p[1]); changes[k] = { oldValue: '(file)' }; } else if (m) { musicRemove(m[1]); changes[k] = { oldValue: '(file)' }; } else if (k in pstore) { changes[k] = { oldValue: pstore[k] }; delete pstore[k]; }
  }
  return changes;
}));
ipcMain.handle('tskin:st-clear', (e) => applyChanges(e, () => {
  const changes = {};
  for (const k of Object.keys(pstore)) changes[k] = { oldValue: pstore[k] };
  pstore = {};
  for (const d of [MUSIC_DIR, PROF_DIR]) try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) { /* ignore */ }
  return changes;
}));
// What the game would get now, as a fingerprint (the panel's "reload needed" light): worked out here, so that a change of
// one switch doesn't send every sound file to the panel
ipcMain.handle('tskin:sig', (e) => (fromPanel(e) ? sigOf(pstore) : null));
ipcMain.handle('tskin:st-bytes', (e) => (fromPanel(e) ? Buffer.byteLength(JSON.stringify(pstore)) : 0));
ipcMain.handle('tskin:tabs', (e) => (fromPanel(e) ? gameWindows().map((w) => ({ id: w.id, url: w.webContents.getURL() })) : []));
ipcMain.handle('tskin:reload', (e, id) => {
  if (!fromPanel(e)) return false;
  const w = BrowserWindow.fromId(Number(id));
  if (!w || w === panel) return false;
  return reloadWindow(w, panel);
});
// Questions from the panel to the game page (chrome.tabs.sendMessage in panel-preload.js)
ipcMain.handle('tskin:ask', async (e, id, msg) => {
  const w = fromPanel(e) ? BrowserWindow.fromId(Number(id)) : null;
  if (!w || !gameWindows().includes(w) || !msg || !['tskin:stats', 'tskin:trmiss'].includes(msg.type)) return null; // "in a match?" is asked by reloadWindow
  try {
    const text = await w.webContents.executeJavaScript(`(() => { let r = null; const f = (e) => { r = e.detail; };
      document.addEventListener('${msg.type}', f); document.dispatchEvent(new CustomEvent('${msg.type}-get'));
      document.removeEventListener('${msg.type}', f); return r; })()`);
    return { [msg.type === 'tskin:stats' ? 'stats' : 'texts']: JSON.parse(text) };
  } catch (_) { return null; }
});
// The game window asks for a music file (tskin-preload.js)
ipcMain.handle('tskin:music-read', (e, id) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (!w || !gameWindows().includes(w)) return null;
  const m = MUSIC_KEY.exec('musf_' + String(id));
  return m ? fs.promises.readFile(musicFile(m[1])).catch(() => null) : null; // a match may be running: don't wait for the disk
});
ipcMain.handle('tskin:panel-read', (e, href) => {
  if (!fromPanel(e)) return null;
  try {
    const p = path.resolve(require('url').fileURLToPath(href));
    if (!p.toLowerCase().startsWith(PANEL_DIR.toLowerCase() + path.sep)) return null; // only the panel folder
    return fs.readFileSync(p);
  } catch (_) {
    return null;
  }
});

// The settings window is independent of the game: a separate window with its own taskbar button.
// (It used to be attached to the game; when minimized in fullscreen Windows put it in a small bar at the bottom left,
// closing it from there didn't return focus to the game and the mouse got stuck.) On close / minimize we focus the game.
let panelGame = null; // the game window that opened the panel
const focusGame = () => {
  const g = panelGame && !panelGame.isDestroyed() ? panelGame : gameWindows()[0];
  if (!g || g.isDestroyed()) return;
  try {
    if (g.isMinimized()) g.restore();
    g.show();
    g.focus();
    g.webContents.focus();
  } catch (_) { /* ignore */ }
};

const openPanel = (parent) => {
  if (parent && !parent.isDestroyed()) panelGame = parent;
  if (panel && !panel.isDestroyed()) {
    if (panel.isMinimized()) panel.restore();
    panel.show();
    panel.moveTop();
    panel.focus();
    return;
  }
  if (!fs.existsSync(path.join(PANEL_DIR, 'popup.html'))) {
    dialog.showErrorBox(T('app'), T('panelMissing'));
    return;
  }
  pstore = readSettings(findSettings());
  if (!fixesAsked) pstore.desktop = { ...STARTUP.desktop, ...pstore.desktop, asked: false };
  if (loadedSig) {
    pstore.loadedSig = loadedSig;
    pstore.needsReload = sigOf(pstore) !== loadedSig;
  }
  changedThisSession = false;
  // Last position/size (ignored if the screen changed and it wouldn't be visible)
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(PANEL_STATE, 'utf8'));
    const { screen } = require('electron');
    const visible = screen.getAllDisplays().some(({ workArea: a }) =>
      saved.x < a.x + a.width - 80 && saved.x + saved.width > a.x + 80 && saved.y >= a.y - 10 && saved.y < a.y + a.height - 80);
    if (!visible) saved = { width: saved.width, height: saved.height };
  } catch (_) { saved = {}; }
  let workH = 900;
  try {
    const { screen } = require('electron');
    const ref = panelGame && !panelGame.isDestroyed() ? panelGame.getBounds() : null;
    workH = (ref ? screen.getDisplayMatching(ref) : screen.getPrimaryDisplay()).workArea.height;
  } catch (_) { /* ignore */ }
  panel = new BrowserWindow({
    title: T('panelTitle'),
    icon: path.join(PANEL_DIR, 'icon128.png'),
    x: Number.isFinite(saved.x) ? saved.x : undefined,
    y: Number.isFinite(saved.y) ? saved.y : undefined,
    width: Math.max(420, saved.width || 680),
    height: Math.max(400, saved.height || Math.min(940, workH - 40)),
    skipTaskbar: false,
    show: false,
    minWidth: 420,
    minHeight: 400,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(HERE, 'panel-preload.js'),
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });
  panel.setMenu(null);
  panel.once('ready-to-show', () => { if (panel && !panel.isDestroyed()) { panel.show(); panel.focus(); } });
  panel.on('minimize', () => setTimeout(focusGame, 50));
  panel.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // The panel never leaves its own page, but it may reload itself (after loading a backup)
  panel.webContents.on('will-navigate', (e, url) => { if ((e.url || url) !== panel.webContents.getURL()) e.preventDefault(); });
  panel.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F9' && !input.isAutoRepeat) { e.preventDefault(); panel.close(); }
  });
  panel.on('close', () => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(PANEL_STATE, JSON.stringify(panel.getNormalBounds()));
    } catch (_) { /* ignore */ }
  });
  panel.on('closed', () => {
    flushStore();
    const saved = pstore;
    if (saved && saved.lang) { langPref = saved.lang; langChosen = true; }
    panel = null;
    pstore = null;
    pieces = new Map();
    focusGame();
    const wins = gameWindows();
    const same = !changedThisSession || !saved || !wins.length || sigOf(saved) === loadedSig;
    payloadLib.forget();
    if (same) return;
    dialog.showMessageBox(wins[0], {
      type: 'question',
      title: T('app'),
      message: T('saved'),
      detail: T('savedDetail'),
      buttons: [T('now'), T('later')],
      defaultId: 0,
      cancelId: 1,
      noLink: true
    }).then(({ response }) => {
      if (response !== 0) return;
      return reloadGame(wins[0]);
    }).catch(() => {});
  });
  panel.loadFile(path.join(PANEL_DIR, 'popup.html'), { query: { tab: '1', desktop: '1' } });
  log('settings window opened');
};

// ---------------------------------------------------------------- questions after the game has loaded (once per run)
const fill = (text, ...v) => text.replace(/\{(\d)\}/g, (_m, n) => v[n]);

// Newer settings from the browser add-on in Downloads: use them only if the player says so
const askDownload = async (w) => {
  const file = findDownload();
  if (!file) return;
  const { response } = await dialog.showMessageBox(w, {
    type: 'question',
    title: T('app'),
    message: T('dlTitle'),
    detail: fill(T('dlDetail'), path.basename(file.p), new Date(file.t).toLocaleString(uiLang())),
    buttons: [T('dlUse'), T('dlKeep')],
    defaultId: 1,
    cancelId: 1,
    noLink: true
  });
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SEEN_FILE, JSON.stringify({ key: file.p + '|' + file.t })); // never ask about this file again
  } catch (_) { /* ignore */ }
  if (response !== 0 || panel) return;
  try {
    // clean.js drops anything that isn't a known setting (a file must not point the add-on at another server)
    const Clean = require('./panel/clean.js');
    const { data, dropped } = Clean.clean(parseFile(file.p).data);
    const old = readSettings(findSettings());
    Clean.mergeProfiles(data, old.profiles); // the file's profiles are added to the ones here
    takeMusicOut(data);
    const kept = fs.existsSync(STORE_FILE);
    if (kept) fs.copyFileSync(STORE_FILE, OLD_FILE);
    // This computer's own things stay: music (never in these files) and the desktop options
    for (const k of ['music', 'desktop']) if (old[k]) data[k] = old[k]; else delete data[k];
    if (kept) data.importUndoAt = Date.now(); // "Undo last import" in the panel
    if (!old.desktop && !fixesAsked) data.desktop = STARTUP.desktop; // new install: the two fixes are still to be asked
    pstore = data;
    writeStoreNow();
    pstore = null;
    pieces = new Map();
    log('settings taken from', file.p, dropped ? `(${dropped} invalid entries left out)` : '');
    await reloadGame(w);
  } catch (e) {
    pstore = null;
    log('could not use', file.p, e.message);
    await dialog.showMessageBox(w, { type: 'warning', title: T('app'), message: T('dlBad'), detail: file.p, noLink: true });
  }
};

let asked = false;
const askOnce = async (w) => {
  if (asked || w === panel || !/^https:\/\/tetr\.io\//.test(w.webContents.getURL())) return;
  asked = true;
  await new Promise((r) => setTimeout(r, 2500));
  if (w.isDestroyed()) return;
  if (settingsBroken) await dialog.showMessageBox(w, { type: 'warning', title: T('app'), message: T('broken'), detail: T('brokenDetail'), noLink: true });
  if (!panel) await askDownload(w);
  // First run: the settings window opens by itself and asks for the language, then for the two Windows fixes
  if (w.isDestroyed() || panel || (langChosen && fixesAsked)) return;
  log('first run: opening the settings window');
  openPanel(w);
};

// F9 in the game window → settings window
app.on('browser-window-created', (_e, w) => {
  w.webContents.on('did-finish-load', () => { askOnce(w).catch((e) => log('error:', e.message)); });
  w.webContents.on('before-input-event', (ev, input) => {
    if (w === panel || input.type !== 'keyDown' || input.key !== 'F9' || input.isAutoRepeat) return;
    ev.preventDefault();
    openPanel(w);
  });
  // The settings window alone would keep TETR.IO running in the background: it closes with the game's last window
  w.on('closed', () => setTimeout(() => {
    if (panel && !panel.isDestroyed() && !BrowserWindow.getAllWindows().some((x) => x !== panel && !x.isDestroyed())) panel.close();
  }, 300));
});
app.on('before-quit', flushStore);

// ---------------------------------------------------------------- page preload
// Added before the real app's "ready" listener so it runs before the app opens its window.
app.on('ready', () => {
  const ses = session.defaultSession;
  const file = path.join(HERE, 'tskin-preload.js');
  try {
    if (typeof ses.registerPreloadScript === 'function') ses.registerPreloadScript({ type: 'frame', id: 'tetrio-skin', filePath: file });
    else ses.setPreloads([...ses.getPreloads(), file]);
  } catch (e) {
    log('could not add the preload:', e.message);
  }
});

// ---------------------------------------------------------------- restore after a TETR.IO update
// 1) A copy of this folder is kept in %APPDATA%\tetrio-desktop\tetrio-skin\app-backup (refreshed when it changes).
// 2) TETR.IO starts the update with "cmd ... tetrio-next.exe /S --force-run" (child_process.exec). We catch
//    it and run the same installer with the restore steps added after it: the install finishes
//    silently, the add-on is restored (app.asar -> tetrio.asar, app folder) and TETR.IO starts.
//    If "Restore the add-on automatically after TETR.IO updates" is off in the panel, we don't interfere.
// The steps have to run after TETR.IO closes (its files are locked), so a small command
// file (%APPDATA%\tetrio-desktop\tetrio-skin\task.cmd) is written at that moment and run hidden; it deletes
// itself when done. The add-on ships no ready-made script. What was done is written to repair-log.txt.
const crypto = require('crypto');
const cp = require('child_process');

const folderSignature = (dir) => {
  const h = crypto.createHash('sha1');
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.name === 'log.txt' || e.name === '.signature') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { const st = fs.statSync(p); h.update(path.relative(dir, p) + ':' + st.size + ':' + Math.round(st.mtimeMs) + ';'); }
    }
  };
  walk(dir);
  return h.digest('hex');
};

// The same check without holding anything up (runs after every start; nearly always there is nothing to copy)
const backupUpToDate = async () => {
  const list = [];
  const walk = async (d) => {
    for (const e of (await fs.promises.readdir(d, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.name === 'log.txt' || e.name === '.signature') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else { const st = await fs.promises.stat(p); list.push(path.relative(HERE, p) + ':' + st.size + ':' + Math.round(st.mtimeMs) + ';'); }
    }
  };
  try {
    await walk(HERE);
    return crypto.createHash('sha1').update(list.join('')).digest('hex') === await fs.promises.readFile(path.join(BACKUP_DIR, '.signature'), 'utf8');
  } catch (_) {
    return false;
  }
};

const backupSelf = () => {
  try {
    const sig = folderSignature(HERE);
    const sigFile = path.join(BACKUP_DIR, '.signature');
    if (fs.existsSync(sigFile) && fs.readFileSync(sigFile, 'utf8') === sig) return true;
    const tmp = BACKUP_DIR + '.new';
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.cpSync(HERE, tmp, { recursive: true, filter: (src) => path.basename(src) !== 'log.txt' });
    fs.writeFileSync(path.join(tmp, '.signature'), sig);
    fs.rmSync(BACKUP_DIR, { recursive: true, force: true });
    fs.renameSync(tmp, BACKUP_DIR);
    fs.rmSync(path.join(DATA_DIR, 'app-yedek'), { recursive: true, force: true }); // backup folder name before v1.9
    log('add-on backup updated:', BACKUP_DIR);
    return true;
  } catch (e) {
    log('could not back up the add-on:', e.message);
    return fs.existsSync(path.join(BACKUP_DIR, 'main.js'));
  }
};

const autoRepairOn = () => {
  const s = readSettings(findSettings());
  return !(s.desktop && s.desktop.autoRepair === false);
};

// ---- Steps that run after TETR.IO closes (Windows' own commands: ren, rd, robocopy, start)
const RES = process.resourcesPath;
const EXE = process.execPath;
const bq = (p) => '"' + String(p).replace(/"/g, '').replace(/%/g, '%%') + '"'; // quote for the command file
const batchHead = (mod) => [
  '@echo off',
  'chcp 65001 >nul',
  `set "LOG=${String(path.join(DATA_DIR, 'repair-log.txt')).replace(/%/g, '%%')}"`,
  `set "MOD=${mod}"`,
  // Wait until TETR.IO closes (at most ~30 s)
  'set n=0',
  ':wait',
  'tasklist /fi "imagename eq ' + path.basename(EXE) + '" /nh | find /i "' + path.basename(EXE) + '" >nul || goto closed',
  'set /a n+=1',
  'if %n% geq 30 goto closed',
  'ping -n 2 127.0.0.1 >nul',
  'goto wait',
  ':closed'
];
const L = (msg) => `>>"%LOG%" echo [%date% %time%] [%MOD%] ${msg}`; // msg must not contain & | < > ( ) ^
const batchTail = ['(goto) 2>nul & del "%~f0"']; // the command file deletes itself

// renames app.asar to tetrio.asar, copies the add-on from the backup
const repairSteps = () => [
  `if exist ${bq(path.join(RES, 'app.asar'))} (`,
  `  if exist ${bq(path.join(RES, 'tetrio.asar'))} del /f /q ${bq(path.join(RES, 'tetrio.asar'))}`,
  `  if exist ${bq(path.join(RES, 'tetrio.asar.unpacked'))} rd /s /q ${bq(path.join(RES, 'tetrio.asar.unpacked'))}`,
  `  ren ${bq(path.join(RES, 'app.asar'))} tetrio.asar`,
  `  if exist ${bq(path.join(RES, 'app.asar.unpacked'))} ren ${bq(path.join(RES, 'app.asar.unpacked'))} tetrio.asar.unpacked`,
  '  ' + L('new app.asar renamed to tetrio.asar'),
  ')',
  `if exist ${bq(path.join(RES, 'app'))} rd /s /q ${bq(path.join(RES, 'app'))}`,
  `robocopy ${bq(BACKUP_DIR)} ${bq(path.join(RES, 'app'))} /E /XF .signature log.txt /NFL /NDL /NJH /NJS /NP >nul`,
  `if errorlevel 8 (${L('ERROR: could not copy the add-on')}) else (${L('add-on restored')})`
];

const runAfterExit = (name, lines) => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, name + '.cmd');
  fs.writeFileSync(file, lines.join('\r\n') + '\r\n');
  // The cmd started in a hidden console starts a second cmd with "start /b" and exits at once. The second one
  // isn't tied to TETR.IO (it doesn't close with TETR.IO) and uses the same hidden console: no window opens.
  const child = cp.spawn('cmd.exe', ['/d', '/s', '/c', `"start "" /b cmd.exe /d /c "${file}""`], {
    stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true
  });
  child.on('error', (e) => log('could not start command:', e.message));
  return file;
};

const exitSoon = () => {
  // app.quit gets stuck on the game's "EXIT TETR.IO?" question; app.exit doesn't.
  setTimeout(() => { try { flushStore(); } catch (_) { /* ignore */ } app.exit(0); }, 1500);
};

const startUpdateWithRepair = (installer) => {
  if (!autoRepairOn()) { log('TETR.IO is updating; auto-restore is off'); return false; }
  if (!backupSelf()) return false; // our folder is still in place: refresh the backup now
  runAfterExit('task', [
    ...batchHead('Update'),
    L('installing update: ' + String(installer).replace(/[&|<>()^%]/g, '')),
    `if exist ${bq(installer)} (start "" /wait ${bq(installer)} /S) else (${L('ERROR: installer not found')})`,
    L('install finished'),
    // wait until the installer puts the files in place (at most ~2 min)
    'set m=0',
    ':waitfile',
    `if exist ${bq(path.join(RES, 'app.asar'))} goto ready`,
    `if exist ${bq(path.join(RES, 'tetrio.asar'))} goto ready`,
    'set /a m+=1',
    'if %m% geq 120 goto ready',
    'ping -n 2 127.0.0.1 >nul',
    'goto waitfile',
    ':ready',
    ...repairSteps(),
    `start "" ${bq(EXE)}`,
    ...batchTail
  ]);
  log('TETR.IO update starting; the add-on will be restored from its backup afterwards (' + installer + ')');
  exitSoon(); // the real app waits for the installer to close it; we exit so the files are free
  return true;
};

// "Uninstall add-on" in the panel: once TETR.IO closes the app folder is deleted, tetrio.asar -> app.asar, TETR.IO starts.
// Settings (settings.json) stay; they come back if you install again.
ipcMain.handle('tskin:uninstall', async (e) => {
  if (!fromPanel(e)) return false;
  const { response } = await dialog.showMessageBox(panel, {
    type: 'question',
    title: T('uninstTitle'),
    message: T('uninstMsg'),
    detail: T('uninstDetail'),
    buttons: [T('remove'), T('cancel')],
    defaultId: 1,
    cancelId: 1,
    noLink: true
  });
  if (response !== 0) return false;
  runAfterExit('task', [
    ...batchHead('Uninstall'),
    `if exist ${bq(path.join(RES, 'app'))} rd /s /q ${bq(path.join(RES, 'app'))}`,
    `if exist ${bq(path.join(RES, 'tetrio.asar'))} if not exist ${bq(path.join(RES, 'app.asar'))} (`,
    `  ren ${bq(path.join(RES, 'tetrio.asar'))} app.asar`,
    `  if exist ${bq(path.join(RES, 'tetrio.asar.unpacked'))} ren ${bq(path.join(RES, 'tetrio.asar.unpacked'))} app.asar.unpacked`,
    ')',
    `if exist ${bq(path.join(RES, 'app'))} (${L('ERROR: could not delete the app folder')}) else (${L('add-on removed')})`,
    `if exist ${bq(BACKUP_DIR)} rd /s /q ${bq(BACKUP_DIR)}`,
    `start "" ${bq(EXE)}`,
    ...batchTail
  ]);
  log('removing the add-on');
  exitSoon();
  return true;
});

const nativeExec = cp.exec;
cp.exec = function (command, ...rest) {
  try {
    const m = typeof command === 'string' && /"([^"]*?tetrio-next\.exe)\b/i.exec(command);
    if (m && startUpdateWithRepair(m[1])) {
      const cb = rest.find((x) => typeof x === 'function');
      if (cb) setImmediate(() => cb(null, '', ''));
      return new (require('events'))();
    }
  } catch (e) {
    log('could not catch the update:', e.message);
  }
  return nativeExec.call(this, command, ...rest);
};

app.on('ready', () => setTimeout(() => { backupUpToDate().then((ok) => { if (!ok) backupSelf(); }); }, 8000));
// Left behind if the app was closed in the middle of a save
app.on('ready', () => {
  fs.promises.readdir(DATA_DIR).then((names) => {
    for (const f of names) if (/^settings\.json\.tmp\d+$/.test(f)) fs.promises.unlink(path.join(DATA_DIR, f)).catch(() => {});
  }, () => {});
});

// ---------------------------------------------------------------- fullscreen → copies of the game in Alt+Tab
// In fullscreen Chromium removes the window's caption style (WS_CAPTION). For a window without it, every focus
// change (WM_NCACTIVATE) and every title change (WM_SETTEXT) is handled under a "redraw lock" that turns WS_VISIBLE
// off and back on for a few milliseconds. Windows 11's Alt+Tab takes each of these as a new window and adds another
// "TETR.IO" (live thumbnail, title of that moment: "Game starting!", the queue timer "0:22 • TETR.IO" ...) that only
// goes away when Explorer restarts. The game changes its title at match start/end and while queueing, so copies pile up.
// Fix: while fullscreen we put WS_CAPTION back. In fullscreen Chromium makes the whole window client area itself, so
// no title bar appears, and with the caption style present Chromium skips the redraw lock. Leaving fullscreen
// restores the style saved before entering it, so windowed mode is unchanged.
// Electron can't change a window style, so a small hidden PowerShell helper does it: started once, it gets window
// handles on stdin and only touches windows whose caption style is missing. The script is written at startup
// (%APPDATA%\tetrio-desktop\tetrio-skin\win-fix.ps1); the add-on ships no ready-made script.
// Optional: More > Desktop > "No duplicate game windows in Alt+Tab" (desk.altTabFix).
const os = require('os');
const WIN_FIX_FILE = path.join(DATA_DIR, 'win-fix.ps1');
const WIN_FIX_PS = [
  '$ErrorActionPreference = "SilentlyContinue"',
  "Add-Type @'",
  'using System; using System.Runtime.InteropServices;',
  '[ComImport, Guid("602D4995-B13A-429b-A66E-1935E44F4317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]',
  'public interface ITskinTaskbar { void HrInit(); void AddTab(IntPtr h); void DeleteTab(IntPtr h); void ActivateTab(IntPtr h);',
  '  void SetActiveAlt(IntPtr h); void MarkFullscreenWindow(IntPtr h, [MarshalAs(UnmanagedType.Bool)] bool f); }',
  '[ComImport, Guid("56FDF344-FD6D-11d0-958A-006097C9A090")] public class TskinTaskbarList {}',
  'public static class TskinWin {',
  '  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);',
  '  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);',
  '  [DllImport("user32.dll")] static extern int SetWindowLong(IntPtr h, int i, int v);',
  '  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);',
  '  static ITskinTaskbar tb;',
  '  static void Mark(IntPtr h, bool on) {',
  '    try { if (tb == null) { tb = (ITskinTaskbar)new TskinTaskbarList(); tb.HrInit(); } tb.MarkFullscreenWindow(h, on); }',
  '    catch { tb = null; }',
  '  }',
  '  public static string Fix(long v) {',
  '    IntPtr h = new IntPtr(v);',
  '    if (!IsWindow(h)) return "gone";',
  '    string r = "ok";',
  '    int s = GetWindowLong(h, -16);',
  '    if ((s & 0x00C00000) != 0x00C00000) {',
  '      SetWindowLong(h, -16, s | 0x00C00000);',
  '      SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x0237); // NOSIZE|NOMOVE|NOZORDER|NOACTIVATE|FRAMECHANGED|NOOWNERZORDER',
  '      r = "fixed";',
  '    }',
  '    Mark(h, true); // the caption style makes Windows doubt it is fullscreen: say so, so the taskbar hides',
  '    return r;',
  '  }',
  '  public static string Unmark(long v) { IntPtr h = new IntPtr(v); if (IsWindow(h)) Mark(h, false); return "unmarked"; }',
  '}',
  "'@",
  '[Console]::Out.WriteLine("ready")',
  'while (($line = [Console]::In.ReadLine()) -ne $null) {',
  '  $line = $line.Trim()',
  '  if ($line.StartsWith("-")) { [Console]::Out.WriteLine([TskinWin]::Unmark([long]$line.Substring(1))) }',
  '  elseif ($line) { [Console]::Out.WriteLine([TskinWin]::Fix([long]$line)) }',
  '}'
].join('\r\n') + '\r\n';

let winFix = null;
const winFixProc = () => {
  if (winFix) return winFix;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    let old = null;
    try { old = fs.readFileSync(WIN_FIX_FILE, 'utf8'); } catch (_) { /* none */ }
    if (old !== WIN_FIX_PS) fs.writeFileSync(WIN_FIX_FILE, WIN_FIX_PS);
    const p = cp.spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', WIN_FIX_FILE], {
      stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true
    });
    // Starting it takes a second of one core (it compiles the script above): the game goes first
    try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (_) { /* ignore */ }
    let fixed = 0;
    p.stdout.on('data', (d) => {
      const n = (String(d).match(/fixed/g) || []).length;
      if (n && fixed++ === 0) log('fullscreen: caption style put back (Alt+Tab copies fix)');
    });
    p.stdin.on('error', () => { /* helper gone */ });
    p.on('error', (e) => { log('fullscreen fix helper could not start:', e.message); if (winFix === p) winFix = null; });
    p.on('exit', () => { if (winFix === p) winFix = null; });
    winFix = p;
  } catch (e) {
    log('fullscreen fix helper could not start:', e.message);
    winFix = null;
  }
  return winFix;
};

// With the caption style back, Windows may no longer take the window as fullscreen and keeps the taskbar on top of
// the game. So the helper also marks the window fullscreen for the taskbar (ITaskbarList2::MarkFullscreenWindow)
// and clears that mark when the window leaves fullscreen.
const winHandle = (w) => {
  const b = w.getNativeWindowHandle();
  return (b.length >= 8 ? b.readBigUInt64LE(0) : BigInt(b.readUInt32LE(0))).toString();
};

// Back in a window the helper has nothing to do: it is closed after a while (it takes some 60 MB)
let winFixEnd = null;
const endWinFixSoon = () => {
  clearTimeout(winFixEnd);
  winFixEnd = setTimeout(() => {
    if (!winFix || BrowserWindow.getAllWindows().some((w) => !w.isDestroyed() && w.isFullScreen())) return;
    const p = winFix;
    winFix = null;
    try { p.stdin.end(); } catch (_) { /* ignore */ }
  }, 60000);
};

const fixFullscreenStyle = (w) => {
  try {
    if (w && w !== panel && !w.isDestroyed() && w.isFullScreen()) noteFullscreen(Date.now());
    if (process.platform !== 'win32' || desk.altTabFix === false || w === panel || !w || w.isDestroyed() || !w.isFullScreen()) return;
    const p = winFixProc();
    if (!p) return;
    p.stdin.write(winHandle(w) + '\n');
  } catch (e) {
    log('fullscreen fix failed:', e.message);
  }
};

const unmarkFullscreen = (w) => {
  try {
    if (process.platform !== 'win32' || !w || w.isDestroyed() || !winFix) return;
    winFix.stdin.write('-' + winHandle(w) + '\n');
    endWinFixSoon();
  } catch (_) { /* ignore */ }
};

// "No duplicate game windows in Alt+Tab" was switched in the panel: start with the open windows, or stop the helper
function applyAltTabFix() {
  if (desk.altTabFix !== false) { gameWindows().forEach(fixFullscreenStyle); return; }
  if (!winFix) return;
  const p = winFix;
  gameWindows().forEach(unmarkFullscreen);
  winFix = null;
  try { p.stdin.end(); } catch (_) { /* ignore */ }
}

app.on('browser-window-created', (_e, w) => {
  if (process.platform !== 'win32') return;
  const soon = () => setTimeout(() => fixFullscreenStyle(w), 100);
  w.on('enter-full-screen', soon);
  w.on('leave-full-screen', () => unmarkFullscreen(w));
  w.on('show', soon);
  w.on('focus', () => fixFullscreenStyle(w)); // cheap: the helper changes the style only when it is missing
  w.webContents.once('did-finish-load', soon); // the game may start in fullscreen (no enter-full-screen event)
});
app.on('ready', () => { if (!fs.existsSync(DISPLAY_FILE)) noteFullscreen(0); });
app.on('will-quit', () => { try { if (winFix) winFix.stdin.end(); } catch (_) { /* ignore */ } });

// ---------------------------------------------------------------- start the real app
// The real app opens its loading screen relative to app.getAppPath() (win.loadFile('index.html'));
// so we report the app path as tetrio.asar.
if (!fs.existsSync(path.join(ORIGINAL, 'main.js'))) {
  const { dialog } = require('electron');
  log('tetrio.asar not found');
  app.whenReady().then(() => {
    dialog.showErrorBox(T('app'), T('asarMissing'));
    app.quit();
  });
} else {
  if (!fs.existsSync(ORIGINAL + '.unpacked') && fs.existsSync(path.join(process.resourcesPath, 'app.asar.unpacked'))) {
    log('WARNING: the app.asar.unpacked folder should be named tetrio.asar.unpacked (otherwise tetrio:// links may not work)');
  }
  app.getAppPath = () => ORIGINAL;
  log('TETR.IO Desktop starting (Electron ' + process.versions.electron + ')' + (CURSOR_FIX ? ', fullscreen cursor fix on' : ''));
  require(path.join(ORIGINAL, 'main.js'));
}
