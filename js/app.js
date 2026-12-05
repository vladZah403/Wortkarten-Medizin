/* Wortkarten Medizin: the app (screens, sessions, storage). Plain JS, no libraries.
   Built on the Wortkarten engine (cards, spaced repetition, recordings, offline); adds the medical
   modes: picture → word, situation → phrase, term ↔ plain words and the pain scale. */
(function () {
  'use strict';

  var SRS = window.SRS, DATA = window.WK_DATA, BODY = window.WK_BODY || null;
  var IMAGES = DATA.IMAGES || {};
  var VERSION = '1.1.0';
  var KEY = 'wortkarten-medizin.v1';
  var DEFAULTS = { newPerDay: 8, reviewLimit: 100, autoSpeak: false, level: 'all', direction: 'de-ru', showAT: true, theme: 'light' };
  var TOPIC = {};
  DATA.TOPICS.forEach(function (t) { TOPIC[t.id] = t; });
  var DISCLAIMER = 'Тренажёр языка, не медицинский справочник';

  // ---------------------------------------------------------------- storage

  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
    normalize();
  }
  /** Stored data can be old, damaged or come from someone else's backup: keep only values of the
      expected kind, so nothing from it can end up in the page as markup. */
  function normalize() {
    if (!isObj(S)) S = {};
    S.version = 1;
    S.progress = cleanMap(S.progress, cleanProgress);
    S.custom = (Array.isArray(S.custom) ? S.custom : []).map(cleanCustom).filter(Boolean);
    S.edits = cleanMap(S.edits, function (e, id) { return BASE[id] && isObj(e) ? cleanCard(e, true) : null; });
    S.history = (Array.isArray(S.history) ? S.history : []).map(cleanDay).filter(Boolean);
    S.favs = cleanMap(S.favs, function (v) { return v ? 1 : null; });
    S.settings = cleanSettings(S.settings);
    S.created = day(S.created) || today();
  }

  var DATE_RE = /^\d{4}-\d\d-\d\d$/, ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function num(x, d, lo, hi) { return typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; }
  function day(x) { return typeof x === 'string' && DATE_RE.test(x) ? x : null; }
  function cleanMap(obj, fn) {
    var out = {};
    if (isObj(obj)) Object.keys(obj).forEach(function (k) { var v = ID_RE.test(k) ? fn(obj[k], k) : null; if (v != null) out[k] = v; });
    return out;
  }
  function cleanProgress(p) {
    if (!isObj(p)) return null;
    var q = SRS.fresh();
    q.ease = num(p.ease, q.ease, 1.3, 10);
    q.interval = num(p.interval, 0, 0, 3650);
    q.reps = num(p.reps, 0, 0, 1e6);
    q.lapses = num(p.lapses, 0, 0, 1e6);
    q.articleErrors = num(p.articleErrors, 0, 0, 1e6);
    q.due = day(p.due);
    q.lastSeen = day(p.lastSeen);
    if (q.lastSeen && !q.due) q.due = q.lastSeen; // a studied card without a date: due now, not never
    if (p.hidden) q.hidden = true;
    return q;
  }
  /** The fields of an own card or of an edit: text as text, the rest from the known values. */
  function cleanCard(c, isEdit) {
    var w = {};
    FIELDS.forEach(function (k) { if (c[k] != null && typeof c[k] !== 'object') w[k] = String(c[k]); });
    var fix = function (k, ok, dflt) { if (k in w && !ok(w[k])) { if (isEdit) delete w[k]; else w[k] = dflt; } };
    fix('article', function (a) { return /^(der|die|das)?$/.test(a); }, '');
    fix('topic', function (t) { return !!TOPIC[t]; }, DATA.TOPICS[0].id);
    fix('pos', function (p) { return !!POS[p]; }, w.article ? 'noun' : 'phrase');
    fix('level', function (l) { return LEVEL_ORDER.indexOf(l) >= 0; }, 'B1');
    return w;
  }
  function cleanCustom(c) {
    if (!isObj(c) || typeof c.id !== 'string' || !ID_RE.test(c.id) || BASE[c.id]) return null;
    var w = cleanCard(c, false);
    if (!w.de || !w.ru) return null;
    if (!w.topic) w.topic = DATA.TOPICS[0].id;
    if (!w.pos) w.pos = w.article ? 'noun' : 'phrase';
    if (!w.level) w.level = 'B1';
    w.id = c.id;
    ['added', 'from', 'now'].forEach(function (k) { if (day(c[k])) w[k] = c[k]; });
    return w;
  }
  var DAY_NUMS = ['reviewed', 'correct', 'new', 'minutes', 'listen', 'artTotal', 'artCorrect', 'artErrors', 'revDone', 'tests'];
  function cleanDay(h) {
    if (!isObj(h) || !day(h.date)) return null;
    var r = { date: h.date };
    DAY_NUMS.forEach(function (k) { if (k in h) r[k] = num(h[k], 0, 0, 1e6); });
    ['reviewed', 'correct', 'new', 'minutes'].forEach(function (k) { if (!(k in r)) r[k] = 0; });
    return r;
  }
  function cleanSettings(s) {
    s = isObj(s) ? s : {};
    var one = function (v, list, d) { return list.indexOf(v) >= 0 ? v : d; };
    var out = {
      newPerDay: Math.round(num(s.newPerDay, DEFAULTS.newPerDay, 0, 40)),
      reviewLimit: Math.round(num(s.reviewLimit, DEFAULTS.reviewLimit, 25, 500)),
      autoSpeak: typeof s.autoSpeak === 'boolean' ? s.autoSpeak : DEFAULTS.autoSpeak,
      showAT: typeof s.showAT === 'boolean' ? s.showAT : DEFAULTS.showAT,
      level: one(s.level, ['all'].concat(LEVEL_ORDER), DEFAULTS.level),
      direction: one(s.direction, ['de-ru', 'ru-de', 'mix'], DEFAULTS.direction),
      theme: one(s.theme, ['light', 'dark', 'system'], DEFAULTS.theme),
      // decks switched off: { deckId: true }
      off: {}
    };
    if (isObj(s.off)) Object.keys(s.off).forEach(function (k) { if (TOPIC[k] && s.off[k]) out.off[k] = true; });
    if (day(s.lastBackup)) out.lastBackup = s.lastBackup;
    if (s.hideInstall === true) out.hideInstall = true;
    return out;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Не удалось сохранить прогресс: память браузера заполнена'); }
  }

  // ---------------------------------------------------------------- words

  var WORDS = [], BY = {}, BASE = {};
  var LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  var LEVELS = LEVEL_ORDER.filter(function (l) { return DATA.WORDS.some(function (w) { return w.level === l; }); });
  var LEVEL_SPAN = LEVELS.length > 2 ? LEVELS[0] + '–' + LEVELS[LEVELS.length - 1] : LEVELS.join('–');
  DATA.WORDS.forEach(function (w) {
    BASE[w.id] = w;
    // a spot on the body diagram knows its view (front, back, face)
    if (w.zone) { if (BODY && BODY.zones[w.zone]) w.view = BODY.zones[w.zone].view; else delete w.zone; }
  });
  // the pain scale: patient answers for the numbers (scale=7-8) and the kinds of pain (pain=1)
  var PAIN = DATA.WORDS.filter(function (w) { return w.scale; });
  var PAIN_KINDS = DATA.WORDS.filter(function (w) { return w.pain; });
  // numbers by ear: recorded values, not cards (no schedule)
  var NUMS = {};
  (DATA.NUMBERS || []).forEach(function (n) { n.article = ''; n.rec = true; NUMS[n.id] = n; });
  // dialogues: the patient's lines are recorded (d_<dialogue>_<n>), your turns are situation cards
  var DLG = {}, PLINE = {};
  (DATA.DIALOGS || []).forEach(function (d) {
    DLG[d.id] = d;
    d.steps.forEach(function (s) { s.before.forEach(addLine); });
    d.after.forEach(addLine);
  });
  function addLine(p) { p.article = ''; p.rec = true; PLINE[p.id] = p; }
  // Pflegebericht: a report read aloud (r_<id>) and its gaps (for the list of mistakes)
  var REP = {}, RGAP = {};
  (DATA.REPORTS || []).forEach(function (r) {
    REP[r.id] = r;
    addLine(r.audio = { id: 'r_' + r.id, de: r.full, ru: r.textRu });
    r.gaps.forEach(function (g, k) { RGAP['r_' + r.id + '_' + k] = { id: 'r_' + r.id + '_' + k, de: g[0], article: '', ru: r.de }; });
  });
  /** A card, a numbers task or a patient's line by id. */
  function item(id) { return BY[id] || NUMS[id] || PLINE[id] || RGAP[id]; }
  function rebuild() {
    WORDS = DATA.WORDS.map(function (w) { return Object.assign({}, w, S.edits[w.id] || {}); })
      .concat(S.custom.map(function (c) { return Object.assign({ custom: true }, c); }));
    BY = {};
    WORDS.forEach(function (w) { BY[w.id] = w; });
  }
  /** A card of a deck that is switched on: a switched-off deck stays out of lessons and tests. */
  function active(w) { return !S.settings.off[w.topic]; }

  // ---------------------------------------------------------------- helpers

  function today() { return SRS.dayKey(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  function artClass(w) { return w.plOnly ? 'pl' : /^(der|die|das)$/.test(w.article) ? w.article : ''; }
  function deHtml(w) {
    return (w.article ? '<b class="' + artClass(w) + '">' + esc(w.article) + '</b> ' : '') + esc(w.de);
  }
  function fullDe(w) { return (w.article ? w.article + ' ' : '') + w.de; }
  function atHtml(at) {
    var m = /^(der|die|das) (.+)$/.exec(at);
    return m ? '<b class="' + m[1] + '">' + m[1] + '</b> ' + esc(m[2]) : esc(at);
  }
  function dayRec() {
    var d = today(), h = S.history;
    for (var i = h.length - 1; i >= 0; i--) if (h[i].date === d) return h[i];
    var r = { date: d, reviewed: 0, correct: 0, new: 0, minutes: 0 };
    h.push(r);
    h.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return r;
  }
  function peekDay(d) {
    for (var i = S.history.length - 1; i >= 0; i--) if (S.history[i].date === d) return S.history[i];
    return null;
  }

  var toastTimer;
  function toast(text) {
    var t = document.getElementById('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // ---------------------------------------------------------------- icons

  function svg(size, body, sw) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  var I = {
    close: svg(18, '<path d="M6 6l12 12M18 6L6 18"/>', 2.2),
    speaker: svg(24, '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
    speakerSm: svg(20, '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
    flame: '<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.9 3.2 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.2-4.1 2.4-5.2.1 2.2 1.1 3.4 2.3 3.6-.4-3.5-.6-6.3.8-9.4z" fill="#F97316"/><path d="M12 12.5c.5 1.6 2.7 2.6 2.7 5a2.7 2.7 0 0 1-5.4 0c0-1.3.7-2.2 1.3-2.8.1.9.6 1.4 1.1 1.5-.2-1.4-.1-2.5.3-3.7z" fill="#FDBA74"/></svg>',
    cards: svg(22, '<rect x="3" y="6" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/>'),
    home: svg(24, '<path class="fill-on" d="M3 10.5l9-7 9 7V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
    book: svg(24, '<path class="fill-on" d="M2.5 5.5c3-1.6 6.2-1.6 9.5.6 3.3-2.2 6.5-2.2 9.5-.6v13.4c-3-1.6-6.2-1.6-9.5.6-3.3-2.2-6.5-2.2-9.5-.6z"/><path d="M12 6.1v13.4"/>'),
    cap: svg(24, '<path class="fill-on" d="M2 9.5L12 4.5l10 5-10 5z"/><path d="M6 11.5v4.5c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.5M22 9.5v5"/>'),
    stats: svg(24, '<path d="M5 20V12M12 20V5M19 20v-8"/>', 2.6),
    back: svg(22, '<path d="M15 5l-7 7 7 7"/>', 2.4),
    chevron: svg(18, '<path d="M9 5l7 7-7 7"/>', 2.2),
    arrow: svg(16, '<path d="M5 12h14M13 6l6 6-6 6"/>', 2.2),
    plus: svg(20, '<path d="M12 5v14M5 12h14"/>', 2.4),
    search: svg(18, '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    gear: svg(22, '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.6"/><path d="M12 2.6v2.8M12 18.6v2.8M2.6 12h2.8M18.6 12h2.8M5.4 5.4l2 2M16.6 16.6l2 2M5.4 18.6l2-2M16.6 7.4l2-2"/>'),
    check: svg(14, '<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3),
    headphones: svg(22, '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z"/>'),
    test: svg(22, '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.5 12.5l2.2 2.2 4.8-4.8"/>'),
    pencil: svg(22, '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16z"/><path d="M14 6l4 4"/>'),
    gapIco: svg(22, '<path d="M3 7h7M14 7h7M3 12h4M17 12h4M3 17h10"/><rect x="8.5" y="10" width="7" height="4" rx="1"/>'),
    articles: svg(22, '<path d="M3.5 19l4.5-13 4.5 13M5.2 14.5h5.6"/><path d="M15 12.8c.6-.9 1.6-1.3 2.7-1.3 1.8 0 2.8 1 2.8 2.8V19M20.5 15.9c-.7-.3-1.5-.4-2.3-.4-1.6 0-2.7.7-2.7 1.9 0 1 .8 1.6 1.9 1.6 1.3 0 2.4-.6 3.1-1.8"/>'),
    refresh: svg(14, '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', 2.4),
    play: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2z" fill="currentColor"/></svg>',
    clock: svg(18, '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    bookmark: svg(22, '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>'),
    rotate: svg(20, '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>'),
    alert: svg(22, '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.3v.2"/>'),
    cross: svg(24, '<path d="M12 5v14M5 12h14"/>', 2.8),
    body: svg(22, '<circle cx="12" cy="4.5" r="2.5"/><path d="M6 9h12M12 9v6M9 21l3-6 3 6"/>'),
    chat: svg(22, '<path d="M4 5h16v11H9l-5 4z"/>'),
    phrase: svg(22, '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
    swap: svg(22, '<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
    dialog: svg(22, '<path d="M3 4.5h12v8.5H7.5L3 16z"/><path d="M9 16.5v.5h7.5L21 20.5V9h-3"/>'),
    report: svg(22, '<path d="M6 3.5h9l4 4V20a.5.5 0 0 1-.5.5h-12.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14.5 3.5V8H19M8.5 12h7M8.5 15.5h3"/><rect x="12.5" y="14" width="3.5" height="3" rx=".6"/>'),
    numbers: svg(22, '<path d="M4 9h16M4 15h16M10 4L8 20M16 4l-2 16"/>'),
    backspace: svg(26, '<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>'),
    pain: svg(22, '<path d="M3 18h18M5 18v-3M9 18v-6M13 18V9M17 18V6"/>'),
    info: svg(18, '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.2"/>', 2.2)
  };

  // pictures for the cards: one line icon per deck, on a soft circle of the deck's colour
  var TOPIC_ART = {
    koerper: ['#0F766E', '<circle cx="12" cy="4.5" r="2.5"/><path d="M7 9.5c3.3-1.3 6.7-1.3 10 0M12 9v6.5M8.5 21l3.5-5.5 3.5 5.5M7 9.5L5 15M17 9.5l2 5.5"/>'],
    symptome: ['#E11D48', '<path d="M14 3.5v10.3a4 4 0 1 1-4 0V3.5a2 2 0 0 1 4 0z"/><path d="M12 17.5V9"/>'],
    anamnese: ['#2563EB', '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/>'],
    untersuchung: ['#7C3AED', '<path d="M6 3v6a4 4 0 0 0 8 0V3M6 3H4.5M14 3h1.5M10 13v2.5a5 5 0 0 0 10 0V13"/><circle cx="20" cy="11" r="2"/>'],
    vitalwerte: ['#DC2626', '<path d="M12 20s-7.5-4.4-8.6-9.5C2.7 7.3 4.8 4.5 7.8 4.5c1.9 0 3.2 1 4.2 2.4 1-1.4 2.3-2.4 4.2-2.4 3 0 5.1 2.8 4.4 6-1.1 5.1-8.6 9.5-8.6 9.5z"/><path d="M6.5 12h2.5l1.5-2.5 2.5 5 1.5-2.5h3"/>'],
    medikamente: ['#D97706', '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.6 9.5l4.8 5"/>'],
    pflege: ['#0891B2', '<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>'],
    station: ['#475569', '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'],
    notfall: ['#EF4444', '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.3v.2"/>'],
    fachsprache: ['#4F46E5', '<path d="M4 8h14l-3-3M20 16H6l3 3"/>'],
    oesterreich: ['#C8102E', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10.3h18M3 13.7h18"/>'],
    anatomie: ['#B45309', '<path d="M12 3.5v8.5"/><path d="M12 12c-1.3 0-2.3 1-3.2 2.6C7.6 16.9 6.3 19 4.7 19 3.6 19 3 18 3 16.2 3 11.6 4.8 7.4 7.2 6.2c1.4-.7 2.4.2 2.4 1.8v4.2"/><path d="M12 12c1.3 0 2.3 1 3.2 2.6 1.2 2.3 2.5 4.4 4.1 4.4 1.1 0 1.7-1 1.7-2.8 0-4.6-1.8-8.8-4.2-10-1.4-.7-2.4.2-2.4 1.8v4.2"/>'],
    krankheiten: ['#9333EA', '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4"/><path d="M8 13h2l1.3-2.8 1.8 5 1.2-2.2H16"/>'],
    eingriffe: ['#0369A1', '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M6 11h3l1.5-3 3 6 1.5-3h3M9 20.5h6M12 16.5v4"/>'],
    umgangssprache: ['#DB2777', '<path d="M4 5h16v11H9l-5 4z"/><path d="M9 9v2.5M12.5 9v2.5"/>'],
    abkuerzungen: ['#0D9488', '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 15l2-6 2 6M7.6 13.2h2.8M14 9h2.2a1.5 1.5 0 0 1 0 3H14zM14 12h2.6a1.5 1.5 0 0 1 0 3H14z"/>']
  };
  function topicArt(topic, size) {
    var t = TOPIC_ART[topic] || ['#64748B', '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 10h8M8 14h5"/>'];
    return '<div class="topic-art" style="background:' + t[0] + '22;color:' + t[0] + '"' + (size ? ' data-size="' + size + '"' : '') + '>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t[1] + '</svg></div>';
  }
  /** A small round deck icon for lists. */
  function deckIco(topic) {
    var t = TOPIC_ART[topic] || ['#64748B', ''];
    return '<span class="deck-ico" style="background:' + t[0] + '1F;color:' + t[0] + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t[1] + '</svg></span>';
  }

  /** The picture of a card: its illustration, its spot on the body diagram, or the deck icon. */
  function cardArt(w) {
    if (w.img) return '<div class="pic"><img src="img/' + esc(w.img) + '.webp" alt=""></div>';
    if (w.zone && BODY) return '<div class="mini-body">' + BODY.svg(w.view || 'front', w.zone) + '</div>';
    return topicArt(w.topic);
  }

  /** The home card: a heart with a pulse line. */
  var HERO_ART = '<svg class="hero-art" viewBox="0 0 240 160" aria-hidden="true">' +
    '<circle class="s" cx="176" cy="58" r="44"/>' +
    '<path class="b" d="M176 104s-34-19.5-39-42.5c-3.2-14.6 6.2-27.5 19.8-27.5 8.6 0 14.6 4.5 19.2 11 4.6-6.5 10.6-11 19.2-11 13.6 0 23 12.9 19.8 27.5-5 23-39 42.5-39 42.5z"/>' +
    '<path class="l" d="M0 130h86l9-20 12 38 15-62 13 54 9-10h96"/>' +
    '<path class="c" d="M0 156h240v4H0z"/>' +
    '</svg>';

  // ---------------------------------------------------------------- speech

  var Speech = {
    voice: null,
    init: function () {
      if (!('speechSynthesis' in window)) return;
      var pick = function () {
        var score = function (v) {
          var s = /^de[-_]AT/i.test(v.lang) ? 10 : /^de[-_]DE/i.test(v.lang) ? 5 : 0;
          if (/enhanced|premium|erweitert|verbessert/i.test(v.name)) s += 3;
          return s;
        };
        var list = speechSynthesis.getVoices().filter(function (v) { return /^de([-_]|$)/i.test(v.lang); });
        list.sort(function (a, b) { return score(b) - score(a); });
        Speech.voice = list[0] || null;
      };
      pick();
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pick);
      else speechSynthesis.onvoiceschanged = pick;
    },
    say: function (text) {
      if (Speech.src) { try { Speech.src.stop(); } catch (e) { /* already ended */ } Speech.src = null; }
      if (!text || !('speechSynthesis' in window)) return;
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = Speech.voice ? Speech.voice.lang : 'de-DE';
        if (Speech.voice) u.voice = Speech.voice;
        u.rate = 0.9;
        speechSynthesis.speak(u);
      } catch (e) { /* no voice: stay silent */ }
    },

    // Cards are recorded with a neural voice: audio/<id>.mp3 (the word or phrase), <id>.ex.mp3 (the
    // example), <id>.al.mp3 and <id>.alex.mp3 (a term's plain word and its patient sentence).
    // Own or edited cards, and a recording that cannot be loaded, use the phone's voice.
    ctx: null, src: null, seq: 0, buffers: {},
    text: function (w, part) {
      return part === 'ex' ? w.exDe : part === 'al' ? w.alltag : part === 'alex' ? w.alEx : fullDe(w);
    },
    play: function (w, part) {
      if (!w) return;
      var text = Speech.text(w, part), base = BASE[w.id];
      var recorded = (w.rec && !part) || (base && !w.custom && Speech.text(base, part) === text);
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!text) return;
      if (!recorded || !AC || !window.fetch) return Speech.say(text);
      Speech.stop();
      try {
        // iOS 17+: play even with the silent switch on, like a video does
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
        if (!Speech.ctx) Speech.ctx = new AC();
        if (Speech.ctx.state !== 'running') Speech.ctx.resume(); // inside the tap, so iOS allows it
      } catch (e) { return Speech.say(text); }
      var token = ++Speech.seq, url = 'audio/' + w.id + (part ? '.' + part : '') + '.mp3';
      Speech.load(url).then(function (buf) {
        if (token !== Speech.seq) return;
        var src = Speech.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(Speech.ctx.destination);
        src.start(0);
        Speech.src = src;
      }).catch(function () { if (token === Speech.seq) Speech.say(text); });
    },
    // decoded sound takes ~200 KB a second, so only the last recordings stay in memory
    // (a long session would otherwise grow to 100+ MB and iOS may reload the page)
    order: [], KEEP: 24,
    load: function (url) {
      if (Speech.buffers[url]) return Promise.resolve(Speech.buffers[url]);
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      }).then(function (data) {
        return new Promise(function (ok, fail) { Speech.ctx.decodeAudioData(data, ok, fail); }); // callback form: older Safari
      }).then(function (buf) {
        if (!Speech.buffers[url]) Speech.order.push(url);
        Speech.buffers[url] = buf;
        while (Speech.order.length > Speech.KEEP) delete Speech.buffers[Speech.order.shift()];
        return buf;
      });
    },
    stop: function () {
      Speech.seq++;
      if (Speech.src) { try { Speech.src.stop(); } catch (e) { /* already ended */ } Speech.src = null; }
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    },
    /** Puts the recordings of a session into the offline cache while online. */
    prefetch: function (ids) {
      if (!window.fetch || navigator.onLine === false) return;
      var urls = [];
      ids.forEach(function (id) {
        var b = BASE[id];
        if (NUMS[id] || PLINE[id]) urls.push('audio/' + id + '.mp3');
        if (!b) return;
        urls.push('audio/' + id + '.mp3');
        if (b.exDe) urls.push('audio/' + id + '.ex.mp3');
        if (b.alltag) urls.push('audio/' + id + '.al.mp3');
        if (b.alEx) urls.push('audio/' + id + '.alex.mp3');
      });
      (function nextUrl() {
        var u = urls.shift();
        if (u) fetch(u).then(function (r) { return r.blob(); }).catch(function () {}).then(nextUrl);
      })();
    }
  };

  // ---------------------------------------------------------------- theme

  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var t = S.settings.theme, dark = t === 'dark' || (t === 'system' && darkQuery && darkQuery.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0C0E12' : '#F3F4F7');
  }

  // ---------------------------------------------------------------- state

  var ui = { tab: 'today', pages: [], dict: { q: '', topic: '', filter: '' }, stats: { period: 'week' }, phr: { q: '', group: '' } };
  var sess = null;

  function queue(words) {
    var d = today(), rec = peekDay(d) || {};
    return SRS.buildQueue((words || WORDS).filter(active), S.progress, {
      today: d,
      newPerDay: S.settings.newPerDay,
      reviewLimit: Math.max(0, S.settings.reviewLimit - (rec.revDone || 0)),
      newDoneToday: rec.new || 0,
      level: S.settings.level
    });
  }

  /** New words come from the chosen level; studied and own words from any. */
  function inLevel(w) {
    var l = S.settings.level, p = S.progress[w.id];
    return !l || l === 'all' || w.level === l || w.custom || !!(p && p.lastSeen);
  }

  // ---------------------------------------------------------------- rendering

  var app = document.getElementById('app');

  var lastKey = '';
  function render() {
    var key = sess ? 'sess' : ui.pages.length ? 'page:' + ui.pages.length + topPage().name : 'tab:' + ui.tab;
    var keep = {};
    if (key === lastKey) {
      ['scroll', 'chips1', 'chips2'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) keep[id] = [el.scrollTop, el.scrollLeft];
      });
    }
    app.innerHTML = sess ? sessionScreen() : ui.pages.length ? pageScreen() : tabScreen();
    Object.keys(keep).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.scrollTop = keep[id][0]; el.scrollLeft = keep[id][1]; }
    });
    lastKey = key;
    fitText();
  }

  /** Shrinks big German words until they fit on one line (down to a limit), then lets them wrap. */
  function fitText() {
    var els = app.querySelectorAll('[data-fit]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], min = +el.getAttribute('data-fit') || 28;
      el.style.fontSize = '';
      el.style.whiteSpace = 'nowrap';
      var size = parseFloat(getComputedStyle(el).fontSize);
      var par = el.parentNode, ps = getComputedStyle(par);
      var box = par.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) - 4;
      if (ps.display === 'flex' && ps.flexDirection === 'row') { // a word next to its speaker button
        for (var c = 0; c < par.children.length; c++) {
          if (par.children[c] !== el) box -= par.children[c].offsetWidth + (parseFloat(ps.columnGap) || 0);
        }
      }
      while (el.scrollWidth > box && size > min) {
        size -= 2;
        el.style.fontSize = size + 'px';
      }
      el.style.whiteSpace = '';
    }
  }

  function tabScreen() {
    var body = { today: todayView, dict: dictView, train: trainView, stats: statsView }[ui.tab]();
    return '<div class="screen"><div class="scroll" id="scroll">' + body + '</div>' + tabsHtml() + '</div>';
  }

  function tabsHtml() {
    var tabs = [['today', I.home, 'Главная'], ['dict', I.book, 'Карточки'], ['train', I.cap, 'Тренировка'], ['stats', I.stats, 'Статистика']];
    return '<nav class="tabs">' + tabs.map(function (t) {
      return '<button class="tab' + (ui.tab === t[0] ? ' on' : '') + '" data-act="tab" data-arg="' + t[0] + '"' + (ui.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + t[2] + '</button>';
    }).join('') + '</nav>';
  }

  function greeting() {
    var h = new Date().getHours();
    return h >= 5 && h < 11 ? 'Guten Morgen!' : h >= 11 && h < 18 ? 'Guten Tag!' : 'Guten Abend!';
  }

  /** Studied words: seen at least once and not hidden. */
  function studiedCount(list) {
    var n = 0;
    list.forEach(function (w) { var p = S.progress[w.id]; if (p && p.lastSeen) n++; });
    return n;
  }

  var WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  function weekHtml(d) {
    var dow = (SRS.toDate(d).getDay() + 6) % 7, monday = SRS.addDays(d, -dow), out = '';
    for (var i = 0; i < 7; i++) {
      var key = SRS.addDays(monday, i), rec = peekDay(key), on = rec && rec.reviewed > 0;
      out += '<div><span>' + WEEKDAYS[(i + 1) % 7] + '</span><i class="' + (on ? 'on' : '') + (key === d ? ' today' : '') + '">' + (on ? I.check : '') + '</i></div>';
    }
    return '<div class="week" aria-label="Эта неделя">' + out + '</div>';
  }

  /** Cards of a kind among the decks that are on: zone/img pictures, situations, terms, pain answers. */
  function has(test) { return WORDS.some(function (w) { return active(w) && test(w); }); }
  function isPic(w) { return !w.custom && (!!w.img || (!!w.zone && !!BODY)); }
  function isSituation(w) { return w.type === 'situation' && !!w.wrong; }
  function isTerm(w) { return w.type === 'term' && !!w.alltag; }

  function todayView() {
    var d = today(), q = queue(), vis = visibleWords();
    var nRev = q.reviews.length, nNew = q.news.length;
    var mins = Math.max(1, Math.round((nRev * 15 + nNew * 30) / 60));
    var streak = SRS.streak(S.history, d);
    var studied = studiedCount(vis), pct = vis.length ? Math.round(studied / vis.length * 100) : 0;
    var lvl = S.settings.level && S.settings.level !== 'all' ? S.settings.level : '';
    var task = [];
    if (nRev) task.push('повторите ' + nRev + ' ' + plural(nRev, 'карточку', 'карточки', 'карточек'));
    if (nNew) task.push('выучите ' + nNew + ' ' + plural(nNew, 'новую', 'новые', 'новых'));
    var hero = nRev + nNew > 0
      ? '<div class="hero-title">На сегодня</div>' +
        '<div class="hero-text">' + task.join(' и ').replace(/^./, function (c) { return c.toUpperCase(); }) + '</div>' +
        '<div class="hero-actions"><button class="btn btn-primary btn-pill" data-act="start-cards">' + I.play + 'Начать занятие</button>' +
          '<span class="time-chip">' + I.clock + '≈ ' + mins + ' мин</span></div>'
      : '<div class="hero-title">Всё повторено!</div>' +
        '<div class="hero-text">Следующие повторения — завтра после 04:00. Можно потренироваться или взять ещё карточек.</div>' +
        '<div class="hero-actions"><button class="btn btn-primary btn-pill" data-act="more-new">' + I.plus + 'Ещё 5 новых карточек</button></div>';
    var tiles = [];
    tiles.push(quickTile('open-phrases', '', 'cyan', I.phrase, 'Разговорник', 'Фраза крупно'));
    if (has(isPic)) tiles.push(quickTile('open-body', '', 'teal', I.body, 'Схема тела', 'Картинка → слово'));
    if (has(isSituation)) tiles.push(quickTile('start-situation', '', 'blue', I.chat, 'Ситуация', 'Что сказать пациенту'));
    if ((DATA.DIALOGS || []).length) tiles.push(quickTile('open-dialogs', '', 'pink', I.dialog, 'Диалоги', 'Разговор по шагам'));
    if (has(isTerm)) tiles.push(quickTile('start-term', '', 'indigo', I.swap, 'Термины', 'Врач ↔ пациент'));
    if (PAIN.length) tiles.push(quickTile('open-pain', '', 'red', I.pain, 'Шкала боли', '0–10 и вид боли'));
    tiles.push(quickTile('start-numbers', '', 'orange', I.numbers, 'Цифры на слух', 'Давление, время'));
    if ((DATA.REPORTS || []).length) tiles.push(quickTile('open-reports', '', 'slate', I.report, 'Pflegebericht', 'Отчёт с пропусками'));
    tiles.push(quickTile('start-listen', '', 'purple', I.headphones, 'Аудирование', 'Слушайте'));
    tiles.push(quickTile('start-quiz', 'ru-de', 'green', I.test, 'Тест', '10 вопросов'));
    if (tiles.length % 2) tiles.push(quickTile('start-articles', '', 'orange', I.articles, 'Артикли', 'der die das'));
    return '<div class="head"><div class="head-left"><img class="logo" src="icons/icon.svg" alt="">' +
        '<div><div class="brand">Medizin</div><div class="tagline">Немецкий для работы в Pflege · <span style="white-space:nowrap">' + LEVEL_SPAN + '</span></div></div></div>' +
        '<button class="icon-btn" data-act="open-settings" aria-label="Настройки">' + I.gear + '</button></div>' +
      '<div class="greet" lang="de">' + greeting() + '</div>' +
      '<p>' + (studied ? 'Продолжим? Пациенты ждут.' : 'Начнём учить язык для работы?') + '</p>' +
      '<div class="hero rise">' + HERO_ART +
        '<button class="lvl" data-act="open-settings">' + (lvl ? '<b>' + esc(lvl) + '</b>Ваш уровень' : '<b>' + LEVEL_SPAN + '</b>Все уровни') + I.chevron + '</button>' +
        hero + '</div>' +
      '<button class="panel prog" data-act="tab" data-arg="stats" style="text-align:left;width:100%">' +
        '<div><div class="small muted" style="font-size:15px;color:var(--ink);font-weight:600">Ваш прогресс</div>' +
          '<div class="prog-pct">' + pct + '<small>%</small></div></div>' +
        '<div class="prog-side" style="grid-row:span 2">' + '<b>' + I.flame + streak + '</b><span class="small muted">' + plural(streak, 'день', 'дня', 'дней') + ' подряд</span></div>' +
        '<div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '<div class="small muted" style="margin-top:6px">Изучено ' + studied + ' из ' + vis.length + ' ' + plural(vis.length, 'карточки', 'карточек', 'карточек') + '</div></div>' +
        '<div style="grid-column:1 / -1">' + weekHtml(d) + '</div></button>' +
      '<div class="sec-head"><h2>Режимы</h2><button data-act="tab" data-arg="train">Все режимы ' + I.arrow + '</button></div>' +
      '<div class="quick">' + tiles.join('') + '</div>' +
      '<div class="sec-head"><h2>Наборы</h2><button data-act="tab" data-arg="dict">Все карточки ' + I.arrow + '</button></div>' +
      decksHtml() +
      backupReminder(d) + installHint() +
      '<div class="note" style="text-align:center">' + DISCLAIMER + '</div>';
  }

  /** Decks with progress: studied of all cards; a switched-off deck is marked. */
  function decksHtml() {
    return '<div class="list">' + DATA.TOPICS.map(function (t) {
      var cards = WORDS.filter(function (w) { return w.topic === t.id; });
      var n = studiedCount(cards), off = !!S.settings.off[t.id], pct = cards.length ? Math.round(n / cards.length * 100) : 0;
      return '<button class="row deck-row' + (off ? ' off' : '') + '" data-act="open-deck" data-arg="' + t.id + '">' + deckIco(t.id) +
        '<span class="row-main"><span class="row-de" lang="de" style="display:block">' + esc(t.de) + '</span>' +
          '<span class="row-ru" style="display:block">' + esc(t.ru) + '</span>' +
          '<span class="bar thin" style="display:block;margin-top:7px"><i style="width:' + pct + '%"></i></span></span>' +
        '<span class="row-st">' + (off ? 'выкл.' : n + ' / ' + cards.length) + '</span>' + I.chevron + '</button>';
    }).join('') + '</div>';
  }

  function quickTile(act, arg, color, icon, title, sub) {
    return '<button class="q-tile" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' +
      '<span class="ico ' + color + '">' + icon + '</span><span class="t"><b>' + title + '</b><small>' + sub + '</small></span></button>';
  }

  function statusPill(w) {
    var p = S.progress[w.id], st = SRS.status(p);
    if (st === 'learned') return '<span class="pill ok">' + I.check + 'Изучено</span>';
    if (SRS.isDue(p, today())) return '<span class="pill due">' + I.refresh + 'Повторить</span>';
    if (st === 'learning') return '<span class="pill learn">Учится</span>';
    return '<span class="pill new">Новое</span>';
  }

  // ---- training modes

  function trainView() {
    var q = queue(), nRev = q.reviews.length, nNew = q.news.length;
    var vis = visibleWords();
    var hard = vis.filter(function (w) { return SRS.isHard(S.progress[w.id]); }).length;
    var favs = vis.filter(function (w) { return S.favs[w.id]; }).length;
    var row = function (act, arg, color, icon, title, sub) {
      return '<button class="mode-row" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' +
        '<span class="ico ' + color + '">' + icon + '</span><span class="t"><b>' + title + '</b><small>' + sub + '</small></span>' + I.chevron + '</button>';
    };
    var med = row('open-phrases', '', 'cyan', I.phrase, 'Разговорник', 'Фраза для пациента крупно и вслух') +
      (has(isPic) ? row('start-body', '', 'teal', I.body, 'Картинка → слово', 'Схема тела и картинки · 4 варианта') : '') +
      (has(isSituation) ? row('start-situation', '', 'blue', I.chat, 'Ситуация → фраза', 'Что сказать пациенту · 3 варианта') : '') +
      ((DATA.DIALOGS || []).length ? row('open-dialogs', '', 'pink', I.dialog, 'Диалоги', 'Разговор с пациентом по шагам · ' + DATA.DIALOGS.length + ' сценариев') : '') +
      (has(isTerm) ? row('start-term', '', 'indigo', I.swap, 'Термин ↔ простыми словами', 'Как говорят врачи и как понятно пациенту') : '') +
      (PAIN.length ? row('open-pain', '', 'red', I.pain, 'Шкала боли', 'Вопрос, ответы 0–10 и вид боли') : '') +
      (Object.keys(NUMS).length ? row('start-numbers', '', 'orange', I.numbers, 'Цифры на слух', 'Давление, пульс, время, даты · наберите цифрами') : '') +
      ((DATA.REPORTS || []).length ? row('open-reports', '', 'slate', I.report, 'Pflegebericht', 'Отчёт по смене · вставьте пропущенные слова') : '');
    return '<h1>Тренировка</h1>' +
      '<p class="muted" style="margin:-8px 0 0;font-size:15px">Ответы в тестах тоже двигают повторения: верно — карточка отложится, ошибка — вернётся.</p>' +
      '<div class="sec-head"><h2>Каждый день</h2></div>' +
      '<div class="modes">' +
        row('start-cards', '', 'blue', I.cards, 'Карточки', nRev + nNew
          ? (nRev ? nRev + ' на повторение' : '') + (nRev && nNew ? ' · ' : '') + (nNew ? nNew + ' ' + plural(nNew, 'новая', 'новые', 'новых') : '')
          : 'На сегодня всё — можно взять ещё карточек') +
      '</div>' +
      (med ? '<div class="sec-head"><h2>Медицина</h2></div><div class="modes">' + med + '</div>' : '') +
      '<div class="sec-head"><h2>Тесты</h2></div>' +
      '<div class="modes">' +
        row('start-quiz', 'ru-de', 'green', I.test, 'Перевод → немецкий', '10 вопросов · выберите немецкий вариант') +
        row('start-quiz', 'de-ru', 'cyan', I.test, 'Немецкий → перевод', '10 вопросов · выберите перевод') +
        row('start-write', '', 'red', I.pencil, 'Напиши слово', 'Пишете по-немецки сами, с артиклем') +
        row('start-cloze', '', 'pink', I.gapIco, 'Пропуски в примерах', 'Вставьте слово в предложение') +
        row('start-listen', '', 'purple', I.headphones, 'Аудирование', 'Слушаете и выбираете перевод') +
      '</div>' +
      '<div class="sec-head"><h2>Грамматика</h2></div>' +
      '<div class="modes">' + row('start-articles', '', 'orange', I.articles, 'Артикли', 'der, die или das — на скорость') + '</div>' +
      (hard || favs
        ? '<div class="sec-head"><h2>Свои подборки</h2></div><div class="modes">' +
          (favs ? row('start-set', 'fav', 'red', I.bookmark, 'Избранные', favs + ' ' + plural(favs, 'карточка', 'карточки', 'карточек') + ' · без влияния на повторения') : '') +
          (hard ? row('start-set', 'hard', 'slate', I.alert, 'Трудные карточки', hard + ' ' + plural(hard, 'карточка', 'карточки', 'карточек') + ' · без влияния на повторения') : '') +
          '</div>'
        : '') +
      '<div class="note" style="text-align:center">' + DISCLAIMER + '</div>';
  }

  /** iPhone Safari, not from the Home Screen: how to install (the icon keeps its own storage). */
  function installHint() {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios || navigator.standalone || S.settings.hideInstall) return '';
    return '<div class="reminder" style="align-items:flex-start">' +
      '<div style="flex:1"><div style="font-size:15px;font-weight:600">Установите на экран «Домой»</div>' +
      '<div class="small muted">В Safari: «Поделиться» → «На экран „Домой“». Дальше открывайте с иконки: так работает без интернета. Прогресс из Safari туда не переносится.</div></div>' +
      '<button class="muted" data-act="set" data-arg="hideInstall:true" aria-label="Скрыть подсказку" style="padding:2px">' + I.close + '</button></div>';
  }

  /** A quiet reminder when the last backup is more than 7 days old. */
  function backupReminder(d) {
    if (!Object.keys(S.progress).length) return '';
    var since = SRS.diffDays(S.settings.lastBackup || S.created, d);
    if (since <= 7) return '';
    return '<button class="reminder" data-act="open-backup">' +
      '<div style="flex:1"><div style="font-size:15px;font-weight:600">Сделайте резервную копию</div>' +
      '<div class="small muted">' + (S.settings.lastBackup ? 'Последняя — ' + since + ' ' + plural(since, 'день', 'дня', 'дней') + ' назад' : 'Прогресс хранится только на этом телефоне') + '</div></div>' +
      '<span class="muted">' + I.chevron + '</span></button>';
  }

  // ---------------------------------------------------------------- pages

  var STATUS = { new: 'новое', learning: 'учится', learned: 'выучено' };
  var POS = { noun: 'существительное', verb: 'глагол', adj: 'прилагательное / наречие', phrase: 'фраза' };
  var TYPE = { situation: 'фраза для пациента', term: 'термин и простое слово', phrase: 'фраза', abbr: 'сокращение', colloq: 'как говорят пациенты' };
  var FILTERS = LEVELS.map(function (l) { return [l, l]; }).concat([['new', 'Новые'], ['learning', 'Учатся'], ['learned', 'Выученные'],
    ['fav', 'Избранные'], ['hard', 'Трудные'], ['custom', 'Свои'], ['hidden', 'Скрытые']]);
  var FIELDS = ['de', 'article', 'plural', 'ru', 'exDe', 'exRu', 'at', 'topic', 'level', 'pos'];

  function shortDate(key) { return SRS.toDate(key).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); }
  function norm(s) {
    return s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/ё/g, 'е');
  }
  function topPage() { return ui.pages[ui.pages.length - 1]; }
  function openPage(p) {
    ui.pages.push(p);
    render();
    var sc = document.getElementById('scroll');
    if (sc) sc.scrollTop = 0;
  }

  function pageScreen() {
    var pg = topPage();
    if (pg.name === 'say') return sayScreen(pg);
    var body = { phrases: phrasesPage, dialogs: dialogsPage, reports: reportsPage, word: wordPage, edit: editPage, bulk: bulkPage, backup: backupPage, settings: settingsPage,
      deck: deckPage, body: bodyPage, pain: painPage }[pg.name](pg);
    return '<div class="screen"><div class="scroll" id="scroll">' + body + '</div>' + tabsHtml() + '</div>';
  }

  function pageHead(title, right) {
    return '<div class="head"><div class="head-left"><button class="icon-btn" data-act="back" aria-label="Назад">' + I.back + '</button>' +
      '<div style="font-size:20px;font-weight:700;letter-spacing:-0.3px">' + esc(title) + '</div></div>' + (right || '') + '</div>';
  }

  // ---- dictionary

  function dictWords() {
    var f = ui.dict, q = norm(f.q.trim());
    var list = WORDS.filter(function (w) {
      var p = S.progress[w.id], hidden = !!(p && p.hidden);
      if (f.filter === 'hidden' ? !hidden : hidden) return false;
      if (f.topic && w.topic !== f.topic) return false;
      if (LEVEL_ORDER.indexOf(f.filter) >= 0) { if (w.level !== f.filter) return false; }
      else if (f.filter === 'hard') { if (!SRS.isHard(p)) return false; }
      else if (f.filter === 'fav') { if (!S.favs[w.id]) return false; }
      else if (f.filter === 'custom') { if (!w.custom) return false; }
      else if (f.filter && f.filter !== 'hidden' && SRS.status(p) !== f.filter) return false;
      if (q && norm(fullDe(w) + ' ' + w.ru + ' ' + (w.at || '') + ' ' + (w.plural || '') + ' ' + (w.alltag || '')).indexOf(q) < 0) return false;
      return true;
    });
    list.sort(function (a, b) { return a.de.localeCompare(b.de, 'de'); });
    return list;
  }

  function dictView() {
    var total = visibleWords().length;
    var topics = '<button class="chip' + (!ui.dict.topic ? ' on' : '') + '" data-act="dict-topic" data-arg="">Все · ' + total + '</button>' +
      DATA.TOPICS.map(function (t) {
        return '<button class="chip' + (ui.dict.topic === t.id ? ' on' : '') + '" data-act="dict-topic" data-arg="' + t.id + '">' + esc(t.de) + '</button>';
      }).join('');
    var filters = FILTERS.map(function (f) {
      return '<button class="chip' + (ui.dict.filter === f[0] ? ' on' : '') + '" data-act="dict-filter" data-arg="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    return '<div class="head"><h1>Карточки</h1><button class="icon-btn" style="background:var(--accent);color:#fff;box-shadow:var(--btn-shadow)" data-act="add-word" aria-label="Добавить карточку">' + I.plus + '</button></div>' +
      '<label class="search"><span class="muted">' + I.search + '</span>' +
        '<input type="search" id="dict-q" data-input="dict-q" placeholder="Поиск по-немецки или по-русски" aria-label="Поиск" value="' + esc(ui.dict.q) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></label>' +
      '<div class="chips" id="chips1">' + topics + '</div>' +
      '<div class="chips" id="chips2" style="margin-top:-8px">' + filters + '</div>' +
      '<div id="dict-list">' + dictList() + '</div>';
  }

  function dictList() {
    var list = dictWords();
    if (!list.length) return '<div class="list"><div class="empty">Ничего не найдено</div></div>';
    return '<div class="small muted" style="margin:-4px 0 8px">' + list.length + ' ' + plural(list.length, 'карточка', 'карточки', 'карточек') + '</div>' +
      '<div class="list">' + list.map(function (w) { return rowHtml(w); }).join('') + '</div>';
  }

  /** A word in a list: the speaker plays it, the rest opens the word. */
  function rowHtml(w, pill) {
    var st = SRS.status(S.progress[w.id]);
    return '<div class="row"><button class="sp" data-act="say" data-arg="' + esc(w.id) + '" aria-label="Озвучить ' + esc(fullDe(w)) + '">' + I.speakerSm + '</button>' +
      '<button class="row-open" data-act="open-word" data-arg="' + esc(w.id) + '"><span class="row-main">' +
        '<span class="row-de' + (w.pos === 'phrase' ? ' ph' : '') + '" lang="de" style="display:block">' + deHtml(w) + (w.at && S.settings.showAT ? '<span class="at-badge">AT</span>' : '') + '</span>' +
        '<span class="row-ru" style="display:block">' + (w.alltag ? '<span lang="de">↔ ' + esc(w.alltag) + '</span> · ' : '') + esc(w.ru) + '</span></span>' +
        (pill ? statusPill(w) : '<span class="row-st"><span class="dot ' + st + '"></span>' + STATUS[st] + '</span>') + I.chevron + '</button></div>';
  }

  // ---- one word

  function wordPage(pg) {
    var w = BY[pg.id];
    if (!w) return pageHead('Карточка') + '<div class="panel muted">Карточка не найдена.</div>';
    var p = S.progress[w.id], st = SRS.status(p), d = today(), hidden = !!(p && p.hidden);
    var rows = [
      ['Набор', TOPIC[w.topic] ? TOPIC[w.topic].ru : w.topic],
      ['Уровень', w.level],
      ['Вид', TYPE[w.type] || POS[w.pos] || w.pos],
      ['Статус', '<span class="dot ' + st + '" style="display:inline-block;margin-right:6px"></span>' + STATUS[st] + (hidden ? ' · скрыто' : '')]
    ];
    if (w.situation) rows.push(['Ситуация', '<span lang="de">' + esc(w.situation) + '</span>' + (w.situationRu ? '<div class="small muted" style="margin-top:4px">' + esc(w.situationRu) + '</div>' : '')]);
    if (!w.custom) rows.push(['Проверено медиком', w.checked ? 'да' : 'ещё нет']);
    if (w.img && IMAGES[w.img]) rows.push(['Картинка', 'Servier Medical Art, CC BY 4.0']);
    if (p && p.lastSeen) {
      var days = SRS.diffDays(d, p.due);
      rows.push(['Следующий показ', days <= 0 ? 'сегодня' : 'через ' + days + ' ' + plural(days, 'день', 'дня', 'дней') + ' · ' + shortDate(p.due)]);
      rows.push(['Вспомнили подряд', p.reps]);
      rows.push(['Забыто раз', p.lapses]);
      rows.push(['Лёгкость', String(p.ease).replace('.', ',')]);
    }
    if (p && p.articleErrors) rows.push(['Ошибок в артикле', p.articleErrors]);
    if (w.custom) rows.push(['Добавлено', 'своя карточка']);
    else if (S.edits[w.id]) rows.push(['Изменено', 'вами']);
    var hard = SRS.isHard(p)
      ? '<div class="panel" style="background:var(--hard-bg);color:var(--hard-ink);font-size:15px">Трудная карточка: её забывали ' + p.lapses + ' ' + plural(p.lapses, 'раз', 'раза', 'раз') + '. Добавьте свой пример или пояснение — так легче запомнить.</div>'
      : '';
    // situations and term pairs have more fields than the form: they are not edited here
    var editable = w.custom || (!w.wrong && !w.alltag);
    return pageHead('Карточка', favBtn(w.id)) +
      (w.img || w.zone ? '<div class="panel pic-panel">' + cardArt(w) + '</div>' : '') +
      '<div class="panel" style="padding:0;overflow:hidden">' + backHtml(w) + '</div>' + hard +
      (w.wrong ? wrongHtml(w) : '') +
      '<div class="panel" style="padding:4px 18px">' + rows.map(function (r) {
        return '<div class="kv"><span>' + r[0] + '</span><span>' + (typeof r[1] === 'number' ? r[1] : r[1].indexOf('<') === 0 ? r[1] : esc(r[1])) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="btn-row">' + (editable ? '<button class="btn btn-soft" data-act="edit-word" data-arg="' + esc(w.id) + '">Изменить</button>' : '') +
        '<button class="btn btn-soft" data-act="hide-word" data-arg="' + esc(w.id) + '">' + (hidden ? 'Вернуть' : 'Скрыть') + '</button></div>' +
      (p && p.lastSeen ? '<button class="btn btn-line" data-act="reset-word" data-arg="' + esc(w.id) + '">Сбросить прогресс</button>' : '') +
      (w.custom ? '<button class="btn btn-danger" data-act="delete-word" data-arg="' + esc(w.id) + '">Удалить карточку</button>' : '') +
      (!w.custom && S.edits[w.id] ? '<button class="btn btn-line" data-act="restore-word" data-arg="' + esc(w.id) + '">Вернуть как было в наборе</button>' : '') +
      '<div class="note">' + (hidden ? 'Скрытые карточки не показываются в занятиях и тестах.' : 'Скрытая карточка не будет попадаться в занятиях и тестах.') +
        (w.checked || w.custom ? '' : ' Карточку ещё не проверял специалист с медицинским образованием.') + '</div>';
  }

  /** Why the wrong variants of a situation are wrong. */
  function wrongHtml(w) {
    return '<div class="panel stack"><div style="font-weight:600">Так говорить не надо</div>' + w.wrong.map(function (x) {
      return '<div class="wrong-row"><span class="x">' + BAD_ICON + '</span><span><span lang="de" style="text-decoration:line-through;text-decoration-color:var(--bad)">' + esc(x[0]) + '</span>' +
        '<span class="small muted" style="display:block">' + esc(x[1]) + '</span></span></div>';
    }).join('') + '</div>';
  }

  // ---- one deck

  function deckPage(pg) {
    var t = TOPIC[pg.id];
    if (!t) return pageHead('Набор') + '<div class="panel muted">Набор не найден.</div>';
    var cards = WORDS.filter(function (w) { return w.topic === t.id; });
    var d = today(), on = !S.settings.off[t.id];
    var studied = studiedCount(cards), due = 0, checked = 0;
    cards.forEach(function (w) { if (SRS.isDue(S.progress[w.id], d)) due++; if (w.checked) checked++; });
    var base = cards.filter(function (w) { return !w.custom; }).length;
    cards.sort(function (a, b) { return a.de.localeCompare(b.de, 'de'); });
    return pageHead(t.ru) +
      '<div class="panel deck-head">' + deckIco(t.id) +
        '<div style="min-width:0"><div class="deck-title" lang="de">' + esc(t.de) + '</div><div class="small muted">' + esc(t.about || '') + '</div></div></div>' +
      '<div class="tiles">' +
        '<div class="tile"><div class="v">' + studied + '<small> / ' + cards.length + '</small></div><div class="k">изучено</div></div>' +
        '<div class="tile"><div class="v">' + due + '</div><div class="k">на повторение сегодня</div></div>' +
      '</div>' +
      '<div class="panel" style="padding:4px 18px">' +
        '<div class="set-row"><div><div>Набор включён</div><div class="note">' + (on ? 'Карточки попадают в занятия и тесты' : 'Выключенный набор не попадает в занятия и тесты, прогресс сохраняется') + '</div></div>' +
          '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="Набор включён" data-act="deck-toggle" data-arg="' + t.id + '"></button></div>' +
        '<div class="set-row"><div><div>Проверено медиком</div><div class="note">Карточки проверяет специалист с медицинским образованием</div></div><b>' + checked + ' / ' + base + '</b></div>' +
      '</div>' +
      (on ? '<div class="btn-row"><button class="btn btn-primary" data-act="deck-start" data-arg="' + t.id + '">' + I.play + 'Учить</button>' +
        '<button class="btn btn-soft" data-act="deck-listen" data-arg="' + t.id + '">' + I.headphones + 'Слушать</button></div>' : '') +
      '<div class="sec-head"><h2>Карточки · ' + cards.length + '</h2></div>' +
      '<div class="list">' + cards.map(function (w) { return rowHtml(w, true); }).join('') + '</div>';
  }

  // ---- body diagram: tap a spot and hear its name

  function zoneCards(view) {
    return WORDS.filter(function (w) { return w.zone && !w.custom && (w.view || 'front') === view; });
  }

  function bodyPage() {
    if (!BODY) return pageHead('Схема тела') + '<div class="panel muted">Схема тела не загрузилась.</div>';
    var view = ui.bodyView || 'front', picked = BY[ui.bodyPick];
    if (picked && (picked.view || 'front') !== view) picked = null;
    var pics = WORDS.filter(function (w) { return w.img && !w.custom && w.topic === 'koerper'; });
    return pageHead('Схема тела') +
      '<div class="seg">' + ['front', 'back', 'face', 'organs'].map(function (v) {
        return '<button class="' + (view === v ? 'on' : '') + '" data-act="body-view" data-arg="' + v + '">' + VIEW_NAME[v] + '</button>';
      }).join('') + '</div>' +
      '<div class="panel body-explore">' +
        '<div class="body-box tap' + (view === 'organs' ? ' organs' : '') + '" data-act="body-tap" role="img" aria-label="' + (view === 'organs' ? 'Органы: нажмите на орган' : 'Схема тела: нажмите на часть тела') + '">' +
          BODY.svg(view, picked ? picked.zone : '', { dots: zoneCards(view).map(function (w) { return w.zone; }) }) + '</div>' +
        (picked
          ? '<div class="body-pick"><div style="min-width:0"><div class="row-de" lang="de" style="font-size:22px">' + deHtml(picked) + '</div>' +
              '<div class="muted">' + esc(picked.ru) + '</div></div>' +
              '<button class="sp" data-act="say" data-arg="' + esc(picked.id) + '" aria-label="Озвучить">' + I.speakerSm + '</button>' +
              '<button class="sp" data-act="open-word" data-arg="' + esc(picked.id) + '" aria-label="Открыть карточку">' + I.chevron + '</button></div>'
          : '<div class="small muted" style="text-align:center">' + (view === 'organs' ? 'Нажмите на орган — услышите название' : 'Нажмите на точку на схеме — услышите название') + '</div>') +
      '</div>' +
      '<button class="btn btn-primary" data-act="start-body">' + I.play + 'Проверить себя</button>' +
      (pics.length
        ? '<div class="sec-head"><h2>Органы и кости</h2></div><div class="pic-grid">' + pics.map(function (w) {
            return '<button class="pic-tile" data-act="pic-say" data-arg="' + esc(w.id) + '"><div class="pic"><img src="img/' + esc(w.img) + '.webp" alt="" loading="lazy"></div>' +
              '<b lang="de">' + deHtml(w) + '</b><small>' + esc(w.ru) + '</small></button>';
          }).join('') + '</div>' +
          '<div class="note">Картинки: Servier Medical Art, CC BY 4.0.</div>'
        : '');
  }

  /** A tap on the diagram: the nearest spot that has a card. */
  function bodyTap(arg, el, e) {
    if (!BODY || !e) return;
    var svgEl = el.querySelector('svg');
    if (!svgEl || !svgEl.getScreenCTM) return;
    var pt = svgEl.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    var p = pt.matrixTransform(svgEl.getScreenCTM().inverse());
    var view = ui.bodyView || 'front', best = null, bestD = Infinity;
    zoneCards(view).forEach(function (w) {
      var z = BODY.zones[w.zone];
      if (!z) return;
      var dx = z.x - p.x, dy = z.y - p.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestD) { bestD = dist; best = w; }
    });
    if (!best || bestD > (view === 'face' ? 60 : 40)) return;
    ui.bodyPick = best.id;
    render();
    Speech.play(best);
  }

  // ---- pain scale

  var PAIN_COLORS = ['#16A34A', '#22C55E', '#65A30D', '#84CC16', '#CA8A04', '#EAB308', '#F97316', '#EA580C', '#DC2626', '#B91C1C', '#7F1D1D'];

  /** The patient's answer for a number: the card whose scale (e.g. "7-8") covers it. */
  function painAnswer(n) {
    for (var i = 0; i < PAIN.length; i++) {
      var r = String(PAIN[i].scale).split('-');
      if (r[0] === 'q') continue;
      if (n >= +r[0] && n <= +(r[1] || r[0])) return BY[PAIN[i].id] || PAIN[i];
    }
    return null;
  }
  function painQuestion() {
    for (var i = 0; i < PAIN.length; i++) if (PAIN[i].scale === 'q') return BY[PAIN[i].id] || PAIN[i];
    return null;
  }

  function painPage() {
    var q = painQuestion(), n = ui.painN, ans = n == null ? null : painAnswer(n);
    var nums = '';
    for (var k = 0; k <= 10; k++) {
      nums += '<button class="pain-n' + (k === n ? ' on' : '') + '" style="--bar:' + PAIN_COLORS[k] + '" data-act="pain-pick" data-arg="' + k + '" aria-label="Боль ' + k + ' из 10">' + k + '</button>';
    }
    return pageHead('Шкала боли') +
      (q ? '<div class="panel pain-q"><div style="flex:1;min-width:0"><div class="label">Вы спрашиваете</div>' +
          '<div class="pain-q-de" lang="de">' + esc(q.de) + '</div><div class="small muted" style="margin-top:6px;font-size:14px">' + esc(q.ru) + '</div></div>' +
          '<button class="sp accent" data-act="say" data-arg="' + esc(q.id) + '" aria-label="Озвучить вопрос">' + I.speakerSm + '</button></div>' : '') +
      '<div class="panel"><div class="pain-grid">' + nums + '</div>' +
        '<div class="pain-legend"><span lang="de">0 — keine Schmerzen</span><span lang="de">10 — stärkste vorstellbare</span></div></div>' +
      (ans
        ? '<div class="pain-ans" style="--bar:' + PAIN_COLORS[n] + '"><div style="flex:1;min-width:0"><div class="label">Пациент отвечает · ' + n + '</div>' +
            '<div class="pain-a-de" lang="de">„' + esc(ans.de) + '“</div><div class="small muted" style="font-size:14px">' + esc(ans.ru) + '</div></div>' +
            '<button class="sp" data-act="say" data-arg="' + esc(ans.id) + '" aria-label="Озвучить ответ">' + I.speakerSm + '</button></div>'
        : '<div class="note" style="text-align:center">Нажмите число — услышите, как пациент может ответить</div>') +
      (PAIN_KINDS.length
        ? '<div class="section-title">Какая боль?</div><div class="kinds">' + PAIN_KINDS.map(function (w) {
            return '<button class="kind" data-act="say" data-arg="' + esc(w.id) + '"><b lang="de">' + esc(w.de) + '</b><small>' + esc(w.ru) + '</small></button>';
          }).join('') + '</div>'
        : '') +
      '<button class="btn btn-soft" data-act="pain-practice">' + I.cards + 'Тренировать фразы шкалы</button>';
  }

  // ---- phrasebook: a phrase big on the screen and aloud, to show or play to a patient

  var EXPLAIN = { de: 'Erklären', ru: 'Объяснить пациенту' };

  /** Phrases for patients: phrase cards and the patient sentences of the term pairs. */
  function phraseItems() {
    var out = [];
    WORDS.forEach(function (w) {
      if (!active(w)) return;
      if (w.pos === 'phrase' && w.type !== 'colloq') out.push({ key: w.id, id: w.id, part: '', de: w.de, ru: w.ru, group: w.topic });
      if (w.alEx) out.push({ key: 'alex:' + w.id, id: w.id, part: 'alex', de: w.alEx, ru: w.alExRu || w.ru, group: 'explain' });
    });
    return out;
  }
  function phraseByKey(key) {
    var i = (key || '').indexOf(':'), part = i < 0 ? '' : key.slice(0, i), id = i < 0 ? key : key.slice(i + 1), w = BY[id];
    if (!w) return null;
    return part === 'alex' ? { key: key, id: id, part: part, de: w.alEx, ru: w.alExRu || w.ru } : { key: key, id: id, part: '', de: w.de, ru: w.ru };
  }
  function groupName(g) { return g === 'explain' ? EXPLAIN : TOPIC[g] || { de: g, ru: g }; }

  function phrasesPage() {
    var all = phraseItems(), groups = [];
    all.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });
    var f = ui.phr;
    if (f.group && f.group !== 'fav' && groups.indexOf(f.group) < 0) f.group = '';
    var chips = '<button class="chip' + (!f.group ? ' on' : '') + '" data-act="phr-group" data-arg="">Все · ' + all.length + '</button>' +
      '<button class="chip' + (f.group === 'fav' ? ' on' : '') + '" data-act="phr-group" data-arg="fav">Избранные</button>' +
      groups.map(function (g) {
        return '<button class="chip' + (f.group === g ? ' on' : '') + '" data-act="phr-group" data-arg="' + g + '">' + esc(groupName(g).ru) + '</button>';
      }).join('');
    return pageHead('Разговорник') +
      '<p class="muted" style="margin:-6px 0 0;font-size:15px">Нажмите на фразу: она откроется крупно и прозвучит. Можно показать пациенту или дать послушать.</p>' +
      '<label class="search"><span class="muted">' + I.search + '</span>' +
        '<input type="search" id="phr-q" data-input="phr-q" placeholder="Поиск по-немецки или по-русски" aria-label="Поиск фразы" value="' + esc(f.q) + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></label>' +
      '<div class="chips" id="chips1">' + chips + '</div>' +
      '<div id="phr-list">' + phraseList() + '</div>';
  }

  function phraseList() {
    var f = ui.phr, q = norm(f.q.trim());
    var list = phraseItems().filter(function (p) {
      if (f.group === 'fav') { if (!S.favs[p.id]) return false; }
      else if (f.group && p.group !== f.group) return false;
      return !q || norm(p.de + ' ' + p.ru).indexOf(q) >= 0;
    });
    if (!list.length) {
      return '<div class="list"><div class="empty">' + (f.group === 'fav' && !q ? 'Отметьте фразу закладкой на карточке — она появится здесь' : 'Ничего не найдено') + '</div></div>';
    }
    var html = '', last = null;
    list.forEach(function (p) {
      if (p.group !== last && !f.group) {
        html += (last === null ? '' : '</div>') + '<div class="section-title" lang="de">' + esc(groupName(p.group).de) +
          ' <span class="muted" style="font-weight:400">· ' + esc(groupName(p.group).ru) + '</span></div><div class="list">';
        last = p.group;
      }
      html += phraseRow(p);
    });
    return f.group ? '<div class="list">' + html + '</div>' : '<div class="stack-list">' + html + '</div></div>';
  }

  function phraseRow(p) {
    return '<div class="row"><button class="sp" data-act="say-phrase" data-arg="' + esc(p.key) + '" aria-label="Озвучить фразу">' + I.speakerSm + '</button>' +
      '<button class="row-open" data-act="open-say" data-arg="' + esc(p.key) + '"><span class="row-main">' +
        '<span class="row-de ph" lang="de" style="display:block">' + esc(p.de) + '</span>' +
        '<span class="row-ru" style="display:block">' + esc(p.ru) + '</span></span>' + I.chevron + '</button></div>';
  }

  /** One phrase over the whole screen; "turn" puts it upside down for a patient across the table. */
  function sayScreen(pg) {
    var p = phraseByKey(pg.key);
    if (!p) return '<div class="screen"><div class="scroll">' + pageHead('Фраза') + '<div class="panel muted">Фраза не найдена.</div></div></div>';
    var turned = !!ui.sayTurned;
    return '<div class="screen say-screen"><div class="scroll" id="scroll">' +
      pageHead('Покажите пациенту', favBtn(p.id)) +
      '<div class="say-card' + (turned ? ' turned' : '') + '"><div class="say-de" lang="de">' + esc(p.de) + '</div></div>' +
      '<div class="say-ru">' + esc(p.ru) + '</div>' +
      '<button class="play-big" data-act="say-phrase" data-arg="' + esc(p.key) + '" aria-label="Прослушать ещё раз">' + I.speaker.replace('width="24" height="24"', 'width="48" height="48"') + '</button>' +
      '<div class="btn-row"><button class="btn btn-soft" data-act="say-turn" aria-pressed="' + turned + '">' + I.rotate + (turned ? 'Повернуть к себе' : 'Повернуть к пациенту') + '</button></div>' +
      '<div class="note" style="text-align:center">' + DISCLAIMER + '</div>' +
    '</div></div>';
  }

  // ---- add / edit

  function seg(name, value, options) {
    return '<div class="seg" role="group">' + options.map(function (o) {
      return '<button type="button" class="' + (value === o[0] ? 'on' : '') + '" data-act="form-set" data-arg="' + name + ':' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function field(label, html) { return '<label class="field"><span>' + label + '</span>' + html + '</label>'; }
  function input(name, value, ph, lang) {
    return '<input class="input" id="f-' + name + '" value="' + esc(value) + '" placeholder="' + esc(ph || '') + '"' +
      (lang ? ' lang="' + lang + '"' : '') + ' autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off">';
  }
  function topicSelect(id, value) {
    return '<select class="input" id="' + id + '">' + DATA.TOPICS.map(function (t) {
      return '<option value="' + t.id + '"' + (t.id === value ? ' selected' : '') + '>' + esc(t.ru) + ' (' + esc(t.de) + ')</option>';
    }).join('') + '</select>';
  }

  function editPage(pg) {
    if (!pg.form) {
      var w = pg.id ? BY[pg.id] : null;
      pg.form = { now: false };
      FIELDS.forEach(function (k) { pg.form[k] = w ? (w[k] || '') : ''; });
      if (!w) { pg.form.topic = ui.dict.topic || DATA.TOPICS[0].id; pg.form.level = 'B1'; pg.form.pos = 'noun'; }
    }
    var f = pg.form;
    return pageHead(pg.id ? 'Изменить карточку' : 'Новая карточка') +
      '<div class="panel" style="display:flex;flex-direction:column;gap:14px">' +
        field('Артикль', seg('article', f.article, [['der', 'der'], ['die', 'die'], ['das', 'das'], ['', 'нет']])) +
        field('По-немецки', input('de', f.de, 'Verband', 'de')) +
        (f.article ? field('Множественное число', input('plural', f.plural, 'Verbände', 'de')) : '') +
        field('Перевод', input('ru', f.ru, 'повязка')) +
        field('Пример по-немецки', input('exDe', f.exDe, 'Der Verband ist frisch.', 'de')) +
        field('Перевод примера', input('exRu', f.exRu, 'Повязка свежая.')) +
        field('Австрийский вариант', input('at', f.at, 'необязательно', 'de')) +
        field('Набор', topicSelect('f-topic', f.topic)) +
        field('Уровень', seg('level', f.level, LEVEL_ORDER.slice(0, Math.max(4, LEVELS.length)).map(function (l) { return [l, l]; }))) +
        (f.article ? '' : field('Часть речи', '<select class="input" id="f-pos">' + ['verb', 'adj', 'phrase', 'noun'].map(function (k) {
          return '<option value="' + k + '"' + (f.pos === k ? ' selected' : '') + '>' + POS[k] + '</option>';
        }).join('') + '</select>')) +
        (pg.id ? '' : '<div class="set-row" style="border:0"><div><div>Учить сейчас</div><div class="note">Иначе карточка появится среди новых завтра</div></div>' +
          '<button type="button" class="switch' + (f.now ? ' on' : '') + '" role="switch" aria-checked="' + f.now + '" data-act="form-set" data-arg="now:' + (!f.now) + '" aria-label="Учить сейчас"></button></div>') +
      '</div>' +
      '<button class="btn btn-primary" data-act="save-word">Сохранить</button>' +
      (pg.id ? '' : '<button class="btn btn-soft" data-act="open-bulk">Добавить сразу списком</button>');
  }

  function readForm(pg) {
    ['de', 'plural', 'ru', 'exDe', 'exRu', 'at', 'topic', 'pos'].forEach(function (k) {
      var el = document.getElementById('f-' + k);
      if (el) pg.form[k] = el.value;
    });
  }

  function formSet(arg) {
    var pg = topPage(), i = arg.indexOf(':'), k = arg.slice(0, i), v = arg.slice(i + 1);
    readForm(pg);
    if (k === 'now') v = v === 'true';
    pg.form[k] = v;
    if (k === 'article') pg.form.pos = v ? 'noun' : (pg.form.pos === 'noun' ? 'phrase' : pg.form.pos);
    render();
  }

  function sameWord(a, b) { return a.de.toLowerCase() === b.de.toLowerCase() && (a.article || '') === (b.article || ''); }
  function newId() { return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  function cleanWord(f) {
    var w = {};
    FIELDS.forEach(function (k) { w[k] = String(f[k] == null ? '' : f[k]).trim(); });
    var m = /^(der|die|das)\s+(.+)$/i.exec(w.de);
    if (m) { w.article = m[1].toLowerCase(); w.de = m[2]; }
    w.plural = w.article ? w.plural.replace(/^die\s+/i, '') : '';
    if (w.article) w.pos = 'noun';
    if (!w.pos) w.pos = 'phrase';
    if (!w.level) w.level = 'B1';
    return w;
  }

  function saveWord() {
    var pg = topPage();
    readForm(pg);
    var w = cleanWord(pg.form);
    if (!w.de || !w.ru) { toast('Заполните немецкий текст и перевод'); return; }
    if (pg.id) {
      var base = null;
      DATA.WORDS.forEach(function (x) { if (x.id === pg.id) base = x; });
      if (base) {
        var diff = {};
        FIELDS.forEach(function (k) { if (w[k] !== (base[k] || '')) diff[k] = w[k]; });
        if (Object.keys(diff).length) S.edits[pg.id] = diff; else delete S.edits[pg.id];
      } else {
        S.custom.forEach(function (c) { if (c.id === pg.id) FIELDS.forEach(function (k) { c[k] = w[k]; }); });
      }
    } else {
      if (WORDS.some(function (x) { return sameWord(x, w); })) { toast('Такая карточка уже есть'); return; }
      var d = today();
      w.id = newId();
      w.added = d;
      w.from = pg.form.now ? d : SRS.addDays(d, 1);
      if (pg.form.now) w.now = d;
      S.custom.push(w);
    }
    save();
    rebuild();
    ui.pages.pop();
    render();
    toast(pg.id ? 'Сохранено' : 'Карточка добавлена');
  }

  // ---- list import

  function parseBulk(text) {
    var lines = text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var ok = lines.map(function (line) {
      var parts = line.split(/\s*;\s*/);
      if (parts.length < 2) return null;
      var first = parts[0], pl = '', ru;
      if (parts.length >= 3) { pl = parts[1]; ru = parts.slice(2).join('; '); } else ru = parts[1];
      var w = { de: first, article: '', plural: pl, ru: ru };
      var m = /^(der|die|das)\s+(.+)$/i.exec(first);
      if (m) { w.article = m[1].toLowerCase(); w.de = m[2]; w.pos = 'noun'; }
      else if (/^[a-zäöüß]+(en|ern|eln)$/.test(first)) w.pos = 'verb';
      else if (/\s/.test(first)) w.pos = 'phrase';
      else w.pos = /^[a-zäöüß]/.test(first) ? 'adj' : 'noun';
      w.plural = w.article ? w.plural.replace(/^die\s+/i, '') : '';
      return w.de && w.ru ? w : null;
    });
    return { lines: lines.length, words: ok.filter(Boolean) };
  }

  function bulkPage(pg) {
    pg.text = pg.text || '';
    var r = parseBulk(pg.text);
    return pageHead('Список карточек') +
      '<div class="note">Одна строка — одна карточка: <b lang="de">der Verband; die Verbände; повязка</b>. Множественное число можно пропустить: <b lang="de">lagern; укладывать</b>.</div>' +
      '<textarea class="input" id="bulk-text" data-input="bulk" rows="8" lang="de" placeholder="der Verband; die Verbände; повязка&#10;die Spritze; die Spritzen; шприц, укол&#10;lagern; укладывать" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off">' + esc(pg.text) + '</textarea>' +
      field('Набор', topicSelect('bulk-topic', pg.topic || ui.dict.topic || DATA.TOPICS[0].id)) +
      '<div class="small muted" id="bulk-count">' + bulkCount(r) + '</div>' +
      '<button class="btn btn-primary" data-act="bulk-add">Добавить</button>';
  }

  function bulkCount(r) {
    if (!r.lines) return 'Вставьте список, например из заметок с курса.';
    return 'Распознано ' + r.words.length + ' из ' + r.lines + ' ' + plural(r.lines, 'строки', 'строк', 'строк');
  }

  function bulkAdd() {
    var pg = topPage();
    pg.text = document.getElementById('bulk-text').value;
    var topic = document.getElementById('bulk-topic').value;
    var r = parseBulk(pg.text), added = 0, dup = 0, d = today();
    r.words.forEach(function (w) {
      if (WORDS.some(function (x) { return sameWord(x, w); }) || S.custom.some(function (x) { return sameWord(x, w); })) { dup++; return; }
      var c = cleanWord(Object.assign({ topic: topic, level: 'B1', exDe: '', exRu: '', at: '' }, w));
      c.id = newId() + added;
      c.added = d;
      c.from = SRS.addDays(d, 1);
      S.custom.push(c);
      added++;
    });
    if (!added) { toast(dup ? 'Все эти карточки уже есть' : 'Не нашёл ни одной строки с переводом'); return; }
    save();
    rebuild();
    ui.pages = [];
    ui.tab = 'dict';
    ui.dict.filter = 'custom';
    render();
    toast('Добавлено ' + added + ' ' + plural(added, 'карточка', 'карточки', 'карточек') + (dup ? ', повторов пропущено: ' + dup : ''));
  }

  // ---- backup

  function exportText() {
    return JSON.stringify({
      version: 1, exported: today(), progress: S.progress, custom: S.custom, edits: S.edits,
      history: S.history, settings: S.settings, created: S.created, favs: S.favs
    });
  }

  function backupPage() {
    var last = S.settings.lastBackup;
    return pageHead('Резервная копия') +
      '<div class="panel" style="display:flex;flex-direction:column;gap:12px">' +
        '<div style="font-weight:600">Экспорт</div>' +
        '<div class="note">Весь прогресс и свои карточки одним текстом. Сохраните его в Заметках или отправьте себе в Telegram. ' +
          (last ? 'Последняя копия: ' + shortDate(last) + '.' : 'Копия ещё не делалась.') + '</div>' +
        '<textarea class="input" id="export-text" rows="4" readonly style="min-height:96px;font-family:ui-monospace,Menlo,monospace;font-size:12px">' + esc(exportText()) + '</textarea>' +
        '<div class="btn-row"><button class="btn btn-primary" data-act="copy-export">Скопировать</button>' +
          (navigator.share ? '<button class="btn btn-soft" style="border:2px solid var(--line)" data-act="share-export">Поделиться</button>' : '') + '</div>' +
      '</div>' +
      '<div class="panel" style="display:flex;flex-direction:column;gap:12px">' +
        '<div style="font-weight:600">Импорт</div>' +
        '<div class="note">Вставьте текст копии с другого телефона или после очистки данных. Текущий прогресс будет заменён.</div>' +
        '<textarea class="input" id="import-text" rows="4" style="min-height:96px;font-size:12px" placeholder="{&quot;version&quot;:1, …}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off"></textarea>' +
        '<button class="btn btn-line" data-act="do-import">Импортировать</button>' +
      '</div>';
  }

  function backedUp() {
    S.settings.lastBackup = today();
    save();
  }

  function copyExport() {
    var text = exportText();
    var fallback = function () {
      var ta = document.getElementById('export-text');
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      return ok;
    };
    var done = function (ok) {
      if (ok) { backedUp(); toast('Скопировано. Сохраните текст в надёжном месте'); }
      else toast('Не получилось скопировать: выделите текст и скопируйте вручную');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback()); });
    } else done(fallback());
  }

  function shareExport() {
    navigator.share({ title: 'Wortkarten — резервная копия', text: exportText() })
      .then(function () { backedUp(); toast('Копия сохранена'); }, function () { /* cancelled */ });
  }

  function doImport() {
    var raw = document.getElementById('import-text').value.trim();
    var data = null;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!data || data.version !== 1 || !data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
      toast('Это не резервная копия Wortkarten');
      return;
    }
    if (!confirm('Заменить текущий прогресс данными из копии?')) return;
    S = {
      progress: data.progress,
      custom: Array.isArray(data.custom) ? data.custom.filter(function (c) { return c && c.id && c.de; }) : [],
      edits: data.edits && typeof data.edits === 'object' ? data.edits : {},
      history: Array.isArray(data.history) ? data.history.filter(function (h) { return h && h.date; }) : [],
      settings: data.settings && typeof data.settings === 'object' ? data.settings : {},
      favs: data.favs && typeof data.favs === 'object' && !Array.isArray(data.favs) ? data.favs : {},
      created: data.created || S.created
    };
    normalize();
    save();
    rebuild();
    applyTheme();
    ui.pages = [];
    ui.tab = 'today';
    render();
    var n = Object.keys(S.progress).length;
    toast('Прогресс восстановлен: ' + n + ' ' + plural(n, 'карточка', 'карточки', 'карточек'));
  }

  // ---- statistics

  /** Progress by deck: learned / learning / new. */
  function levelsPanel() {
    return '<div class="panel stack">' +
      '<div style="font-weight:600">По наборам</div>' +
      DATA.TOPICS.map(function (t) {
        var c = { new: 0, learning: 0, learned: 0 }, n = 0;
        WORDS.forEach(function (w) {
          var p = S.progress[w.id];
          if (w.topic === t.id && !(p && p.hidden)) { n++; c[SRS.status(p)]++; }
        });
        var seg = function (k) { return c[k] ? '<i class="dot ' + k + '" style="width:' + (c[k] / (n || 1) * 100) + '%;height:100%;border-radius:0"></i>' : ''; };
        return '<button class="deck-stat" data-act="open-deck" data-arg="' + t.id + '"><span class="deck-name" lang="de">' + esc(t.de) + '</span>' +
          '<span class="st-bar" style="flex:1;min-width:60px">' + seg('learned') + seg('learning') + seg('new') + '</span>' +
          '<span class="small muted" style="width:64px;text-align:right;flex:none">' + (c.learned + c.learning) + ' / ' + n + '</span></button>';
      }).join('') + '<div class="note">Изучено (учится и выучено) из всех карточек набора.</div></div>';
  }

  /** Days of the chosen period, oldest first. */
  function periodDays(d) {
    var p = ui.stats.period, n = p === 'week' ? 7 : p === 'month' ? 30 : 0;
    if (!n) {
      var first = S.created || d;
      S.history.forEach(function (h) { if (h.date < first) first = h.date; });
      n = Math.max(7, SRS.diffDays(first, d) + 1);
    }
    var out = [];
    for (var k = n - 1; k >= 0; k--) out.push(SRS.addDays(d, -k));
    return out;
  }

  /** Line chart of studied words at the end of each day (today's count minus the new words of later days). */
  function progressChart(days, studiedNow) {
    var later = 0, vals = [];
    for (var i = days.length - 1; i >= 0; i--) {
      vals[i] = Math.max(0, studiedNow - later);
      var rec = peekDay(days[i]);
      later += rec ? rec.new || 0 : 0;
    }
    var pts = days.map(function (key, i) { return { key: key, v: vals[i] }; });
    if (pts.length > 40) { // a long period: one point a week, plus today
      var step = Math.ceil(pts.length / 26);
      pts = pts.filter(function (x, i) { return (pts.length - 1 - i) % step === 0; });
    }
    var max = 0;
    pts.forEach(function (x) { max = Math.max(max, x.v); });
    var nice = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
    var top = 5;
    for (var j = 0; j < nice.length; j++) { if (max <= nice[j]) { top = nice[j]; break; } top = nice[j]; }
    var X0 = 30, X1 = 312, Y0 = 10, Y1 = 132;
    var x = function (i) { return pts.length < 2 ? (X0 + X1) / 2 : X0 + (X1 - X0) * i / (pts.length - 1); };
    var y = function (v) { return Y1 - (Y1 - Y0) * v / top; };
    var grid = '', lab = '';
    for (var g = 0; g <= 4; g++) {
      var gy = Y1 - (Y1 - Y0) * g / 4;
      grid += '<line class="grid" x1="' + X0 + '" x2="' + X1 + '" y1="' + gy + '" y2="' + gy + '"/>';
      lab += '<text x="' + (X0 - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end">' + Math.round(top * g / 4) + '</text>';
    }
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); }).join(' ');
    var area = line + ' L' + x(pts.length - 1).toFixed(1) + ' ' + Y1 + ' L' + x(0).toFixed(1) + ' ' + Y1 + ' Z';
    var dots = pts.length <= 10
      ? pts.map(function (p, i) { return '<circle class="pt" cx="' + x(i).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="3.6"/>'; }).join('')
      : '<circle class="pt" cx="' + x(pts.length - 1).toFixed(1) + '" cy="' + y(pts[pts.length - 1].v).toFixed(1) + '" r="3.6"/>';
    var xl = '';
    pts.forEach(function (p, i) {
      var show = pts.length <= 7 || i === 0 || i === pts.length - 1 || (pts.length <= 31 && (pts.length - 1 - i) % 7 === 0);
      if (!show) return;
      var dt = SRS.toDate(p.key);
      var text = pts.length <= 7 ? WEEKDAYS[dt.getDay()] : dt.getDate() + '.' + (dt.getMonth() + 1);
      xl += '<text x="' + x(i).toFixed(1) + '" y="150" text-anchor="middle">' + text + '</text>';
    });
    return '<svg class="line-chart" viewBox="0 0 320 156" role="img" aria-label="Изучено карточек по дням">' +
      '<defs><linearGradient id="wk-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient></defs>' +
      grid + lab + '<path class="area" d="' + area + '"/><path class="ln" d="' + line + '"/>' + dots + xl + '</svg>';
  }

  /** Today's goals: new words, reviews, a test, listening. */
  function goals(d) {
    var rec = peekDay(d) || {}, q = queue(), out = [];
    var np = S.settings.newPerDay;
    if (np > 0) out.push({ t: 'Выучить ' + np + ' ' + plural(np, 'новую карточку', 'новые карточки', 'новых карточек'), n: Math.min(rec.new || 0, np), of: np, act: 'start-cards' });
    var done = rec.revDone || 0, all = done + q.reviews.length;
    if (all > 0) out.push({ t: 'Повторить карточки на сегодня', n: done, of: all, act: 'start-cards' });
    out.push({ t: 'Пройти тест', n: Math.min(rec.tests || 0, 1), of: 1, act: 'start-quiz', arg: 'ru-de' });
    out.push({ t: 'Аудирование: 10 заданий', n: Math.min(rec.listen || 0, 10), of: 10, act: 'start-listen' });
    return '<div class="goals">' + out.map(function (g) {
      var ok = g.n >= g.of;
      return '<button class="goal' + (ok ? ' done' : '') + '" data-act="' + g.act + '"' + (g.arg ? ' data-arg="' + g.arg + '"' : '') + '>' +
        '<span class="c">' + (ok ? I.check : '') + '</span><span class="t">' + g.t + '</span><span class="n">' + g.n + ' / ' + g.of + '</span></button>';
    }).join('') + '</div>';
  }

  function statsView() {
    var d = today(), vis = visibleWords();
    var cnt = { new: 0, learning: 0, learned: 0 }, hard = [], tomorrow = 0, week = 0;
    var t1 = SRS.addDays(d, 1), t7 = SRS.addDays(d, 7);
    vis.forEach(function (w) {
      var p = S.progress[w.id];
      cnt[SRS.status(p)]++;
      if (SRS.isHard(p)) hard.push(w);
      if (p && p.lastSeen && p.due) {
        if (p.due <= t1) tomorrow++;
        if (p.due <= t7) week++;
      }
    });
    hard.sort(function (a, b) { return S.progress[b.id].lapses - S.progress[a.id].lapses; });
    var total = vis.length || 1, studied = cnt.learning + cnt.learned;

    var days = periodDays(d), sum = { reviewed: 0, correct: 0, art: 0, artOk: 0, minutes: 0 }, max = 1;
    days.forEach(function (key) {
      var rec = peekDay(key) || {};
      sum.reviewed += rec.reviewed || 0;
      sum.correct += rec.correct || 0;
      sum.art += rec.artTotal || 0;
      sum.artOk += rec.artCorrect || 0;
      sum.minutes += rec.minutes || 0;
      max = Math.max(max, rec.reviewed || 0);
    });
    var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
    var acc = pct(sum.correct, sum.reviewed);
    var streak = SRS.streak(S.history, d), best = Math.max(streak, SRS.bestStreak(S.history));
    var bw = 300 / days.length;
    var bars = days.map(function (key, i) {
      var rec = peekDay(key) || {}, n = rec.reviewed || 0, h = n ? Math.max(3, Math.round(n / max * 100)) : 0;
      return '<rect x="' + (i * bw + bw * 0.15).toFixed(2) + '" y="' + (106 - h) + '" width="' + (bw * 0.7).toFixed(2) + '" height="' + h + '" rx="' + Math.min(2, bw * 0.3).toFixed(1) + '"' + (key === d ? ' class="today"' : '') + '/>';
    }).join('');
    var seg = function (n, cls) { return n ? '<i class="dot ' + cls + '" style="width:' + (n / total * 100) + '%;height:100%;border-radius:0"></i>' : ''; };
    var periodName = { week: 'за неделю', month: 'за месяц', all: 'за всё время' }[ui.stats.period];

    return '<h1>Статистика</h1>' +
      '<div class="seg">' + [['week', 'Неделя'], ['month', 'Месяц'], ['all', 'Всё время']].map(function (o) {
        return '<button class="' + (ui.stats.period === o[0] ? 'on' : '') + '" data-act="stats-period" data-arg="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="sec-head"><h2>Ваш прогресс</h2></div>' +
      '<div class="panel stack" style="padding:18px 16px 12px">' +
        '<div class="nums"><div><b>' + studied + '</b><span>изучено карточек</span></div>' +
          '<div><b>' + (acc == null ? '—' : acc + '<small>%</small>') + '</b><span>точность ' + periodName + '</span></div></div>' +
        progressChart(days, studied) + '</div>' +
      '<div class="sec-head"><h2>Что дальше?</h2></div>' + goals(d) +
      '<div class="sec-head"><h2>Слова</h2></div>' +
      '<div class="panel stack">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-weight:600">Все карточки</div>' +
          '<div class="small muted">' + cnt.learned + ' из ' + vis.length + ' выучено</div></div>' +
        '<div class="st-bar">' + seg(cnt.learned, 'learned') + seg(cnt.learning, 'learning') + seg(cnt.new, 'new') + '</div>' +
        '<div class="st-legend">' +
          '<span><i class="dot learned"></i>выучено <b>' + cnt.learned + '</b></span>' +
          '<span><i class="dot learning"></i>учится <b>' + cnt.learning + '</b></span>' +
          '<span><i class="dot new"></i>новые <b>' + cnt.new + '</b></span></div>' +
        '<div class="note">Выучено — карточка повторяется реже, чем раз в 21 день. Завтра на повторение: ' + tomorrow + ', за неделю: ' + week + '.</div>' +
      '</div>' + levelsPanel(vis) +
      '<div class="tiles">' +
        '<div class="tile"><div class="v">' + streak + '</div><div class="k">' + plural(streak, 'день', 'дня', 'дней') + ' подряд · лучшая ' + best + '</div></div>' +
        '<div class="tile"><div class="v">' + Math.round(sum.minutes) + '</div><div class="k">минут ' + periodName + '</div></div>' +
        '<div class="tile"><div class="v">' + (pct(sum.artOk, sum.art) == null ? '—' : pct(sum.artOk, sum.art) + '%') + '</div><div class="k">артикли верно</div></div>' +
        '<div class="tile"><div class="v">' + sum.reviewed + '</div><div class="k">ответов ' + periodName + '</div></div>' +
      '</div>' +
      '<div class="panel stack">' +
        '<div style="font-weight:600">Ответы по дням</div>' +
        '<svg class="chart bars" viewBox="0 0 300 108" preserveAspectRatio="none" role="img" aria-label="Ответов по дням">' +
          '<line x1="0" y1="106.5" x2="300" y2="106.5" stroke="var(--line)" stroke-width="1"/>' + bars + '</svg>' +
        '<div class="small muted" style="display:flex;justify-content:space-between"><span>' + shortDate(days[0]) + '</span><span>сегодня</span></div>' +
      '</div>' +
      '<div class="sec-head"><h2>Трудные карточки' + (hard.length ? ' · ' + hard.length : '') + '</h2>' +
        (hard.length ? '<button data-act="start-set" data-arg="hard">Тренировать ' + I.arrow + '</button>' : '') + '</div>' +
      (hard.length
        ? '<div class="list">' + hard.map(function (w) {
            var p = S.progress[w.id];
            return '<div class="row"><button class="sp" data-act="say" data-arg="' + esc(w.id) + '" aria-label="Озвучить">' + I.speakerSm + '</button>' +
              '<button class="row-open" data-act="open-word" data-arg="' + esc(w.id) + '"><span class="row-main">' +
              '<span class="row-de' + (w.pos === 'phrase' ? ' ph' : '') + '" lang="de" style="display:block">' + deHtml(w) + '</span><span class="row-ru" style="display:block">' + esc(w.ru) + '</span></span>' +
              '<span class="row-st">забыто ' + p.lapses + ' ' + plural(p.lapses, 'раз', 'раза', 'раз') + '</span>' + I.chevron + '</button></div>';
          }).join('') + '</div>'
        : '<div class="panel note">Пока нет. Сюда попадают карточки, которые забыты 6 раз и больше: их удобно исправить или добавить свой пример.</div>');
  }

  // ---- settings

  function sw(key, label, note) {
    var on = !!S.settings[key];
    return '<div class="set-row"><div><div>' + label + '</div>' + (note ? '<div class="note">' + note + '</div>' : '') + '</div>' +
      '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + esc(label) + '" data-act="set" data-arg="' + key + ':' + (!on) + '"></button></div>';
  }
  function stepper(key, label, step, min, max) {
    var v = S.settings[key];
    return '<div class="set-row"><div>' + label + '</div><div class="stepper">' +
      '<button data-act="step" data-arg="' + key + ':' + (-step) + ':' + min + ':' + max + '" aria-label="Меньше"' + (v <= min ? ' disabled' : '') + '>−</button><b>' + v + '</b>' +
      '<button data-act="step" data-arg="' + key + ':' + step + ':' + min + ':' + max + '" aria-label="Больше"' + (v >= max ? ' disabled' : '') + '>+</button></div></div>';
  }
  function setSeg(key, options) {
    return '<div class="seg">' + options.map(function (o) {
      return '<button class="' + (S.settings[key] === o[0] ? 'on' : '') + '" data-act="set" data-arg="' + key + ':' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function settingsPage() {
    var v = Speech.voice;
    var last = S.settings.lastBackup;
    return pageHead('Настройки') +
      '<div class="section-title">Занятия</div>' +
      '<div class="panel" style="padding:4px 18px">' +
        '<div class="set-block"><div>Уровень новых карточек</div>' + setSeg('level', [['all', 'Все']].concat(LEVELS.map(function (l) { return [l, l]; }))) +
          '<div class="note">Новые карточки берутся только из этого уровня. Повторения и свои карточки — из любого.</div></div>' +
        stepper('newPerDay', 'Новых карточек в день', 2, 0, 40) +
        stepper('reviewLimit', 'Повторений в день, не больше', 25, 25, 500) +
      '</div>' +
      '<div class="section-title">Карточки</div>' +
      '<div class="panel" style="padding:4px 18px">' +
        '<div class="set-block"><div>Направление</div>' + setSeg('direction', [['de-ru', 'DE → RU'], ['ru-de', 'RU → DE'], ['mix', 'Вперемешку']]) + '</div>' +
        sw('showAT', 'Австрийские варианты', 'Spital, Leintuch, Polster рядом с общенемецким словом') +
      '</div>' +
      '<div class="section-title">Озвучка</div>' +
      '<div class="panel" style="padding:4px 18px">' +
        sw('autoSpeak', 'Читать карточку сразу', 'Выключено — текст звучит только по кнопке с динамиком') +
        '<div class="set-row"><div><div>Голос карточек</div><div class="note">Записан заранее нейросетью, работает без интернета</div></div>' +
          '<button class="chip" style="background:var(--line-soft)" data-act="test-voice">Проверить</button></div>' +
        '<div class="set-row"><div><div>Свои карточки</div><div class="note">' + (v ? 'Голос телефона: ' + esc(v.name) + ' · ' + esc(v.lang) : 'Немецкий голос телефона не найден') + '</div></div>' +
          '<button class="chip" style="background:var(--line-soft)" data-act="test-voice-own">Проверить</button></div>' +
        '<div class="set-block"><div class="note">Свои и изменённые карточки читает голос iPhone. Чтобы он звучал лучше: Настройки iPhone → Универсальный доступ → Устный контент → Голоса → Немецкий, скачайте улучшенный голос.</div></div>' +
      '</div>' +
      '<div class="section-title">Оформление</div>' +
      '<div class="panel" style="padding:4px 18px"><div class="set-block"><div>Тема</div>' + setSeg('theme', [['light', 'Светлая'], ['dark', 'Тёмная'], ['system', 'Как в системе']]) + '</div></div>' +
      '<div class="section-title">Резервная копия</div>' +
      '<div class="panel" style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="note">Прогресс хранится только на этом телефоне. ' + (last ? 'Последняя копия: ' + shortDate(last) + '.' : 'Копия ещё не делалась.') + '</div>' +
        '<div class="btn-row"><button class="btn btn-primary" data-act="open-backup">Экспорт</button><button class="btn btn-line" data-act="open-backup">Импорт</button></div>' +
      '</div>' +
      '<div class="section-title">О приложении</div>' +
      '<div class="panel stack">' +
        '<div style="display:flex;gap:10px;align-items:flex-start"><span class="muted" style="margin-top:2px">' + I.info + '</span>' +
          '<div style="font-weight:600">' + DISCLAIMER + '</div></div>' +
        '<div class="note">Карточки учат языку для разговора с пациентами и коллегами. Дозировок и схем лечения в них нет. ' +
          'Перед работой наборы должен проверить человек с медицинским образованием и хорошим немецким: пока проверено ' + checkedCount() + ' из ' + DATA.WORDS.length + ' карточек.</div>' +
        (Object.keys(IMAGES).length
          ? '<div class="note" lang="en">Images adapted from Servier Medical Art (<a href="https://smart.servier.com/" target="_blank" rel="noopener">https://smart.servier.com/</a>), ' +
            'licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. The pictures were cropped and resized.</div>' : '') +
        '<div class="note">Схема тела, иконки и озвучка (голос Thorsten, Piper TTS) — свои. Данные хранятся только на этом устройстве.</div>' +
      '</div>' +
      '<div class="note" style="text-align:center;padding:4px 0 8px">Wortkarten Medizin ' + VERSION + ' · ' + DATA.WORDS.length + ' карточек в ' + DATA.TOPICS.length + ' ' + plural(DATA.TOPICS.length, 'наборе', 'наборах', 'наборах') + '</div>';
  }

  function checkedCount() { return DATA.WORDS.filter(function (w) { return w.checked; }).length; }

  function setSetting(arg) {
    var i = arg.indexOf(':'), k = arg.slice(0, i), v = arg.slice(i + 1);
    if (v === 'true') v = true; else if (v === 'false') v = false;
    S.settings[k] = v;
    save();
    if (k === 'theme') applyTheme();
    render();
  }

  function stepSetting(arg) {
    var a = arg.split(':'), k = a[0];
    S.settings[k] = Math.min(+a[3], Math.max(+a[2], S.settings[k] + (+a[1])));
    save();
    render();
  }

  // ---------------------------------------------------------------- sessions

  function dirFor() {
    var d = S.settings.direction;
    if (d === 'mix') return Math.random() < 0.5 ? 'de-ru' : 'ru-de';
    return d;
  }

  /** The day's cards; extraNew: that many new cards more; topic: only this deck (new ones even
      when the day's limit is used up). */
  function startCards(extraNew, topic) {
    var pool = topic ? WORDS.filter(function (w) { return w.topic === topic; }) : WORDS;
    var q = queue(pool), items = [];
    // the day's cards; "more" alone adds new cards only; a deck gets at least 5 cards
    if (!extraNew || topic) {
      items = q.reviews.map(function (w) { return { id: w.id, kind: 'review' }; })
        .concat(q.news.map(function (w) { return { id: w.id, kind: 'new' }; }));
    }
    var want = extraNew || (topic ? Math.max(0, 5 - items.length) : 0);
    if (want) {
      var shown = {};
      q.news.forEach(function (w) { shown[w.id] = true; });
      var more = pool.filter(function (w) {
        var p = S.progress[w.id];
        return active(w) && !shown[w.id] && (!p || (!p.lastSeen && !p.hidden));
      }).slice(0, want);
      items = items.concat(more.map(function (w) { return { id: w.id, kind: 'new' }; }));
    }
    if (!items.length) { toast('Новых карточек больше нет'); return; }
    items.forEach(function (it) { it.dir = dirFor(); });
    sess = newSession('cards', items);
    show();
  }

  function newSession(mode, items, practice) {
    Speech.prefetch(items.map(function (it) { return it.id; }));
    return {
      mode: mode, items: items, i: 0, flipped: false, answered: null, run: 0, practice: !!practice,
      startedAt: Date.now(), lastAt: Date.now(), res: { answers: 0, correct: 0, wrong: [], seen: {} }
    };
  }

  /** Cards for lessons and tests: not hidden, from decks that are on. */
  function visibleWords() {
    return WORDS.filter(function (w) { var p = S.progress[w.id]; return !(p && p.hidden) && active(w); });
  }

  /** Words for a test: due reviews first, then studied words, then today's new words. */
  function quizWords(n, ok) {
    var d = today(), seen = {}, out = [];
    var vis = ok ? visibleWords().filter(ok) : visibleWords();
    var due = vis.filter(function (w) { return SRS.isDue(S.progress[w.id], d); });
    var studied = vis.filter(function (w) { var p = S.progress[w.id]; return p && p.lastSeen && !SRS.isDue(p, d); });
    var fresh = queue().news.filter(function (w) { return !ok || ok(w); })
      .concat(vis.filter(function (w) { var p = S.progress[w.id]; return (!p || !p.lastSeen) && inLevel(w); }));
    [SRS.shuffle(due), SRS.shuffle(studied), fresh].forEach(function (list) {
      list.forEach(function (w) { if (out.length < n && !seen[w.id]) { seen[w.id] = true; out.push(w); } });
    });
    return SRS.shuffle(out);
  }

  function quizItems(words, dir) {
    var pool = visibleWords();
    var textOf = dir === 'ru-de' ? fullDe : function (w) { return w.ru; };
    return words.map(function (w) {
      return { id: w.id, dir: dir, opts: SRS.options(w, pool, 4, textOf).map(function (o) { return o.id; }) };
    });
  }

  function startQuiz(dir, words) {
    var list = words || quizWords(10);
    if (!list.length) { toast('Пока нет карточек для теста'); return; }
    sess = newSession(dir === 'ru-de' ? 'quiz-ru' : 'quiz-de', quizItems(list, dir), !!words);
    show();
  }

  function startArticles(words) {
    var list = words || SRS.articleWords(visibleWords().filter(inLevel), S.progress, 20);
    if (!list.length) { toast('Пока нет существительных'); return; }
    sess = newSession('articles', list.map(function (w) { return { id: w.id }; }), !!words);
    show();
  }

  /** An answer of the day: for the statistics and the days in a row. */
  function countAnswer(right) {
    var rec = dayRec();
    rec.reviewed++;
    if (right) rec.correct++;
    return rec;
  }

  /** Test answers move intervals too: right on the first try = "Good" (only when the word is
      due or new, so tests do not inflate intervals), wrong = "Again". */
  function testGrade(w, right) {
    var rec = countAnswer(right);
    if (sess.practice) return;
    var d = today(), before = S.progress[w.id], wasNew = !before || !before.lastSeen;
    if (right && !wasNew && !SRS.isDue(before, d)) return;
    S.progress[w.id] = SRS.grade(before, right ? 'good' : 'again', d);
    if (wasNew) rec.new++;
  }

  function noteResult(w, right) {
    if (sess.res.seen[w.id]) return;
    sess.res.seen[w.id] = true;
    sess.res.answers++;
    if (right) sess.res.correct++; else sess.res.wrong.push(w.id);
  }

  /** Counts active minutes: time between answers, at most one minute per answer. */
  function tick() {
    var now = Date.now();
    var rec = dayRec();
    rec.minutes = Math.round((rec.minutes + Math.min(60000, now - sess.lastAt) / 60000) * 10) / 10;
    sess.lastAt = now;
  }

  var TEST_MODES = { 'quiz-ru': 1, 'quiz-de': 1, write: 1, cloze: 1, listen: 1, body: 1, situation: 1, term: 1, numbers: 1, dialog: 1, report: 1 };
  var MODE_NAME = { cards: 'Карточки', 'quiz-ru': 'Перевод → немецкий', 'quiz-de': 'Немецкий → перевод', articles: 'Артикли', write: 'Напиши слово', cloze: 'Пропуски', listen: 'Аудирование',
    body: 'Картинка → слово', situation: 'Ситуация → фраза', term: 'Термин ↔ просто', numbers: 'Цифры на слух', dialog: 'Диалог', report: 'Pflegebericht' };

  /** A base word whose recording still matches it (not edited, not own). */
  function recorded(w) {
    var b = BASE[w.id];
    return !!b && !w.custom && fullDe(b) === fullDe(w);
  }

  /** Short enough to type on a phone: words and short phrases, not whole sentences. */
  function writable(w) { return !w.wrong && w.type !== 'abbr' && w.type !== 'colloq' && (w.pos !== 'phrase' || w.de.length <= 24); }

  function startWrite(words) {
    var list = words || quizWords(10, writable);
    if (!list.length) { toast('Пока нет карточек для теста'); return; }
    sess = newSession('write', list.map(function (w) { return { id: w.id }; }), !!words);
    show();
  }

  function startCloze(words) {
    var pool = visibleWords().filter(function (w) { return SRS.cloze(w); });
    var list = (words || quizWords(10, function (w) { return SRS.cloze(w); })).filter(function (w) { return SRS.cloze(w); });
    if (!list.length) { toast('Пока нет карточек с примерами'); return; }
    sess = newSession('cloze', list.map(function (w) {
      return { id: w.id, opts: SRS.options(w, pool, 4, function (o) { return o.de; }).map(function (o) { return o.id; }) };
    }), !!words);
    show();
  }

  function startListen(words) {
    var pool = visibleWords();
    var list = (words || quizWords(10, recorded)).filter(recorded);
    if (!list.length) { toast('Нет записанных карточек для аудирования'); return; }
    sess = newSession('listen', list.map(function (w) {
      return { id: w.id, opts: SRS.options(w, pool, 4, function (o) { return o.ru; }).map(function (o) { return o.id; }) };
    }), !!words);
    show();
  }

  /** Practice cards from a set (favourites, hard words): the schedule does not change. */
  function startSet(name) {
    var list = visibleWords().filter(function (w) { return name === 'fav' ? S.favs[w.id] : SRS.isHard(S.progress[w.id]); });
    if (!list.length) { toast('Здесь пока нет карточек'); return; }
    sess = newSession('cards', SRS.shuffle(list).slice(0, 30).map(function (w) { return { id: w.id, kind: 'practice', dir: dirFor() }; }), true);
    show();
  }

  // ---- medical modes

  /** Picture → word: a spot on the body diagram or an illustration, 4 German words to choose from. */
  function startBody(words) {
    var pool = visibleWords().filter(isPic);
    var list = (words || quizWords(10, isPic)).filter(isPic);
    if (!list.length) { toast('Пока нет карточек с картинками'); return; }
    sess = newSession('body', list.map(function (w) {
      // an organ with a picture is asked either way: the picture or its place on the diagram
      var pic = !!w.img && (!w.zone || !BODY || Math.random() < 0.5);
      var same = pool.filter(function (o) { return pic ? !!o.img && !o.zone === !w.zone : o.zone && o.view === w.view; });
      if (same.length < 4) same = pool.filter(function (o) { return pic ? !!o.img : !!o.zone; });
      return { id: w.id, pic: pic, opts: SRS.options(w, same.length >= 4 ? same : pool, 4, fullDe).map(function (o) { return o.id; }) };
    }), !!words);
    show();
  }

  /** Situation → phrase: the right phrase and its two wrong variants (index -1 = the right one). */
  function startSituation(words) {
    var list = (words || quizWords(10, isSituation)).filter(isSituation);
    if (!list.length) { toast('Пока нет ситуаций'); return; }
    sess = newSession('situation', list.map(function (w) { return { id: w.id, opts: SRS.shuffle([-1, 0, 1]) }; }), !!words);
    show();
  }

  /** Term ↔ plain words: "fa" shows the term and asks for the patient's word, "af" the other way. */
  function startTerm(words) {
    var pool = visibleWords().filter(isTerm);
    var list = (words || quizWords(10, isTerm)).filter(isTerm);
    if (!list.length) { toast('Пока нет терминов'); return; }
    sess = newSession('term', list.map(function (w) {
      var dir = Math.random() < 0.5 ? 'fa' : 'af';
      var textOf = dir === 'fa' ? function (o) { return o.alltag; } : fullDe;
      return { id: w.id, dir: dir, opts: SRS.options(w, pool, 4, textOf).map(function (o) { return o.id; }) };
    }), !!words);
    show();
  }

  /** Practice cards (no change of the schedule) for a list of ids, e.g. the pain scale. */
  function startPractice(ids) {
    var list = ids.map(function (id) { return BY[id]; }).filter(function (w) { return w && active(w); });
    if (!list.length) { toast('Здесь пока нет карточек'); return; }
    sess = newSession('cards', list.map(function (w) { return { id: w.id, kind: 'practice', dir: dirFor() }; }), true);
    show();
  }

  function show() {
    sess.flipped = false;
    sess.answered = null;
    sess.showTr = false; // the situation is read in German first
    sess.typed = '';
    render();
    var it = sess.items[sess.i];
    if (sess.mode === 'listen' || sess.mode === 'numbers') { Speech.play(item(it.id)); return; }
    if (sess.mode === 'dialog') { // the patient speaks first
      var st = DLG[sess.dlg].steps[it.step];
      dialogScroll();
      if (st.before.length) Speech.play(st.before[st.before.length - 1]);
      return;
    }
    if (sess.mode === 'write') { focusTyped(); return; }
    if (!S.settings.autoSpeak) return;
    if ((sess.mode === 'cards' && it.dir === 'de-ru') || sess.mode === 'quiz-de') Speech.play(BY[it.id]);
  }

  function next() {
    sess.i++;
    if (sess.i >= sess.items.length) finish();
    else show();
  }

  function finish() {
    sess.done = true;
    sess.minutes = Math.max(1, Math.round((Date.now() - sess.startedAt) / 60000));
    if (TEST_MODES[sess.mode] && sess.res.answers) { var rec = dayRec(); rec.tests = (rec.tests || 0) + 1; }
    Speech.stop();
    save();
    render();
  }

  /** Session header: back, "Карточка 3 из 20" with the mode, an optional button on the right. */
  function sHead(noun, right, extra) {
    var total = sess.items.length, pos = Math.min(sess.i + 1, total);
    var bars = '';
    if (total <= 24) {
      for (var i = 0; i < total; i++) bars += '<i' + (i <= sess.i ? ' class="on"' : '') + '></i>';
      bars = '<div class="segbar" aria-hidden="true">' + bars + '</div>';
    } else {
      bars = '<div class="bar" aria-hidden="true" style="height:5px"><i style="width:' + Math.round(pos / total * 100) + '%"></i></div>';
    }
    return '<div class="s-head"><button class="icon-btn" data-act="quit" aria-label="Закончить занятие">' + I.back + '</button>' +
      '<div class="s-title"><b>' + noun + ' ' + pos + ' из ' + total + '</b><small>' + (sess.practice ? 'Тренировка · ' : '') + MODE_NAME[sess.mode] + (extra || '') + '</small></div>' +
      (right || '<span></span>') + '</div>' + bars;
  }

  function favBtn(id) {
    var on = !!S.favs[id];
    return '<button class="icon-btn' + (on ? ' on' : '') + '" data-act="fav" data-arg="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Убрать из избранного' : 'В избранное') + '">' +
      I.bookmark.replace('fill="none"', on ? 'fill="currentColor"' : 'fill="none"') + '</button>';
  }

  function sessionScreen() {
    if (sess.done) return summaryScreen();
    var f = { cards: cardScreen, articles: articlesScreen, write: writeScreen, cloze: clozeScreen, listen: listenScreen,
      body: bodyScreen, situation: situationScreen, term: termScreen, numbers: numbersScreen, dialog: dialogScreen, report: reportScreen }[sess.mode] || quizScreen;
    return f();
  }

  var CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var OK_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg>';
  var BAD_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>';

  /** Buttons with answers; after the answer the right one is green, a wrong choice red. */
  function answersHtml(it, w, textOf) {
    var done = sess.answered != null;
    return '<div class="answers">' + it.opts.map(function (id) {
      var o = BY[id], cls = '';
      if (!o) return '';
      if (done && id === w.id) cls = ' ok';
      else if (done && id === sess.answered) cls = ' bad';
      return '<button class="answer' + cls + '" data-act="answer" data-arg="' + esc(id) + '"' + (done ? ' disabled style="opacity:1"' : '') + '>' +
        textOf(o) + (done && id === w.id ? '<span style="color:var(--ok-ink)">' + CHECK + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function nextBtn() {
    return '<button class="btn btn-primary" data-act="next">' + (sess.i + 1 < sess.items.length ? 'Дальше' : 'Итог') + '</button>';
  }

  function quizScreen() {
    var it = sess.items[sess.i], w = BY[it.id], ruDe = it.dir === 'ru-de';
    var done = sess.answered != null;
    var prompt = ruDe
      ? '<div class="small muted">Выберите немецкий вариант</div><div class="prompt-word" data-fit="24">' + esc(w.ru) + '</div>'
      : '<div class="small muted">Выберите перевод</div><div class="word-row"><div class="prompt-word" lang="de" data-fit="24">' + deHtml(w) + '</div>' +
        '<button class="sp" data-act="say" aria-label="Озвучить слово">' + I.speakerSm + '</button></div>';
    var foot = '';
    if (done) {
      var right = sess.answered === w.id;
      var msg = right
        ? 'Верно!' + (w.exDe ? ' <span lang="de">' + esc(w.exDe) + '</span>' : '')
        : 'Неверно. Правильно: ' + (ruDe ? '<span lang="de">' + esc(fullDe(w)) + '</span>' : esc(w.ru));
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) + '<span>' + msg + '</span>' +
        (ruDe ? '<button class="sp" data-act="say" aria-label="Озвучить слово" style="margin:-8px 0 0 auto">' + I.speakerSm + '</button>' : '') + '</div>' + nextBtn();
    }
    return '<div class="train">' + sHead('Вопрос') +
      '<div class="prompt enter">' + prompt + '</div>' +
      answersHtml(it, w, function (o) { return ruDe ? '<span lang="de">' + deHtml(o) + '</span>' : '<span>' + esc(o.ru) + '</span>'; }) +
      '<div class="foot">' + foot + '</div></div>';
  }

  /** One test answer: grade the word once (not on a repeat), save, show. */
  function answerTest(id) {
    if (!sess || sess.answered != null) return;
    var it = sess.items[sess.i], w = BY[it.id], right = id === w.id;
    sess.answered = id;
    tick();
    if (!it.again) {
      testGrade(w, right);
      noteResult(w, right);
      if (sess.mode === 'listen') { var rec = dayRec(); rec.listen = (rec.listen || 0) + 1; }
    }
    save();
    render();
    if (sess.mode === 'cloze') Speech.play(w, 'ex');
    else if (S.settings.autoSpeak && it.dir === 'ru-de') Speech.play(w);
  }

  // ---- write the word

  var TYPED_NOTE = {
    exact: 'Верно!', at: 'Верно — австрийский вариант!', umlaut: 'Верно! С умлаутами: ', typo: 'Почти: есть опечатка. Правильно: ',
    noArticle: 'Нужен артикль: ', article: 'Артикль другой: ', wrong: 'Неверно. Правильно: ', empty: 'Ответ не введён. Правильно: '
  };

  function writeScreen() {
    var it = sess.items[sess.i], w = BY[it.id], done = sess.answered != null, r = sess.answered;
    var hint = w.pos === 'noun' ? 'существительное — напишите с артиклем' : w.pos === 'verb' ? 'глагол — в начальной форме' : POS[w.pos] || '';
    var keys = ['ä', 'ö', 'ü', 'ß'].concat(w.article ? ['der', 'die', 'das'] : []);
    var foot = '';
    if (done) {
      var tail = r.note === 'exact' || r.note === 'at' ? (w.at && r.note === 'exact' && S.settings.showAT ? ' В Австрии: <span lang="de">' + esc(w.at) + '</span>' : '') : '<b lang="de">' + esc(r.expected) + '</b>';
      foot = '<div class="feedback ' + (r.ok ? 'ok' : 'bad') + '">' + (r.ok ? OK_ICON : BAD_ICON) + '<span>' + TYPED_NOTE[r.note] + tail + '</span>' +
        '<button class="sp" data-act="say" aria-label="Озвучить слово" style="margin:-8px 0 0 auto">' + I.speakerSm + '</button></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Слово') +
      '<div class="prompt enter" style="padding:20px">' +
        '<div class="small muted">Напишите по-немецки</div><div class="prompt-word" data-fit="24" style="font-size:32px">' + esc(w.ru) + '</div>' +
        '<div class="small muted">' + hint + '</div></div>' +
      '<div class="type-box">' +
        '<input class="type-input' + (done ? (r.ok ? ' ok' : ' bad') : '') + '" id="typed" data-input="typed" lang="de" enterkeyhint="done" value="' + esc(done ? sess.typed : sess.typed || '') + '"' +
          ' placeholder="' + (w.article ? 'der …' : '…') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"' + (done ? ' readonly' : '') + '>' +
        (done ? '' : '<div class="keys" style="grid-template-columns:repeat(' + keys.length + ',minmax(0,1fr))">' + keys.map(function (k) {
          return '<button class="' + (k.length > 1 ? 'art ' + k : '') + '" data-act="type-key" data-arg="' + k + '" aria-label="Вставить ' + k + '">' + k + '</button>';
        }).join('') + '</div>' +
        '<button class="btn btn-primary" data-act="check-typed">Проверить</button>') +
      '</div>' +
      (done ? '<div class="foot" style="margin-top:0">' + foot + '</div>' : '') + '</div>';
  }

  function focusTyped() {
    var el = document.getElementById('typed');
    if (el && !el.readOnly) { el.focus(); var n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* older engines */ } }
  }

  function typeKey(k) {
    var el = document.getElementById('typed');
    if (!el || el.readOnly) return;
    var v = el.value, a = el.selectionStart == null ? v.length : el.selectionStart, b = el.selectionEnd == null ? v.length : el.selectionEnd;
    if (k.length > 1) { // an article goes to the start, instead of one typed there
      v = k + ' ' + v.replace(/^\s*(der|die|das)\s+/i, '').replace(/^\s+/, '');
      a = b = v.length;
      el.value = v;
    } else {
      el.value = v.slice(0, a) + k + v.slice(b);
      a = b = a + 1;
    }
    sess.typed = el.value;
    el.focus();
    try { el.setSelectionRange(a, b); } catch (e) { /* older engines */ }
  }

  function checkTyped() {
    if (!sess || sess.mode !== 'write' || sess.answered != null) return;
    var el = document.getElementById('typed');
    if (el) sess.typed = el.value;
    if (!sess.typed.trim()) { toast('Напишите слово'); focusTyped(); return; }
    var it = sess.items[sess.i], w = BY[it.id], r = SRS.checkTyped(sess.typed, w);
    sess.answered = r;
    tick();
    if (!it.again) { testGrade(w, r.ok); noteResult(w, r.ok); }
    if (!r.ok && !it.again) sess.items.push({ id: w.id, again: true }); // write it once more at the end
    save();
    render();
    if (S.settings.autoSpeak || !r.ok) Speech.play(w);
  }

  // ---- sentence with a gap

  function clozeScreen() {
    var it = sess.items[sess.i], w = BY[it.id], c = SRS.cloze(w) || { before: w.exDe, gap: '', after: '' };
    var done = sess.answered != null, right = sess.answered === w.id;
    var gap = done
      ? '<span class="gap ' + (right ? 'filled' : 'missed') + '">' + esc(c.gap) + '</span>'
      : '<span class="gap">' + ' '.repeat(Math.max(6, c.gap.length)) + '</span>';
    var foot = '';
    if (done) {
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно!' : 'Неверно. Правильно: <span lang="de">' + esc(fullDe(w)) + '</span>') + ' — ' + esc(w.ru) + '</span></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Предложение') +
      '<div class="prompt enter">' +
        '<div class="small muted">Вставьте пропущенное слово</div>' +
        '<div class="sentence" lang="de">' + esc(c.before) + gap + esc(c.after) + '</div>' +
        (w.exRu ? '<div class="muted" style="font-size:15px">' + esc(w.exRu) + '</div>' : '') +
        (done ? '<button class="listen-pill" data-act="say-ex">' + I.speakerSm + 'Прослушать</button>' : '') +
      '</div>' +
      answersHtml(it, w, function (o) { return '<span lang="de">' + esc(o.de) + '</span>'; }) +
      '<div class="foot">' + foot + '</div></div>';
  }

  // ---- listening

  function listenScreen() {
    var it = sess.items[sess.i], w = BY[it.id], done = sess.answered != null, right = sess.answered === w.id;
    var foot = '';
    if (done) {
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно! ' : 'Неверно. ') + '<span lang="de">' + deHtml(w) + '</span> — ' + esc(w.ru) + '</span></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Задание') +
      '<div class="prompt enter" style="gap:14px;padding:24px 20px">' +
        '<button class="play-big" data-act="say" aria-label="Прослушать ещё раз">' + I.speaker.replace('width="24" height="24"', 'width="48" height="48"') + '</button>' +
        (done ? '<div class="prompt-word" lang="de" data-fit="22" style="font-size:30px">' + deHtml(w) + '</div>'
          : '<div class="small muted">Нажмите, чтобы прослушать ещё раз</div>') +
      '</div>' +
      answersHtml(it, w, function (o) { return '<span>' + esc(o.ru) + '</span>'; }) +
      '<div class="foot">' + foot + '</div></div>';
  }

  // ---- picture → word

  var VIEW_NAME = { front: 'Спереди', back: 'Сзади', face: 'Лицо', organs: 'Органы' };

  function bodyScreen() {
    var it = sess.items[sess.i], w = BY[it.id], done = sess.answered != null, right = sess.answered === w.id;
    var spot = w.zone && BODY && !it.pic, organ = spot && w.view === 'organs';
    var foot = '';
    if (done) {
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно! ' : 'Неверно. ') + '<span lang="de">' + deHtml(w) + '</span> — ' + esc(w.ru) + '</span>' +
        '<button class="sp" data-act="say" aria-label="Озвучить слово" style="margin:-8px 0 0 auto">' + I.speakerSm + '</button></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Задание') +
      '<div class="mode-label"><span lang="de">' + esc(TOPIC[w.topic] ? TOPIC[w.topic].de : '') + '</span>' +
        (spot ? '<span class="tag">' + VIEW_NAME[w.view || 'front'] + '</span>' : '') + '</div>' +
      '<div class="pic-card enter">' +
        '<div class="small muted">' + (organ ? 'Как называется этот орган?' : spot ? 'Как называется эта часть тела?' : 'Что это?') + '</div>' +
        (spot ? '<div class="body-box' + (organ ? ' organs' : '') + '">' + BODY.svg(w.view || 'front', w.zone) + '</div>'
          : '<div class="pic big"><img src="img/' + esc(w.img) + '.webp" alt=""></div>') +
      '</div>' +
      answersHtml(it, w, function (o) { return '<span lang="de">' + deHtml(o) + '</span>'; }).replace('class="answers"', 'class="answers grid2"') +
      (done ? '<div class="foot">' + foot + '</div>' : '') + '</div>';
  }

  // ---- situation → phrase

  function situationScreen() {
    var it = sess.items[sess.i], w = BY[it.id], done = sess.answered != null, right = sess.answered === -1;
    var text = function (k) { return k === -1 ? w.de : w.wrong[k][0]; };
    var opts = it.opts.map(function (k) {
      var cls = done ? (k === -1 ? ' ok' : k === sess.answered ? ' bad' : ' dim') : '';
      return '<button class="answer sit' + cls + '" data-act="sit-answer" data-arg="' + k + '"' + (done ? ' disabled style="opacity:1"' : '') + '>' +
        '<span lang="de">' + esc(text(k)) + '</span>' + (done && k === -1 ? '<span style="color:var(--ok-ink)">' + CHECK + '</span>' : '') + '</button>';
    }).join('');
    var explain = '';
    if (done) {
      var others = it.opts.filter(function (k) { return k !== -1; });
      explain = '<div class="explain"><div class="t ' + (right ? 'ok' : 'bad') + '">' + (right ? 'Верно' : 'Неверно') + '</div>' +
        '<div>«' + esc(w.ru) + '»</div>' +
        others.map(function (k) {
          return '<div class="why"><span lang="de">' + esc(w.wrong[k][0]) + '</span> — ' + esc(w.wrong[k][1]) + '</div>';
        }).join('') + '</div>';
    }
    return '<div class="train can-scroll">' + sHead('Ситуация') +
      '<div class="mode-label"><span lang="de">' + esc(TOPIC[w.topic] ? TOPIC[w.topic].de : '') + '</span></div>' +
      '<div class="sit-card enter"><div class="sit-top"><div class="sit-label">' + I.chat.replace('width="22" height="22"', 'width="18" height="18"') + 'Situation</div>' +
          (w.situationRu ? '<button class="sit-tr' + (sess.showTr ? ' on' : '') + '" data-act="sit-tr" aria-pressed="' + !!sess.showTr + '">Перевод</button>' : '') + '</div>' +
        '<div class="sit-text" lang="de">' + esc(w.situation) + '</div>' +
        (sess.showTr && w.situationRu ? '<div class="sit-ru">' + esc(w.situationRu) + '</div>' : '') + '</div>' +
      '<div class="answers">' + opts + '</div>' + explain +
      (done ? '<div class="foot"><div class="btn-row"><button class="btn btn-soft sq" data-act="say" aria-label="Озвучить фразу">' + I.speaker + '</button>' + nextBtn() + '</div></div>' : '') +
      '</div>';
  }

  function answerSituation(arg) {
    if (!sess || (sess.mode !== 'situation' && sess.mode !== 'dialog') || sess.answered != null) return;
    var it = sess.items[sess.i], w = BY[it.id], k = +arg, right = k === -1, dialog = sess.mode === 'dialog';
    sess.answered = k;
    tick();
    if (!it.again) { testGrade(w, right); noteResult(w, right); }
    // once more at the end; a dialogue goes on
    if (!right && !it.again && !dialog) sess.items.push({ id: w.id, opts: SRS.shuffle([-1, 0, 1]), again: true });
    save();
    render();
    if (dialog) dialogScroll();
    if (S.settings.autoSpeak || dialog) Speech.play(w);
  }

  // ---- dialogues

  function dialogsPage() {
    var list = DATA.DIALOGS || [];
    return pageHead('Диалоги') +
      '<p class="muted" style="margin:-6px 0 0;font-size:15px">Разговор с пациентом по шагам: слушаете, что он говорит, и выбираете, что ответить. Ответы двигают повторения карточек.</p>' +
      '<div class="list">' + list.map(function (d) {
        return '<button class="row" data-act="start-dialog" data-arg="' + d.id + '"><span class="deck-ico" style="background:var(--c-pink);color:#fff">' + I.dialog + '</span>' +
          '<span class="row-main"><span class="row-de" lang="de" style="display:block">' + esc(d.de) + '</span>' +
            '<span class="row-ru" style="display:block">' + esc(d.ru) + '</span>' +
            '<span class="small muted" style="display:block;margin-top:2px">' + esc(d.about || '') + '</span></span>' +
          '<span class="row-st">' + d.steps.length + ' ' + plural(d.steps.length, 'шаг', 'шага', 'шагов') + '</span>' + I.chevron + '</button>';
      }).join('') + '</div>' +
      '<div class="note" style="text-align:center">' + DISCLAIMER + '</div>';
  }

  function startDialog(id) {
    var d = DLG[id];
    if (!d) return;
    var items = d.steps.map(function (s, k) { return { id: s.card, step: k, opts: SRS.shuffle([-1, 0, 1]) }; })
      .filter(function (it) { return BY[it.id]; });
    if (!items.length) { toast('Диалог не найден'); return; }
    sess = newSession('dialog', items);
    sess.dlg = id;
    Speech.prefetch(Object.keys(PLINE).filter(function (k) { return k.indexOf('d_' + id + '_') === 0; }));
    show();
  }

  /** Brings the patient's new words (or your answer) to the top of the screen. */
  function dialogScroll() {
    var t = app.querySelector('.train'), f = app.querySelector('.dlg-focus');
    if (t && f) t.scrollTop += f.getBoundingClientRect().top - t.getBoundingClientRect().top - 12;
  }

  function dialogScreen() {
    var d = DLG[sess.dlg], it = sess.items[sess.i], st = d.steps[it.step], w = BY[it.id];
    var done = sess.answered != null, right = sess.answered === -1, tr = !!sess.showTr, last = sess.i + 1 >= sess.items.length;
    var bubble = function (p, who, focus) {
      return '<div class="dlg-row ' + who + (focus ? ' dlg-focus' : '') + '"><div class="dlg-b">' +
          '<div class="dlg-de" lang="de">' + esc(p.de) + '</div>' + (tr && p.ru ? '<div class="dlg-ru">' + esc(p.ru) + '</div>' : '') + '</div>' +
        '<button class="sp sm" data-act="say-line" data-arg="' + esc(p.id) + '" aria-label="Озвучить">' + I.speakerSm + '</button></div>';
    };
    var mine = function (s) { var c = BY[s.card]; return { id: s.card, de: s.de, ru: c ? c.ru : '' }; };
    var chat = '';
    for (var k = 0; k < it.step; k++) {
      d.steps[k].before.forEach(function (p) { chat += bubble(p, 'pat'); });
      chat += bubble(mine(d.steps[k]), 'me');
    }
    st.before.forEach(function (p, i) { chat += bubble(p, 'pat', !done && i === 0); });
    var task = '<div class="sit-card' + (st.before.length ? '' : ' dlg-focus') + '"><div class="sit-top"><div class="sit-label">' + I.chat.replace('width="22" height="22"', 'width="18" height="18"') + 'Ihre Antwort</div>' +
        '<button class="sit-tr' + (tr ? ' on' : '') + '" data-act="sit-tr" aria-pressed="' + tr + '">Перевод</button></div>' +
      '<div class="sit-text" lang="de" style="font-size:17px">' + esc(st.ctx) + '</div>' + (tr ? '<div class="sit-ru">' + esc(st.ctxRu) + '</div>' : '') + '</div>';
    var body;
    if (!done) {
      body = task + '<div class="answers">' + it.opts.map(function (k) {
        return '<button class="answer sit" data-act="sit-answer" data-arg="' + k + '"><span lang="de">' + esc(k === -1 ? w.de : w.wrong[k][0]) + '</span></button>';
      }).join('') + '</div>';
    } else {
      chat += bubble(mine(st), 'me', true);
      if (last) d.after.forEach(function (p) { chat += bubble(p, 'pat'); });
      body = '<div class="explain"><div class="t ' + (right ? 'ok' : 'bad') + '">' + (right ? 'Верно' : 'Неверно') + '</div>' +
        '<div>«' + esc(w.ru) + '»</div>' +
        (right ? '' : '<div class="why"><span lang="de">' + esc(w.wrong[sess.answered][0]) + '</span> — ' + esc(w.wrong[sess.answered][1]) + '</div>') + '</div>' +
        '<div class="foot">' + nextBtn() + '</div>';
    }
    return '<div class="train can-scroll" id="scroll">' + sHead('Шаг') +
      '<div class="mode-label"><span lang="de">' + esc(d.de) + '</span>' + (done ? '<button class="sit-tr dark' + (tr ? ' on' : '') + '" data-act="sit-tr" aria-pressed="' + tr + '">Перевод</button>' : '') + '</div>' +
      '<div class="dlg">' + chat + '</div>' + body + '</div>';
  }

  // ---- Pflegebericht: a nursing report with gaps, filled one by one

  function reportsPage() {
    var list = DATA.REPORTS || [];
    return pageHead('Pflegebericht') +
      '<p class="muted" style="margin:-6px 0 0;font-size:15px">Короткие записи в документацию, как в отделении. Вставьте пропущенные слова по порядку, в конце отчёт можно прослушать целиком.</p>' +
      '<div class="list">' + list.map(function (r) {
        return '<button class="row" data-act="start-report" data-arg="' + r.id + '"><span class="deck-ico" style="background:var(--c-slate);color:#fff">' + I.report + '</span>' +
          '<span class="row-main"><span class="row-de" lang="de" style="display:block">' + esc(r.de) + '</span>' +
            '<span class="row-ru" style="display:block">' + esc(r.ru) + '</span></span>' +
          '<span class="row-st">' + r.gaps.length + ' ' + plural(r.gaps.length, 'пропуск', 'пропуска', 'пропусков') + '</span>' + I.chevron + '</button>';
      }).join('') + '</div>';
  }

  function startReport(id) {
    var r = REP[id];
    if (!r) return;
    sess = newSession('report', r.gaps.map(function (g, k) { return { id: 'r_' + id + '_' + k, gap: k, opts: SRS.shuffle([0, 1, 2]) }; }));
    sess.report = id;
    sess.gapOk = {};
    Speech.prefetch([r.audio.id]);
    show();
  }

  /** The report so far: filled gaps (green or red), the current one, the ones still to come. */
  function reportHtml(r, cur, done) {
    return r.parts.map(function (p) {
      if (typeof p === 'string') return esc(p);
      var word = esc(r.gaps[p][0]);
      if (p < cur || (p === cur && done)) return '<span class="gap ' + (sess.gapOk[p] ? 'filled' : 'missed') + '">' + word + '</span>';
      if (p === cur) return '<span class="gap cur">' + ' '.repeat(6) + '</span>';
      return '<span class="gap">' + ' '.repeat(4) + '</span>';
    }).join('');
  }

  function reportScreen() {
    var r = REP[sess.report], it = sess.items[sess.i], g = r.gaps[it.gap], done = sess.answered != null, right = sess.answered === 0;
    var opts = it.opts.map(function (k) {
      var cls = done ? (k === 0 ? ' ok' : k === sess.answered ? ' bad' : ' dim') : '';
      return '<button class="answer' + cls + '" data-act="report-answer" data-arg="' + k + '"' + (done ? ' disabled style="opacity:1"' : '') + '>' +
        '<span lang="de">' + esc(g[k]) + '</span>' + (done && k === 0 ? '<span style="color:var(--ok-ink)">' + CHECK + '</span>' : '') + '</button>';
    }).join('');
    var foot = '';
    if (done) {
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно!' : 'Неверно. Правильно: <span lang="de">' + esc(g[0]) + '</span>') + '</span></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Пропуск') +
      '<div class="mode-label"><span lang="de">' + esc(r.de) + '</span>' +
        '<button class="sit-tr dark' + (sess.showRu ? ' on' : '') + '" data-act="report-ru" aria-pressed="' + !!sess.showRu + '">Перевод</button></div>' +
      '<div class="report-card enter"><div class="report-text" lang="de">' + reportHtml(r, it.gap, done) + '</div>' +
        (sess.showRu ? '<div class="report-ru">' + esc(r.textRu) + '</div>' : '') + '</div>' +
      '<div class="answers">' + opts + '</div>' +
      '<div class="foot">' + foot + '</div></div>';
  }

  function answerReport(arg) {
    if (!sess || sess.mode !== 'report' || sess.answered != null) return;
    var it = sess.items[sess.i], k = +arg, right = k === 0;
    sess.answered = k;
    sess.gapOk[it.gap] = right;
    tick();
    countAnswer(right);
    noteResult(RGAP[it.id], right);
    save();
    render();
  }

  /** At the end: the whole report, to read and hear. */
  function reportDone(r) {
    if (!r) return '';
    return '<div class="report-card"><div class="report-text" lang="de">' + esc(r.full) + '</div>' +
      '<div class="report-ru">' + esc(r.textRu) + '</div>' +
      '<button class="listen-pill" data-act="say-line" data-arg="' + esc(r.audio.id) + '">' + I.speakerSm + 'Прослушать отчёт</button></div>';
  }

  // ---- term ↔ plain words

  function termScreen() {
    var it = sess.items[sess.i], w = BY[it.id], fa = it.dir === 'fa', done = sess.answered != null, right = sess.answered === w.id;
    var prompt = fa
      ? '<div class="term-label">Fachsprache · как говорят врачи</div>' +
        '<div class="word-row"><div class="prompt-word" lang="de" data-fit="22">' + deHtml(w) + '</div>' +
          '<button class="sp" data-act="say" aria-label="Озвучить термин">' + I.speakerSm + '</button></div>' +
        '<div class="small muted">Как сказать это пациенту?</div>'
      : '<div class="term-label al">Für Patienten · как говорят пациенты</div>' +
        '<div class="word-row"><div class="prompt-word" lang="de" data-fit="22">' + atHtml(w.alltag) + '</div>' +
          '<button class="sp" data-act="say-part" data-arg="al" aria-label="Озвучить слово">' + I.speakerSm + '</button></div>' +
        '<div class="small muted">Какой это медицинский термин?</div>';
    var foot = '';
    if (done) {
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно! ' : 'Неверно. ') + '<span lang="de">' + deHtml(w) + ' ↔ ' + atHtml(w.alltag) + '</span> — ' + esc(w.ru) + '</span></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Термин') +
      '<div class="prompt enter">' + prompt + '</div>' +
      answersHtml(it, w, function (o) { return '<span lang="de">' + (fa ? atHtml(o.alltag) : deHtml(o)) + '</span>'; }) +
      '<div class="foot">' + foot + '</div></div>';
  }

  // ---- numbers by ear: a recorded value, typed in digits on a big keypad

  // name, the separator key, the format under the field
  var NUM_KIND = {
    rr: ['Давление', '/', 'верхнее / нижнее'], puls: ['Пульс', '', 'ударов в минуту'], temp: ['Температура', ',', 'градусы, через запятую'],
    spo2: ['Сатурация', '', 'проценты'], bz: ['Сахар в крови', '', 'мг/дл'], af: ['Частота дыхания', '', 'вдохов в минуту'],
    zeit: ['Время', ':', 'часы : минуты'], nummer: ['Номер', '', 'цифрами'], gewicht: ['Вес', ',', 'килограммы'],
    groesse: ['Рост', ',', 'метры, через запятую'], datum: ['Дата рождения', '.', 'день . месяц . год']
  };

  function startNumbers(list) {
    var all = Object.keys(NUMS).map(function (id) { return NUMS[id]; });
    if (!all.length) { toast('Нет записей с цифрами'); return; }
    list = list && list.length ? list : SRS.shuffle(all).slice(0, 10);
    sess = newSession('numbers', list.map(function (n) { return { id: n.id }; }));
    show();
  }

  /** The numbers in a text: "7:30" and "07.30" are the same; a time without minutes is :00. */
  function numGroups(s, time) {
    var g = (String(s).match(/\d+/g) || []).map(Number);
    if (time && g.length === 1) g.push(0);
    return g.join('.');
  }
  function numRight(n, typed) {
    var t = numGroups(typed, n.kind === 'zeit');
    return n.answer.split(';').some(function (a) { return numGroups(a, n.kind === 'zeit') === t; });
  }

  function numbersScreen() {
    var it = sess.items[sess.i], n = NUMS[it.id], k = NUM_KIND[n.kind] || ['Число', '', 'цифрами'], done = sess.answered != null;
    var typed = sess.typed || '';
    var pad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', k[1], '0', 'del'].map(function (key) {
      if (!key) return '<span></span>';
      var del = key === 'del';
      return '<button class="num-key' + (del ? ' del' : /\d/.test(key) ? '' : ' sep') + '" data-act="num-key" data-arg="' + key + '" aria-label="' + (del ? 'Стереть' : key) + '">' + (del ? I.backspace : key) + '</button>';
    }).join('');
    var foot = '';
    if (done) {
      var right = sess.answered;
      foot = '<div class="feedback ' + (right ? 'ok' : 'bad') + '">' + (right ? OK_ICON : BAD_ICON) +
        '<span>' + (right ? 'Верно!' : 'Неверно. Правильно: ' + esc(n.answer.split(';').join(' или '))) +
        '<span lang="de" style="display:block;margin-top:6px;color:var(--ink)">' + esc(n.de) + '</span>' +
        '<span class="muted" style="display:block;font-weight:500">' + esc(n.ru) + '</span>' +
        (n.note ? '<span style="display:block;margin-top:6px;color:var(--accent)">' + esc(n.note) + '</span>' : '') + '</span>' +
        '<button class="sp" data-act="say" aria-label="Прослушать ещё раз" style="margin:-8px 0 0 auto">' + I.speakerSm + '</button></div>' + nextBtn();
    }
    return '<div class="train can-scroll">' + sHead('Задание') +
      '<div class="num-prompt enter"><button class="play-mid" data-act="say" aria-label="Прослушать ещё раз">' + I.speaker + '</button>' +
        '<div style="min-width:0"><div class="num-kind">' + k[0] + '</div><div class="small muted">Послушайте и наберите цифрами</div></div></div>' +
      '<div class="num-field' + (done ? (sess.answered ? ' ok' : ' bad') : '') + '" aria-live="polite">' + (typed ? esc(typed) : '<span class="ph">' + esc(k[2]) + '</span>') + '</div>' +
      (done ? '<div class="foot">' + foot + '</div>'
        : '<div class="numpad">' + pad + '</div><button class="btn btn-primary" data-act="num-check">Проверить</button>') +
    '</div>';
  }

  function numKey(key) {
    if (!sess || sess.mode !== 'numbers' || sess.answered != null) return;
    var t = sess.typed || '';
    if (key === 'del') t = t.slice(0, -1);
    else if (t.length < 12) t += key;
    sess.typed = t;
    render();
  }

  function checkNumber() {
    if (!sess || sess.mode !== 'numbers' || sess.answered != null) return;
    var it = sess.items[sess.i], n = NUMS[it.id];
    if (!/\d/.test(sess.typed || '')) { toast('Наберите число'); return; }
    var right = numRight(n, sess.typed);
    sess.answered = right;
    tick();
    if (!it.again) {
      var rec = dayRec();
      rec.listen = (rec.listen || 0) + 1;
      countAnswer(right);
      noteResult(n, right);
      if (!right) sess.items.push({ id: n.id, again: true }); // once more at the end
    }
    save();
    render();
  }

  function articlesScreen() {
    var it = sess.items[sess.i], w = BY[it.id];
    var done = sess.answered != null, right = sess.answered === w.article;
    var rec = peekDay(today()) || {};
    var slot = done
      ? '<div class="slot filled ' + w.article + '">' + w.article + '</div>'
      : '<div class="slot" aria-hidden="true"></div>';
    var btns = ['der', 'die', 'das'].map(function (a) {
      var cls = '';
      if (done) cls = a === w.article ? '' : (a === sess.answered ? ' wrong' : ' dim');
      return '<button class="art-btn bg-' + a + cls + '" data-act="article" data-arg="' + a + '"' + (done ? ' disabled style="opacity:' + (cls === ' dim' ? '0.3' : '1') + '"' : '') + '>' + a + '</button>';
    }).join('');
    return '<div class="train">' + sHead('Слово', '', ' · верно подряд: ' + sess.run) +
      '<div class="art-card enter">' + topicArt(w.topic) + slot +
        '<div class="art-word" lang="de" data-fit="22">' + esc(w.de) + '</div>' +
        '<div class="muted" style="font-size:17px">' + esc(w.ru) + '</div>' +
        (done && !right ? '<div class="feedback bad" style="justify-content:center">' + BAD_ICON + '<span lang="de">' + esc(fullDe(w)) + '</span></div>' : '') +
      '</div>' +
      '<div class="art-btns">' + btns + '</div>' +
      '<div class="small muted" style="text-align:center;flex:none">Ошибок в артиклях сегодня: ' + (rec.artErrors || 0) + '</div></div>';
  }

  function answerArticle(a) {
    if (!sess || sess.answered != null) return;
    var it = sess.items[sess.i], w = BY[it.id], right = a === w.article;
    sess.answered = a;
    sess.run = right ? sess.run + 1 : 0;
    tick();
    if (!it.again) {
      var rec = dayRec();
      rec.artTotal = (rec.artTotal || 0) + 1;
      if (right) rec.artCorrect = (rec.artCorrect || 0) + 1;
      else rec.artErrors = (rec.artErrors || 0) + 1;
      noteResult(w, right);
      if (!sess.practice) {
        var p = S.progress[w.id], studied = p && p.lastSeen;
        if (!right) {
          // a new word only gets its error counted; a studied one goes back to learning
          var q = studied ? SRS.grade(p, 'again', today()) : Object.assign(SRS.fresh(), p || {});
          q.articleErrors = (q.articleErrors || 0) + 1;
          S.progress[w.id] = q;
        } else if (studied && SRS.isDue(p, today())) {
          S.progress[w.id] = SRS.grade(p, 'good', today());
        }
      }
      rec.reviewed++;
      if (right) rec.correct++;
      if (!right) sess.items.push({ id: w.id, again: true }); // mistakes come back at the end
    }
    save();
    render();
    if (S.settings.autoSpeak) Speech.play(w);
    var token = sess;
    setTimeout(function () { if (sess === token && sess.answered === a) next(); }, right ? 700 : 1600);
  }

  // what the summary counts, when it is not cards
  var UNIT = { numbers: ['задание', 'задания', 'заданий'], dialog: ['шаг', 'шага', 'шагов'], report: ['пропуск', 'пропуска', 'пропусков'] };

  function summaryScreen() {
    var r = sess.res, pct = r.answers ? Math.round(r.correct / r.answers * 100) : 0;
    var titles = { cards: 'Занятие завершено', articles: 'Артикли — готово', dialog: 'Диалог завершён', report: 'Отчёт заполнен' };
    var title = sess.practice ? 'Тренировка завершена' : titles[sess.mode] || 'Тест завершён';
    var mist = r.wrong.map(function (id) {
      var w = item(id);
      return w ? '<span><span lang="de">' + deHtml(w) + '</span> <span class="muted">— ' + esc(w.ru) + '</span></span>' : '';
    }).join('');
    var C = 2 * Math.PI * 56;
    var ring = '<div class="ring"><svg viewBox="0 0 132 132" aria-hidden="true">' +
      '<circle cx="66" cy="66" r="56" fill="none" stroke="var(--track)" stroke-width="12"/>' +
      '<circle cx="66" cy="66" r="56" fill="none" stroke="' + (pct >= 80 ? 'var(--ok)' : 'var(--accent)') + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * pct / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
      '<b>' + pct + '%</b></div>';
    var praise = pct >= 90 ? 'Отлично!' : pct >= 70 ? 'Хорошая работа!' : pct >= 40 ? 'Неплохо, продолжайте!' : 'Ошибки — тоже обучение';
    return '<div class="train can-scroll">' +
      '<div class="sum-card rise">' + ring +
        '<div><div style="font-size:24px;font-weight:800;letter-spacing:-0.3px">' + title + '</div><div class="muted" style="margin-top:4px">' + praise + '</div></div>' +
        '<div class="sum-nums">' +
          '<div><div class="big-num">' + r.answers + '</div><div class="small muted" style="margin-top:6px">' + (UNIT[sess.mode] ? plural.apply(null, [r.answers].concat(UNIT[sess.mode])) : plural(r.answers, 'карточка', 'карточки', 'карточек')) + '</div></div>' +
          '<div><div class="big-num">' + r.correct + '</div><div class="small muted" style="margin-top:6px">верно</div></div>' +
          '<div><div class="big-num">' + sess.minutes + '</div><div class="small muted" style="margin-top:6px">мин</div></div>' +
        '</div></div>' +
      (sess.mode === 'report' ? reportDone(REP[sess.report]) : '') +
      (r.wrong.length
        ? '<div class="section-title">Ошибки · ' + r.wrong.length + '</div><div class="mist">' + mist + '</div>'
        : '<div class="panel" style="text-align:center;font-weight:600">Без ошибок!</div>') +
      '<div class="foot">' +
        (r.wrong.length ? '<button class="btn btn-primary" data-act="repeat-mistakes">' + (sess.mode === 'report' ? 'Заполнить ещё раз' : 'Повторить ошибки') + '</button>' : '') +
        '<button class="btn ' + (r.wrong.length ? 'btn-soft' : 'btn-primary') + '" data-act="home">На главную</button>' +
      '</div></div>';
  }

  function repeatMistakes() {
    var words = sess.res.wrong.map(item).filter(Boolean);
    var mode = sess.mode;
    if (mode === 'cards') {
      sess = newSession('cards', words.map(function (w) { return { id: w.id, kind: 'practice', dir: dirFor() }; }), true);
      show();
    } else if (mode === 'articles') startArticles(words);
    else if (mode === 'write') startWrite(words);
    else if (mode === 'cloze') startCloze(words);
    else if (mode === 'listen') startListen(words);
    else if (mode === 'body') startBody(words);
    else if (mode === 'situation') startSituation(words);
    else if (mode === 'term') startTerm(words);
    else if (mode === 'numbers') startNumbers(words);
    else if (mode === 'dialog') startSituation(words);
    else if (mode === 'report') startReport(sess.report);
    else startQuiz(mode === 'quiz-ru' ? 'ru-de' : 'de-ru', words);
  }

  function cardScreen() {
    var it = sess.items[sess.i], w = BY[it.id];
    var kind = it.again ? 'Ещё раз' : it.kind === 'new' ? 'Новая карточка' : it.kind === 'practice' ? 'Тренировка' : 'Повторение';
    var long = w.pos === 'phrase' && w.de.length > 22, front;
    if (it.dir === 'ru-de') {
      front = (long ? '' : cardArt(w)) +
        '<div class="ru-word' + (long ? ' long' : '') + '" data-fit="22">' + esc(w.ru) + '</div>' +
        (w.situationRu ? '<div class="front-sit">' + esc(w.situationRu) + '</div>' : '') + '<div class="line"></div>' +
        '<div class="hint">' + (w.alltag ? pairLabel(w)[3] : 'Как это по-немецки? Нажмите, чтобы проверить') + '</div>';
    } else {
      front = (long ? '' : cardArt(w)) +
        (w.alltag ? '<div class="term-label">' + pairLabel(w)[0] + '</div>' : '') +
        '<div class="word-row"><div class="word' + (long ? ' long' : '') + '" lang="de" data-fit="' + (long ? 20 : 22) + '">' + deHtml(w) + '</div>' +
          (long ? '' : '<button class="sp" data-act="say" aria-label="Озвучить">' + I.speakerSm + '</button>') + '</div>' +
        '<div class="line"></div><div class="hint">' + (w.alltag ? pairLabel(w)[2] : 'Вспомните перевод') + '</div>' +
        '<button class="listen-pill" data-act="say">' + I.speakerSm + 'Прослушать</button>';
    }
    var iv = SRS.intervals(S.progress[w.id]);
    var grades = [['again', 'Снова'], ['hard', 'Трудно'], ['good', 'Хорошо'], ['easy', 'Легко']].map(function (g) {
      return '<button class="grade g-' + g[0] + '" data-act="grade" data-arg="' + g[0] + '"><b>' + g[1] + '</b><small>' + SRS.label(iv[g[0]]) + '</small></button>';
    }).join('');
    return '<div class="train">' + sHead('Карточка', favBtn(w.id)) +
      '<div class="flip enter" id="flip"><div class="flip-inner">' +
        '<div class="face front" data-act="flip" role="button" tabindex="0" aria-label="Перевернуть карточку">' +
          '<span class="tag card-tag">' + kind + ' · ' + esc(w.level) + '</span>' + front + '</div>' +
        '<div class="face back">' + backHtml(w) + '</div>' +
      '</div></div>' +
      '<div class="actions" id="act-front"><button class="flip-btn" data-act="flip">' + I.rotate + 'Перевернуть</button></div>' +
      '<div class="actions hidden" id="act-back"><div class="grades">' + grades + '</div></div>' +
    '</div>';
  }

  function backHtml(w) {
    if (w.alltag) return termBackHtml(w);
    var pl = w.plOnly ? 'только мн. ч.' : w.plural ? 'мн. ч. <b lang="de">die ' + esc(w.plural) + '</b>' : '';
    var at = S.settings.showAT && w.at
      ? '<div class="at-box"><span class="at">AT</span><span>в Австрии: <b lang="de" style="font-weight:600">' + atHtml(w.at) + '</b></span></div>' : '';
    var ex = w.exDe
      ? '<div class="example"><div class="small muted">Пример</div>' +
        '<div class="example-de"><span lang="de">' + esc(w.exDe) + '</span>' +
        '<button class="sp" data-act="say-ex" data-arg="' + esc(w.id) + '" aria-label="Озвучить пример">' + I.speakerSm + '</button></div>' +
        (w.exRu ? '<div class="muted" style="font-size:15px">' + esc(w.exRu) + '</div>' : '') + '</div>'
      : '';
    var sit = w.situation
      ? '<div class="example"><div class="small muted">Ситуация</div><div style="font-size:15px;font-weight:500" lang="de">' + esc(w.situation) + '</div>' +
        (w.situationRu ? '<div class="muted" style="font-size:14px">' + esc(w.situationRu) + '</div>' : '') + '</div>' : '';
    var topic = TOPIC[w.topic] ? TOPIC[w.topic].ru : '';
    var long = w.pos === 'phrase' && w.de.length > 22;
    return '<div class="back-body"><div class="back-head"><div style="min-width:0">' +
        '<div class="back-word' + (long ? ' long' : '') + '" lang="de" data-fit="' + (long ? 18 : 22) + '">' + deHtml(w) +
          (w.atMain && S.settings.showAT ? '<span class="at-badge">AT</span>' : '') + '</div>' +
        (pl ? '<div class="back-plural">' + pl + '</div>' : '') + '</div>' +
        '<button class="sp" data-act="say" data-arg="' + esc(w.id) + '" aria-label="Озвучить">' + I.speakerSm + '</button></div>' +
      '<div class="divider"></div>' +
      '<div class="back-ru">' + esc(w.ru) + '</div>' +
      (topic ? '<div class="small muted" style="margin-top:-8px">' + esc(topic) + ' · ' + esc(w.level) + '</div>' : '') + at + sit + ex + '</div>';
  }

  /** The two sides of a pair and the questions about it: a term and the plain word for a patient,
      an abbreviation and its full form. */
  var PAIR_LABEL = {
    term: ['Fachsprache · как говорят врачи', 'Für Patienten · как сказать пациенту', 'Как сказать это пациенту?', 'Назовите термин и как сказать пациенту'],
    abbr: ['Abkürzung · как пишут и говорят', 'Ausgeschrieben · полностью', 'Что означает это сокращение?', 'Назовите сокращение и что оно значит'],
    colloq: ['So sagen Patienten · разговорное', 'Hochdeutsch · как в учебнике', 'Как это сказать литературно?', 'Как это говорят пациенты?']
  };
  function pairLabel(w) { return PAIR_LABEL[w.type] || PAIR_LABEL.term; }

  /** A pair: how doctors say it (top) and how to say it to a patient (bottom), or an abbreviation and its full form. */
  function termBackHtml(w) {
    var lb = pairLabel(w);
    return '<div class="term-back">' +
      '<div class="half"><div class="term-label">' + lb[0] + '</div>' +
        '<div class="word-row" style="justify-content:space-between"><div class="back-word" lang="de" data-fit="22">' + deHtml(w) + '</div>' +
          '<button class="sp" data-act="say" data-arg="' + esc(w.id) + '" aria-label="Озвучить термин">' + I.speakerSm + '</button></div>' +
        (w.exDe ? '<div class="ex-line"><span lang="de">' + esc(w.exDe) + '</span>' +
          '<button class="sp sm" data-act="say-ex" data-arg="' + esc(w.id) + '" aria-label="Озвучить пример">' + I.speakerSm + '</button></div>' +
          (w.exRu ? '<div class="small muted">' + esc(w.exRu) + '</div>' : '') : '') + '</div>' +
      '<div class="term-sep"><span>' + I.swap + '</span></div>' +
      '<div class="half al"><div class="term-label al">' + lb[1] + '</div>' +
        '<div class="word-row" style="justify-content:space-between"><div class="back-word" lang="de" data-fit="22">' + atHtml(w.alltag) + '</div>' +
          '<button class="sp" data-act="say-part" data-arg="al:' + esc(w.id) + '" aria-label="Озвучить слово для пациента">' + I.speakerSm + '</button></div>' +
        '<div class="back-ru" style="font-size:19px">' + esc(w.ru) + '</div>' +
        (w.alEx ? '<div class="ex-line"><span lang="de">„' + esc(w.alEx) + '“</span>' +
          '<button class="sp sm" data-act="say-part" data-arg="alex:' + esc(w.id) + '" aria-label="Озвучить фразу для пациента">' + I.speakerSm + '</button></div>' +
          (w.alExRu ? '<div class="small muted">' + esc(w.alExRu) + '</div>' : '') : '') + '</div>' +
    '</div>';
  }

  function flip() {
    if (!sess || sess.flipped) return;
    sess.flipped = true;
    document.getElementById('flip').classList.add('flipped');
    document.getElementById('act-front').classList.add('hidden');
    document.getElementById('act-back').classList.remove('hidden');
    var it = sess.items[sess.i];
    if (it.dir === 'ru-de' && S.settings.autoSpeak) Speech.play(BY[it.id]);
  }

  function gradeCard(g) {
    if (!sess || !sess.flipped) return;
    var it = sess.items[sess.i], w = BY[it.id];
    tick();
    var rec = dayRec();
    rec.reviewed++;
    if (g !== 'again') rec.correct++;
    if (!sess.practice) {
      var before = S.progress[w.id];
      var wasNew = !before || !before.lastSeen;
      S.progress[w.id] = SRS.grade(before, g, today());
      if (wasNew) rec.new++;
      else if (it.kind === 'review' && !it.again) rec.revDone = (rec.revDone || 0) + 1;
    }
    noteResult(w, g !== 'again');
    if (g === 'again') {
      sess.items.splice(SRS.againIndex(sess.i, sess.items.length), 0, { id: w.id, kind: it.kind, again: true, dir: it.dir });
    }
    save();
    next();
  }

  // ---------------------------------------------------------------- actions

  var ACT = {
    tab: function (arg) { ui.tab = arg; ui.pages = []; render(); var sc = document.getElementById('scroll'); if (sc) sc.scrollTop = 0; },
    'start-cards': function () { startCards(); },
    'start-quiz': function (arg) { startQuiz(arg); },
    'start-articles': function () { startArticles(); },
    'start-write': function () { startWrite(); },
    'start-cloze': function () { startCloze(); },
    'start-listen': function () { startListen(); },
    'start-set': startSet,
    'start-body': function () { startBody(); },
    'start-situation': function () { startSituation(); },
    'start-term': function () { startTerm(); },
    'sit-answer': answerSituation,
    'sit-tr': function () { if (sess) { sess.showTr = !sess.showTr; render(); } },
    'report-ru': function () { if (sess) { sess.showRu = !sess.showRu; render(); } },
    'open-phrases': function () { openPage({ name: 'phrases' }); },
    'phr-group': function (arg) { ui.phr.group = arg; render(); },
    'open-say': function (arg) {
      ui.sayTurned = false;
      openPage({ name: 'say', key: arg });
      ACT['say-phrase'](arg);
    },
    'say-phrase': function (arg) { var p = phraseByKey(arg); if (p) Speech.play(BY[p.id], p.part); },
    'say-turn': function () { ui.sayTurned = !ui.sayTurned; render(); },
    'open-deck': function (arg) { openPage({ name: 'deck', id: arg }); },
    'deck-toggle': function (arg) {
      if (S.settings.off[arg]) delete S.settings.off[arg]; else S.settings.off[arg] = true;
      save();
      render();
      toast(S.settings.off[arg] ? 'Набор выключен' : 'Набор включён');
    },
    'deck-start': function (arg) { startCards(0, arg); },
    'deck-listen': function (arg) {
      startListen(SRS.shuffle(visibleWords().filter(function (w) { return w.topic === arg && recorded(w); })).slice(0, 10));
    },
    'open-body': function () { openPage({ name: 'body' }); },
    'body-view': function (arg) { ui.bodyView = arg; render(); },
    'body-tap': bodyTap,
    'pic-say': function (arg) { Speech.play(BY[arg]); },
    'open-pain': function () { openPage({ name: 'pain' }); },
    'pain-pick': function (arg) {
      ui.painN = +arg;
      render();
      var a = painAnswer(+arg);
      if (a) Speech.play(a);
    },
    'pain-practice': function () { startPractice(PAIN.concat(PAIN_KINDS).map(function (w) { return w.id; })); },
    'say-part': function (arg) {
      var i = arg.indexOf(':'), part = i < 0 ? arg : arg.slice(0, i), id = i < 0 ? '' : arg.slice(i + 1);
      Speech.play(BY[id] || (sess && BY[sess.items[sess.i].id]), part);
    },
    answer: answerTest,
    'type-key': typeKey,
    'check-typed': checkTyped,
    fav: function (arg, el) {
      if (S.favs[arg]) delete S.favs[arg]; else S.favs[arg] = 1;
      save();
      if (sess && el) { // keep the card as it is (it may be turned over)
        var on = !!S.favs[arg];
        el.classList.toggle('on', on);
        el.setAttribute('aria-pressed', on);
        el.querySelector('svg').setAttribute('fill', on ? 'currentColor' : 'none');
      } else render();
      toast(S.favs[arg] ? 'Добавлено в избранное' : 'Убрано из избранного');
    },
    'open-settings': function () { openPage({ name: 'settings' }); },
    'stats-period': function (arg) { ui.stats.period = arg; render(); },
    next: function () { if (sess && sess.answered != null) next(); },
    article: answerArticle,
    home: function () { sess = null; render(); },
    'repeat-mistakes': repeatMistakes,
    'more-new': function () { startCards(5); },
    quit: function () { var n = sess.res.answers; sess = null; render(); if (n) toast('Прогресс сохранён'); },
    flip: flip,
    grade: gradeCard,
    say: function (arg) { Speech.play(BY[arg] || (sess && item(sess.items[sess.i].id))); },
    'start-numbers': function () { startNumbers(); },
    'open-dialogs': function () { openPage({ name: 'dialogs' }); },
    'open-reports': function () { openPage({ name: 'reports' }); },
    'start-report': startReport,
    'report-answer': answerReport,
    'start-dialog': startDialog,
    'say-line': function (arg) { Speech.play(item(arg)); },
    'num-key': numKey,
    'num-check': checkNumber,
    'say-ex': function (arg) { Speech.play(BY[arg] || (sess && BY[sess.items[sess.i].id]), 'ex'); },
    back: function () { ui.pages.pop(); render(); },
    'dict-topic': function (arg) { ui.dict.topic = arg; render(); },
    'dict-filter': function (arg) { ui.dict.filter = ui.dict.filter === arg ? '' : arg; render(); },
    'open-word': function (arg) { openPage({ name: 'word', id: arg }); },
    'add-word': function () { openPage({ name: 'edit', id: null }); },
    'edit-word': function (arg) { openPage({ name: 'edit', id: arg }); },
    'form-set': formSet,
    'save-word': saveWord,
    'open-bulk': function () { ui.pages.pop(); openPage({ name: 'bulk' }); },
    'bulk-add': bulkAdd,
    'hide-word': function (arg) {
      var p = S.progress[arg] || SRS.fresh();
      p.hidden = !p.hidden;
      S.progress[arg] = p;
      save();
      render();
      toast(p.hidden ? 'Карточка скрыта из занятий' : 'Карточка снова в занятиях');
    },
    'reset-word': function (arg) {
      if (!confirm('Сбросить прогресс этой карточки? Она снова станет новой.')) return;
      var hidden = S.progress[arg] && S.progress[arg].hidden;
      delete S.progress[arg];
      if (hidden) S.progress[arg] = Object.assign(SRS.fresh(), { hidden: true });
      save();
      render();
    },
    'delete-word': function (arg) {
      if (!confirm('Удалить эту карточку?')) return;
      S.custom = S.custom.filter(function (c) { return c.id !== arg; });
      delete S.progress[arg];
      save();
      rebuild();
      ui.pages.pop();
      render();
      toast('Карточка удалена');
    },
    'restore-word': function (arg) {
      if (!confirm('Вернуть карточку как в наборе? Ваши правки пропадут.')) return;
      delete S.edits[arg];
      save();
      rebuild();
      render();
    },
    'open-backup': function () { openPage({ name: 'backup' }); },
    'copy-export': copyExport,
    'share-export': shareExport,
    'do-import': doImport,
    set: setSetting,
    step: stepSetting,
    'test-voice': function () { Speech.play(BASE.m_wie_geht_es_ihnen_heute || DATA.WORDS[0]); },
    'test-voice-own': function () { Speech.say('Guten Tag! Wie geht es Ihnen?'); }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (!fn) return;
    e.preventDefault();
    if (el.getAttribute('data-act') === 'flip' && sess && sess.flipped) return;
    fn(el.getAttribute('data-arg'), el, e);
  });

  document.addEventListener('input', function (e) {
    var kind = e.target.getAttribute && e.target.getAttribute('data-input');
    if (kind === 'dict-q') {
      ui.dict.q = e.target.value;
      document.getElementById('dict-list').innerHTML = dictList();
    } else if (kind === 'phr-q') {
      ui.phr.q = e.target.value;
      document.getElementById('phr-list').innerHTML = phraseList();
    } else if (kind === 'typed') {
      if (sess) sess.typed = e.target.value;
    } else if (kind === 'bulk') {
      topPage().text = e.target.value;
      document.getElementById('bulk-count').textContent = bulkCount(parseBulk(e.target.value));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (sess && sess.mode === 'numbers' && !sess.done && !(e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { // a computer keyboard on the keypad
      if (sess.answered == null && /^[0-9\/,.:]$/.test(e.key)) { numKey(e.key); e.preventDefault(); return; }
      if (sess.answered == null && e.key === 'Backspace') { numKey('del'); e.preventDefault(); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (sess.answered == null) checkNumber(); else next(); return; }
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.id === 'typed' && e.key === 'Enter') {
      e.preventDefault();
      if (sess && sess.answered == null) checkTyped(); else if (sess && sess.answered != null) next();
    } else if (e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.getAttribute('data-act') === 'flip') {
      e.preventDefault();
      flip();
    }
  });
  // the umlaut keys must not take the focus from the field (the keyboard would close)
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.keys button')) e.preventDefault(); });
  document.addEventListener('touchstart', function (e) { // iPhone: type on touch, so the field keeps the keyboard open
    var b = e.target.closest && e.target.closest('.keys button');
    if (!b) return;
    e.preventDefault();
    typeKey(b.getAttribute('data-arg'));
  }, { passive: false });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save();
    else if (!sess) render(); // a new day may have started
  });
  window.addEventListener('resize', fitText);

  // ---------------------------------------------------------------- start

  load();
  rebuild();
  applyTheme();
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', applyTheme);
  Speech.init();
  render();

  // offline work (GitHub Pages / localhost) and fewer chances that iOS clears the data
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* works online without it */ });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  // for tests in the browser console
  window.WK = {
    state: function () { return S; },
    words: function () { return WORDS; },
    speech: Speech,
    render: render,
    start: function (mode, arg) { ACT[mode](arg); },
    cards: function (ids, dir) {
      sess = newSession('cards', ids.map(function (id) { return { id: id, kind: 'review', dir: dir || 'de-ru' }; }));
      show();
    }
  };
})();
