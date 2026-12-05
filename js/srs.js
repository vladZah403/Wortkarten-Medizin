/* Wortkarten: spaced repetition (simplified SM-2), study days and session helpers.
   Works in the browser (window.SRS) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';

  var DAY_START_HOUR = 4;   // a new study day starts at 04:00 local time
  var LEARNED_DAYS = 21;    // interval from which a word counts as learned
  var HARD_LAPSES = 6;      // forgotten this many times = a "hard" word
  var START_EASE = 2.5;
  var MIN_EASE = 1.3;
  var MAX_INTERVAL = 3650;
  var AGAIN_GAP = 5;        // "Again" brings the card back after this many cards

  // ---- days ---------------------------------------------------------------

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(key) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }

  /** Study day of a moment (YYYY-MM-DD); before 04:00 it is still the previous day. */
  function dayKey(date) {
    var d = new Date((date ? date.getTime() : Date.now()) - DAY_START_HOUR * 3600000);
    return fmt(d);
  }
  function addDays(key, n) { var d = parse(key); d.setDate(d.getDate() + n); return fmt(d); }
  /** Whole days from a to b (b - a). */
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function toDate(key) { return parse(key); }

  // ---- scheduling ---------------------------------------------------------

  function fresh() {
    return { ease: START_EASE, interval: 0, reps: 0, lapses: 0, due: null, lastSeen: null, articleErrors: 0 };
  }

  function goodDays(p) {
    if (p.reps === 0) return 1;
    if (p.reps === 1) return 3;
    return Math.max(p.interval + 1, Math.round(p.interval * p.ease));
  }

  /** Next interval in days for each grade (0 = again, today). */
  function intervals(p) {
    var q = Object.assign(fresh(), p || {});
    var good = Math.min(MAX_INTERVAL, goodDays(q));
    return {
      again: 0,
      hard: Math.min(good, Math.max(1, Math.round(q.interval * 1.2))),
      good: good,
      easy: Math.min(MAX_INTERVAL, Math.max(good + 1, Math.round(good * 1.3)))
    };
  }

  /** Returns a new progress object after a grade: 'again' | 'hard' | 'good' | 'easy'. */
  function grade(p, g, today) {
    var wasNew = !p || !p.lastSeen;
    var q = Object.assign(fresh(), p || {});
    var iv = intervals(q);
    if (g === 'again') {
      q.ease = Math.max(MIN_EASE, q.ease - 0.2);
      if (!wasNew) q.lapses += 1;
      q.reps = 0;
      q.interval = 0;
      q.due = today;
    } else {
      if (g === 'hard') q.ease = Math.max(MIN_EASE, q.ease - 0.15);
      if (g === 'easy') q.ease += 0.15;
      q.interval = iv[g];
      q.reps += 1;
      q.due = addDays(today, q.interval);
    }
    q.ease = Math.round(q.ease * 100) / 100;
    q.lastSeen = today;
    return q;
  }

  function status(p) {
    if (!p || !p.lastSeen) return 'new';
    return p.interval >= LEARNED_DAYS ? 'learned' : 'learning';
  }
  function isHard(p) { return !!p && (p.lapses || 0) >= HARD_LAPSES; }
  function isDue(p, today) { return !!p && !!p.lastSeen && !!p.due && p.due <= today; }

  /** Short label for an interval, as under the grade buttons. */
  function label(days) {
    if (days <= 0) return '< 1 мин';
    if (days < 30) return days + ' дн.';
    if (days < 365) return Math.round(days / 30) + ' мес.';
    return String(Math.round(days / 36.5) / 10).replace('.', ',') + ' г.';
  }

  // ---- queue of the day ---------------------------------------------------

  /** Overdue reviews (oldest first), then new words up to the daily limit.
      opts: today, newPerDay, reviewLimit, newDoneToday. Words added with "learn now"
      today (w.now === today) come first and do not count against the limit. */
  function buildQueue(words, progress, opts) {
    var today = opts.today;
    var reviews = [], now = [], fresh = [];
    words.forEach(function (w) {
      var p = progress[w.id];
      if (p && p.hidden) return;
      if (isDue(p, today)) { reviews.push(w); return; }
      if (p && p.lastSeen) return;
      if (w.now === today) { now.push(w); return; }
      if (w.from && w.from > today) return;
      if (opts.level && opts.level !== 'all' && w.level !== opts.level && !w.custom) return; // own words: always
      fresh.push(w);
    });
    reviews.sort(function (a, b) {
      var pa = progress[a.id], pb = progress[b.id];
      if (pa.due !== pb.due) return pa.due < pb.due ? -1 : 1;
      return pa.interval - pb.interval;
    });
    var left = Math.max(0, (opts.newPerDay || 0) - (opts.newDoneToday || 0));
    return {
      reviews: reviews.slice(0, opts.reviewLimit == null ? reviews.length : opts.reviewLimit),
      news: now.concat(fresh.slice(0, left))
    };
  }

  /** Where a card answered "Again" goes back in: AGAIN_GAP cards later, or at the end. */
  function againIndex(current, length) { return Math.min(length, current + 1 + AGAIN_GAP); }

  // ---- tests --------------------------------------------------------------

  function shuffle(list, rnd) {
    var a = list.slice();
    rnd = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /** n answer options for a word: the word itself plus distractors from the same topic and
      part of speech (then the same part of speech, then anything). textOf gives what the
      button shows; options never repeat that text. */
  function options(word, pool, n, textOf, rnd) {
    var seen = {};
    seen[textOf(word)] = true;
    var picked = [word];
    var tiers = [
      pool.filter(function (w) { return w.topic === word.topic && w.pos === word.pos; }),
      pool.filter(function (w) { return w.pos === word.pos; }),
      pool
    ];
    for (var t = 0; t < tiers.length && picked.length < n; t++) {
      var cand = shuffle(tiers[t], rnd);
      for (var i = 0; i < cand.length && picked.length < n; i++) {
        var key = textOf(cand[i]);
        if (!key || seen[key]) continue;
        seen[key] = true;
        picked.push(cand[i]);
      }
    }
    return shuffle(picked, rnd);
  }

  /** Nouns for the articles drill: studied ones first, more often those with article
      errors, then new nouns if there are too few. */
  function articleWords(words, progress, n, rnd) {
    rnd = rnd || Math.random;
    var nouns = words.filter(function (w) {
      var p = progress[w.id];
      return w.pos === 'noun' && !w.plOnly && /^(der|die|das)$/.test(w.article) && !(p && p.hidden);
    });
    var studied = nouns.filter(function (w) { return status(progress[w.id]) !== 'new'; });
    var rest = nouns.filter(function (w) { return status(progress[w.id]) === 'new'; });
    var out = weighted(studied, function (w) { return 1 + 3 * ((progress[w.id] || {}).articleErrors || 0); }, n, rnd);
    if (out.length < n) out = out.concat(shuffle(rest, rnd).slice(0, n - out.length));
    return out;
  }

  function weighted(list, weightOf, n, rnd) {
    var items = list.map(function (w) { return { w: w, k: Math.pow(rnd(), 1 / weightOf(w)) }; });
    items.sort(function (a, b) { return b.k - a.k; });
    return items.slice(0, n).map(function (x) { return x.w; });
  }

  // ---- typed answers ------------------------------------------------------

  function simplify(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[.,!?;:"„“»«()]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function translit(s) { return s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); }
  function distance(a, b) {
    if (a === b) return 0;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function near(a, b) {
    var x = translit(a), y = translit(b), allowed = y.length >= 9 ? 2 : y.length >= 4 ? 1 : 0;
    return distance(x, y) <= allowed;
  }

  /** Checks a typed German answer. ok: counts as right; note: exact | at | umlaut | typo
      (right) or noArticle | article | wrong | empty (wrong). */
  function checkTyped(input, word) {
    var got = simplify(input), main = simplify((word.article ? word.article + ' ' : '') + word.de);
    var res = function (ok, note) { return { ok: ok, note: note, expected: (word.article ? word.article + ' ' : '') + word.de }; };
    if (!got) return res(false, 'empty');
    if (got === main) return res(true, 'exact');
    if (word.at && got === simplify(word.at)) return res(true, 'at');
    if (translit(got) === translit(main)) return res(true, 'umlaut');
    if (word.article) {
      var noun = simplify(word.de), m = /^(der|die|das) (.+)$/.exec(got);
      if (!m && near(got, noun)) return res(false, 'noArticle');
      if (m && m[1] !== word.article && near(m[2], noun)) return res(false, 'article');
    }
    if (near(got, main)) return res(true, 'typo');
    return res(false, 'wrong');
  }

  // ---- sentences with a gap -----------------------------------------------

  var UML = { a: 'ä', o: 'ö', u: 'ü' };

  /** Finds the word in its example: { before, gap, after } or null (e.g. a split verb). */
  function cloze(word) {
    var ex = word.exDe;
    if (!ex) return null;
    var split = function (i, len) { return { before: ex.slice(0, i), gap: ex.slice(i, i + len), after: ex.slice(i + len) }; };
    // a phrase is found without its closing mark: "Tschüss!" in "Tschüss, bis morgen!"
    var base = word.de.toLowerCase().replace(/^sich /, '').replace(/[\s.!?…]+$/, '');
    if (!base || base.indexOf('…') >= 0) return null;
    if (/\s/.test(base)) {
      var at = ex.toLowerCase().indexOf(base);
      return at >= 0 ? split(at, base.length) : null;
    }
    var test;
    if (word.pos === 'verb') {
      var stem = base.replace(/e?n$/, '');
      var stem2 = stem.replace(/[aou]/, function (c) { return UML[c]; });
      if (stem.length < 3) return null;
      test = function (t) {
        var core = t.indexOf('ge') === 0 && t.length > stem.length + 2 ? t.slice(2) : t;
        return [t, core].some(function (x) { return (x.indexOf(stem) === 0 || x.indexOf(stem2) === 0) && x.length <= stem.length + 4; });
      };
    } else {
      var forms = [base].concat(word.plural ? [word.plural.toLowerCase()] : []);
      test = function (t) { return forms.some(function (f) { return t.indexOf(f) === 0 && t.length - f.length <= 3; }); };
    }
    var re = /[A-Za-zÄÖÜäöüß-]+/g, m;
    while ((m = re.exec(ex))) {
      if (test(m[0].toLowerCase())) return split(m.index, m[0].length);
    }
    return null;
  }

  // ---- streak -------------------------------------------------------------

  function activeDays(history) {
    var set = {};
    (history || []).forEach(function (h) { if (h.reviewed > 0) set[h.date] = true; });
    return set;
  }

  /** Days in a row with at least one answer, ending today (or yesterday if today is not done yet). */
  function streak(history, today) {
    var set = activeDays(history);
    var d = set[today] ? today : addDays(today, -1);
    var n = 0;
    while (set[d]) { n++; d = addDays(d, -1); }
    return n;
  }

  function bestStreak(history) {
    var days = Object.keys(activeDays(history)).sort();
    var best = 0, run = 0, prev = null;
    days.forEach(function (d) {
      run = prev && diffDays(prev, d) === 1 ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    });
    return best;
  }

  var api = {
    DAY_START_HOUR: DAY_START_HOUR, LEARNED_DAYS: LEARNED_DAYS, HARD_LAPSES: HARD_LAPSES, AGAIN_GAP: AGAIN_GAP,
    dayKey: dayKey, addDays: addDays, diffDays: diffDays, toDate: toDate,
    fresh: fresh, intervals: intervals, grade: grade, status: status, isHard: isHard, isDue: isDue, label: label,
    buildQueue: buildQueue, againIndex: againIndex, shuffle: shuffle, options: options, articleWords: articleWords,
    streak: streak, bestStreak: bestStreak, checkTyped: checkTyped, cloze: cloze, distance: distance
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRS = api;
})(this);
