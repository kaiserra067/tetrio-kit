// Shows TETR.IO's own menus, settings and buttons in another language (Game > "Translate TETR.IO", off by default).
// Only the text on screen changes: the game's code, settings and network traffic are not touched.
//  - Browser: isolated content script; the setting (chrome.storage.local.gameTr = { on, lang }) applies right away.
//  - Desktop: tskin-preload.js runs it and calls TSkinGameLang.set(); main.js sends every change.
// Texts come from gamelang-data.js and must match exactly; anything unknown stays in English.
// Text inside a match is drawn on a canvas, so inject.js translates that; this file hands it the words ("tskin:hud").
// Never translated: chat, player names, room names, bios and the game's "client modified" warning.
(() => {
  const CODES = ['en', 'tr', 'de', 'ru', 'zh', 'ja', 'ko'];
  const ATTRS = ['title', 'placeholder'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CANVAS', 'IFRAME']);
  // Written by players, or the game's own warnings
  const SKIP = [
    '#room_chat', '#ingame_chat', '#league_chat', '#social_chat', '.dm_chat_message', '#social_dm_username',
    '.usernamelike', '[id*="username"]:not([id^="config"])', '[class*="_username"]', '[data-username]', '.input_implicit_username',
    '.leagueplayer_name', '#scoreslide_leader_name', '#pair_name_p1', '#pair_name_p2', '#multilogplayers', '.multilog_player',
    '.room_listing_name', '#room_syscontent_name', '.tetra_modal_bio', '.credit_title', '#performancemeter',
    '#sigliatrip_idiot_message', '[contenteditable="true"]', '[data-tskin]'
  ].join(',');

  let lang = null; // null = off
  let started = false;
  let exact = new Map(), lower = new Map();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();

  const build = (code) => {
    exact = new Map();
    lower = new Map();
    memo.clear();
    const i = CODES.indexOf(code);
    if (i <= 0) return;
    for (const line of String(globalThis.TSKIN_GAMELANG || '').split('\n')) {
      if (!line) continue;
      const c = line.split('|');
      if (!c[i]) continue;
      const out = c[i] === '~' ? '' : c[i];
      exact.set(c[0], out);
      if (c[0].includes(' ')) lower.set(c[0].toLowerCase(), out); // single words only match as written (they could be names)
    }
  };

  // ---- The Tetra League button while looking for a match: the game writes these texts itself, so when the exact text
  // isn't in the list its meaning decides. A timer in the text is kept.
  const QUEUE = {
    tr: ['MAÇ ARANIYOR', 'ARAMAYI BIRAK', 'aramayı bırakmak için tıkla', 'RAKİP BULUNDU'],
    de: ['SPIELSUCHE LÄUFT', 'SUCHE ABBRECHEN', 'zum Abbrechen klicken', 'GEGNER GEFUNDEN'],
    ru: ['ИЩЕМ МАТЧ', 'ПРЕКРАТИТЬ ПОИСК', 'нажми, чтобы прекратить поиск', 'СОПЕРНИК НАЙДЕН'],
    zh: ['正在匹配', '取消匹配', '点击取消匹配', '已找到对手'],
    ja: ['マッチング中', 'マッチングをやめる', 'クリックで中止', '対戦相手が見つかりました'],
    ko: ['상대를 찾는 중', '매치메이킹 취소', '클릭하면 취소', '상대를 찾았습니다']
  };
  const queueText = (s, el) => {
    const q = lang && QUEUE[lang];
    if (!q || !/[a-z]{3}/i.test(s) || !el || !el.closest('#enter_matchmaking')) return null;
    const time = /\d+:\d\d/.exec(s);
    const end = time ? ' ' + time[0] : '';
    if (/\b(found|opponent|versus|starting|paired)\b/i.test(s) && !/\b(find|search|look|wait)/i.test(s)) return q[3] + end;
    if (/\b(leave|exit|cancel|stop|quit|abort)\b/i.test(s)) return (/\b(click|press|tap)\b/i.test(s) ? q[2] : q[1]) + end;
    if (/(search|find|look|queue|wait|matchmaking)/i.test(s)) return q[0] + end;
    return null;
  };

  // Texts the game showed that aren't in the list (only on this computer; the panel can copy them for a report).
  // Asking whether a text is visible makes the browser work out the page's layout, so that waits until the game is idle.
  const missed = new Set();
  const maybe = new Map(); // text -> element, still to be checked
  let checking = false;
  const checkMissed = () => {
    checking = false;
    for (const [k, el] of maybe) if (missed.size < 300 && el.isConnected && !skipped(el) && el.offsetParent) missed.add(k);
    maybe.clear();
  };
  const checkSoon = () => {
    if (checking) return;
    checking = true;
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(checkMissed, { timeout: 5000 }) : checkMissed()), 1000);
  };
  const miss = (s, el) => {
    if (missed.size >= 300 || maybe.size >= 300 || !el || s.length > 1000 || !/[a-z]{3}/i.test(s) || SKIP_TAGS.has(el.tagName)) return;
    const k = norm(s).replace(/\d[\d.,]*/g, '#'); // counters once, not once per number
    if (k.length >= 300 || missed.has(k)) return;
    maybe.set(k, el);
    checkSoon();
  };

  const NUM = /\d[\d.,]*\d|\d/g;
  // English text -> translation, or null. The same texts come again and again, so the answers are remembered.
  const memo = new Map();
  const tr = (s) => {
    if (!/[a-z]{2}/i.test(s)) return null; // timers and numbers: every text in the list has a word in it
    let t = memo.get(s);
    if (t === undefined) {
      t = look(s);
      if (memo.size >= 2000) memo.clear();
      if (s.length <= 700) memo.set(s, t);
    }
    return t;
  };
  const look = (s) => {
    const k = norm(s);
    if (k.length > 700) return null;
    if (exact.has(k)) return exact.get(k);
    // The game's icon font uses these letters as icons: "<icon> SAVE"
    const icon = /^([\u01c0-\u024f\ue000-\uf8ff]) (.+)$/.exec(k);
    if (icon) { const t = tr(icon[2]); return t ? icon[1] + ' ' + t : null; }
    if (/\d/.test(k)) {
      const t = exact.get(k.replace(NUM, '#'));
      if (t) { const nums = k.match(NUM); let n = 0; return t.replace(/#/g, () => nums[n++] ?? '#'); }
    }
    const t = lower.get(k.toLowerCase());
    if (t == null) return null;
    return k === k.toUpperCase() ? t.toLocaleUpperCase(lang).replace(/TETR\.İO/g, 'TETR.IO') : t;
  };

  const textOrig = new WeakMap(); // Text -> { src, out }
  const attrOrig = new WeakMap(); // Element -> { [attr]: { src, out } }
  const styled = new Map();       // Element -> what its lang / style were (to undo)
  let toStyle = new Set();

  const skipped = (el) => !el || !!el.closest(SKIP);

  const doText = (node) => {
    const cur = node.nodeValue;
    let rec = textOrig.get(node);
    if (rec && cur !== rec.out) { textOrig.delete(node); rec = null; } // the game changed the text
    const src = rec ? rec.src : cur;
    const el = node.parentElement;
    let t = lang ? tr(src) : null;
    if (t == null && lang) { t = queueText(src, el); if (t != null) miss(src, el); } // a guess: the exact text is worth reporting
    if (t == null && !rec) { if (lang && watching) miss(src, el); return; }
    if (t != null && !rec && (!el || SKIP_TAGS.has(el.tagName) || skipped(el))) return;
    const out = t == null ? src : /^\s*/.exec(src)[0] + t + /\s*$/.exec(src)[0];
    if (t == null) textOrig.delete(node); else textOrig.set(node, { src, out });
    if (out !== cur) node.nodeValue = out;
    if (t && el) toStyle.add(el);
  };

  const doAttrs = (el) => {
    for (const a of ATTRS) {
      const cur = el.getAttribute(a);
      if (!cur) continue;
      const all = attrOrig.get(el) || {};
      let rec = all[a];
      if (rec && cur !== rec.out) rec = null;
      const src = rec ? rec.src : cur;
      const t = lang ? tr(src) : null;
      if (t == null && !rec) { delete all[a]; continue; }
      if (t != null && !rec && a === 'title' && skipped(el)) continue; // placeholders are always the game's own
      const out = t == null ? src : t;
      if (t == null) delete all[a]; else all[a] = { src, out };
      attrOrig.set(el, all);
      if (out !== cur) el.setAttribute(a, out);
      if (t && a === 'placeholder') toStyle.add(el);
    }
  };

  const walk = (root) => {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (SKIP_TAGS.has(root.tagName) && root.tagName !== 'TEXTAREA') return; doAttrs(root); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  };

  // The game's fonts have no Turkish or Cyrillic letters, and its main font (HUN, capitals only) even draws symbols in
  // place of letters like Ç and Ö. Translated elements get a similar Windows font for those letters only.
  const FONT = 'TSkinTr';
  const CSS = [['100 600', 'local("Bahnschrift"), local("DIN Alternate"), local("Segoe UI Semibold"), local("Arial")'],
    ['700 900', 'local("Bahnschrift Bold"), local("DIN Alternate Bold"), local("Segoe UI Bold"), local("Arial Bold")']]
    .map(([w, src]) => `@font-face{font-family:"${FONT}";font-weight:${w};src:${src};unicode-range:U+C0-17F,U+400-52F,U+2116}`).join('\n');
  const flushStyles = () => {
    if (!toStyle.size) return;
    const list = [...toStyle].filter((el) => !styled.has(el) && el.isConnected);
    toStyle = new Set();
    if (!list.length) return;
    if (!document.getElementById('tskinGameLang')) {
      const st = document.createElement('style');
      st.id = 'tskinGameLang';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    // Read everything first, then write (no layout ping-pong)
    const fams = list.map((el) => getComputedStyle(el).fontFamily);
    list.forEach((el, i) => {
      styled.set(el, { lang: el.getAttribute('lang'), font: el.style.fontFamily, tt: el.style.textTransform });
      el.setAttribute('lang', lang);
      if (!fams[i].includes(FONT)) el.style.fontFamily = `"${FONT}", ${fams[i]}`;
      if (/^"?(TSkinTr"?, "?)?HUN/.test(fams[i])) el.style.textTransform = 'uppercase'; // capitals-only font
    });
  };
  const undoStyles = () => {
    for (const [el, o] of styled) {
      if (o.lang == null) el.removeAttribute('lang'); else el.setAttribute('lang', o.lang);
      el.style.fontFamily = o.font;
      el.style.textTransform = o.tt;
    }
    styled.clear();
    const st = document.getElementById('tskinGameLang');
    if (st) st.remove();
  };
  // The game throws elements away all the time; forget the ones that are gone
  let sweepAt = 500;
  const forgetGone = () => {
    if (styled.size <= sweepAt) return;
    for (const el of styled.keys()) if (!el.isConnected) styled.delete(el);
    sweepAt = Math.max(500, styled.size * 2); // so that it isn't done again for every change
  };

  const OBS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  let watching = false; // true while handling something the game has just changed
  const observer = new MutationObserver((list) => {
    watching = true;
    try {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') doText(m.target);
        else doAttrs(m.target);
      }
      flushStyles();
      forgetGone();
    } catch (_) { /* a text that can't be translated must never disturb the game */ }
    watching = false;
  });

  // The words for inject.js (it may load before or after this file)
  const sendHud = () => {
    const i = CODES.indexOf(lang);
    const rows = i > 0 ? String(globalThis.TSKIN_GAMEHUD || '').split('\n').filter(Boolean).map((l) => l.split('|')).map((c) => [c[0], c[i]]) : null;
    document.dispatchEvent(new CustomEvent('tskin:hud', { detail: JSON.stringify(rows && { lang, rows }) }));
  };

  const apply = () => {
    if (!document.documentElement) return;
    undoStyles();
    walk(document.documentElement);
    if (lang) flushStyles();
  };

  const set = (cfg) => {
    const next = cfg && cfg.on && CODES.indexOf(cfg.lang) > 0 ? cfg.lang : null;
    if (next === lang) return;
    lang = next;
    build(lang);
    missed.clear();
    maybe.clear();
    if (!started) {
      started = true; // from now on it keeps watching, so that switching off also restores menus shown later
      observer.observe(document, OBS);
      document.addEventListener('tskin:hud-get', sendHud);
      document.addEventListener('tskin:trmiss-get', () => {
        checkMissed();
        let own = [];
        const got = (e) => { try { own = JSON.parse(e.detail); } catch (_) { /* ignore */ } };
        document.addEventListener('tskin:hudmiss', got);
        document.dispatchEvent(new CustomEvent('tskin:hudmiss-get'));
        document.removeEventListener('tskin:hudmiss', got);
        document.dispatchEvent(new CustomEvent('tskin:trmiss', { detail: JSON.stringify({ menu: [...missed], match: own }) }));
      });
    }
    apply();
    sendHud();
  };

  globalThis.TSkinGameLang = { set };

  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return; // desktop
  chrome.storage.local.get(['gameTr', 'master']).then((r) => {
    let { gameTr, master } = r;
    const update = () => set(master === false ? null : gameTr);
    update();
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !(changes.gameTr || changes.master)) return;
      if (changes.gameTr) gameTr = changes.gameTr.newValue;
      if (changes.master) master = changes.master.newValue;
      try { update(); } catch (_) { /* ignore */ }
    });
  }).catch(() => {});
})();
