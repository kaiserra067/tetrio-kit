// Language support: the panel's source language is English; this file translates on-screen text into the chosen language.
// Translations live in i18n-data.js: each row is [English, Türkçe, Deutsch, Русский, 中文, 日本語, 한국어].
//  - Plain text pieces (text nodes) and title / placeholder / aria-label are matched exactly.
//  - Paragraphs whose only child elements are inline tags (bold/italic/code…) are translated whole (innerHTML).
//  - Rows containing {0}, {1}… are patterns: messages shown later ("…" selected etc.) are matched against them;
//    the piece captured by a placeholder is translated too, if possible.
// Text added later (MutationObserver) is translated as well. Language: More > Language.
(() => {
  const CODES = ['en', 'tr', 'de', 'ru', 'zh', 'ja', 'ko'];
  const SRC = 'en'; // the language the panel is written in
  const NAMES = { tr: 'Türkçe', en: 'English', de: 'Deutsch', ru: 'Русский', zh: '中文', ja: '日本語', ko: '한국어' };
  const ROWS = window.TSKIN_I18N || [];
  const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
  const INLINE = new Set(['B', 'I', 'EM', 'STRONG', 'CODE', 'SMALL', 'BR', 'KBD', 'A', 'U', 'SUB', 'SUP']);
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'SVG', 'CANVAS']);

  const TITLE = document.title;
  let lang = SRC;
  let exact = new Map();
  let patterns = [];

  const build = (code) => {
    exact = new Map();
    patterns = [];
    const i = CODES.indexOf(code);
    if (i <= 0) return;
    for (const row of ROWS) {
      const src = row[0];
      const dst = row[i];
      if (!src || !dst) continue;
      if (/\{\d\}/.test(src)) {
        const parts = src.split(/(\{\d\})/);
        const order = [];
        const re = parts.map((p) => {
          const m = /^\{(\d)\}$/.exec(p);
          if (m) { order.push(+m[1]); return '([\\s\\S]*?)'; }
          return norm(p) === '' && p !== '' ? '\\s*' : p.replace(/\s+/g, '\u0001').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\u0001/g, '\\s+');
        }).join('');
        patterns.push({ re: new RegExp('^' + re + '$'), order, dst, len: src.length });
      } else {
        exact.set(norm(src), dst);
      }
    }
    patterns.sort((a, b) => b.len - a.len);
  };

  // Translates English source text; null if there is no translation
  const tr = (s, depth = 0) => {
    const k = norm(s);
    if (!k) return null;
    if (exact.has(k)) return exact.get(k);
    if (depth > 3) return null;
    for (const p of patterns) {
      const m = p.re.exec(k);
      if (!m) continue;
      const vals = [];
      p.order.forEach((n, j) => { const v = m[j + 1]; vals[n] = tr(v, depth + 1) ?? v; });
      return p.dst.replace(/\{(\d)\}/g, (_, n) => vals[+n] ?? '');
    }
    return null;
  };

  // Keep the original (English) values so we can switch back when the language changes
  const textOrig = new WeakMap();  // Text -> { src, out }
  const htmlOrig = new WeakMap();  // Element -> { src, out }
  const attrOrig = new WeakMap();  // Element -> { [attr]: { src, out } }

  // Element translated as one piece: its own text plus attribute-less inline tags (bold/code…) in one sentence
  const isRich = (el) => {
    let hasEl = false, hasText = false;
    for (const c of el.childNodes) {
      if (c.nodeType === 3) { if (c.nodeValue.trim()) hasText = true; continue; }
      if (c.nodeType !== 1) continue;
      if (!INLINE.has(c.tagName) || c.attributes.length) return false;
      for (const d of c.querySelectorAll('*')) if (!INLINE.has(d.tagName) || d.attributes.length) return false;
      hasEl = true;
    }
    return hasEl && hasText;
  };

  const doText = (node) => {
    const cur = node.nodeValue;
    let rec = textOrig.get(node);
    if (!rec || cur !== rec.out) { rec = { src: cur, out: cur }; textOrig.set(node, rec); }
    const t = lang === SRC ? null : tr(rec.src);
    const lead = /^\s*/.exec(rec.src)[0], trail = /\s*$/.exec(rec.src)[0];
    const out = t == null ? rec.src : lead + t + trail;
    if (out !== cur) node.nodeValue = out;
    rec.out = out;
  };

  const doAttrs = (el) => {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      const all = attrOrig.get(el) || {};
      let rec = all[a];
      if (!rec || cur !== rec.out) { rec = { src: cur, out: cur }; all[a] = rec; attrOrig.set(el, all); }
      const t = lang === SRC ? null : tr(rec.src);
      const out = t == null ? rec.src : t;
      if (out !== cur) el.setAttribute(a, out);
      rec.out = out;
    }
  };

  const walk = (root) => {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.closest('[data-noi18n]')) return;
    doAttrs(root);
    // Paragraph with inline formatting: one piece
    const rec = htmlOrig.get(root);
    if (rec || isRich(root)) {
      const cur = root.innerHTML;
      const r = rec && cur === rec.out ? rec : { src: cur, out: cur };
      htmlOrig.set(root, r);
      const t = lang === SRC ? null : exact.get(norm(r.src));
      if (t != null) {
        if (cur !== t) root.innerHTML = t;
        r.out = t;
        for (const d of root.querySelectorAll('*')) doAttrs(d);
        return;
      }
      if (cur !== r.src) root.innerHTML = r.src; // no translation: go back to the source text and try the pieces separately
      r.out = r.src;
    }
    for (const c of Array.from(root.childNodes)) walk(c);
  };

  const apply = () => {
    observer.disconnect();
    try {
      walk(document.body);
      document.documentElement.lang = lang;
      document.title = (lang === SRC ? null : tr(TITLE)) || TITLE;
    } finally {
      observer.observe(document.body, OBS);
    }
  };

  // Handle changes right away (in the same callback): pending records must not be lost while the observer is off and on
  const OBS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  const observer = new MutationObserver((list) => {
    if (lang === SRC) return;
    const nodes = new Set();
    for (const m of list) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((n) => nodes.add(n));
        if (m.target.nodeType === 1 && htmlOrig.has(m.target)) nodes.add(m.target);
      } else {
        nodes.add(m.target);
      }
    }
    observer.disconnect();
    try {
      for (const n of nodes) {
        if (!n.isConnected) continue;
        try { walk(n); } catch (_) { /* an error on one node must not stop the others */ }
      }
    } finally {
      observer.observe(document.body, OBS);
    }
  });

  const detect = () => {
    let l = '';
    try { const d = window.tskinDesktop && window.tskinDesktop.info(); if (d && d.locale) l = d.locale; } catch (_) { /* none */ }
    if (!l) { try { l = (chrome.i18n && chrome.i18n.getUILanguage()) || ''; } catch (_) { /* none */ } }
    if (!l) l = navigator.language || 'en';
    const p = l.toLowerCase().slice(0, 2);
    return CODES.includes(p) ? p : 'en';
  };
  const resolve = (pref) => (pref && CODES.includes(pref) ? pref : detect());

  const setLang = (pref) => {
    try { localStorage.setItem('tskinLang', pref || 'auto'); } catch (_) { /* ignore */ }
    lang = resolve(pref);
    build(lang);
    apply();
  };

  // Translation from code (confirm etc.): English text + {0} values
  window.tskinT = (s, ...vals) => {
    const out = lang === SRC ? null : tr(s);
    return (out ?? s).replace(/\{(\d)\}/g, (_, n) => vals[+n] ?? '');
  };
  window.TSkinI18n = { CODES, NAMES, setLang, get lang() { return lang; }, detect, translate: (s) => tr(s) };

  // Startup: local cache first (no waiting), then the saved setting
  let pref = 'auto';
  try { pref = localStorage.getItem('tskinLang') || 'auto'; } catch (_) { /* ignore */ }
  lang = resolve(pref);
  build(lang);
  apply();
  // First run: if no language has been chosen yet, ask for it first (popup.html #langFirst)
  const NOTE = {
    tr: ['önerilen', "Sonra istediğin zaman Diğer › Dil'den değiştirebilirsin."],
    en: ['suggested', 'You can change it any time under More › Language.'],
    de: ['empfohlen', 'Du kannst sie jederzeit unter Mehr › Sprache ändern.'],
    ru: ['рекомендуем', 'Сменить можно в любой момент: Ещё › Язык.'],
    zh: ['推荐', '之后可随时在 更多 › 语言 中更改。'],
    ja: ['おすすめ', 'あとからいつでも その他 › 言語 で変更できます。'],
    ko: ['추천', '나중에 언제든지 더보기 › 언어에서 바꿀 수 있습니다.']
  };
  const askFirst = () => {
    const box = document.getElementById('langFirst');
    if (!box) return;
    const sug = detect();
    const note = document.getElementById('lfNote');
    const showNote = (c) => { if (note) note.textContent = NOTE[c][1]; };
    let first = null;
    for (const b of box.querySelectorAll('[data-lang]')) {
      const c = b.dataset.lang;
      if (c === sug) { b.classList.add('suggested'); b.querySelector('small').textContent = NOTE[c][0]; first = b; }
      b.addEventListener('mouseenter', () => showNote(c));
      b.addEventListener('focus', () => showNote(c));
      b.addEventListener('click', () => choose(c));
    }
    const choose = (c) => {
      box.hidden = true;
      document.removeEventListener('keydown', onKey, true);
      try { chrome.storage.local.set({ lang: c }); } catch (_) { /* ignore */ }
      setLang(c);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); choose('auto'); } };
    document.addEventListener('keydown', onKey, true);
    showNote(sug);
    box.hidden = false;
    (first || box.querySelector('[data-lang]')).focus();
  };
  try {
    chrome.storage.local.get('lang').then(({ lang: saved }) => {
      if (!saved) askFirst();
      else if (saved !== pref) setLang(saved);
    }).catch(() => {});
  } catch (_) { /* ignore */ }
})();
