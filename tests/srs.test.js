// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const SRS = require('../js/srs.js');

test('the day starts at 04:00', () => {
  assert.equal(SRS.dayKey(new Date(2026, 11, 5, 3, 59)), '2026-12-04');
  assert.equal(SRS.dayKey(new Date(2026, 11, 5, 4, 0)), '2026-12-05');
  assert.equal(SRS.addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(SRS.diffDays('2026-03-28', '2026-03-31'), 3); // across a DST change
});

test('always "good" gives 1, 3, 8, 20, 50 days', () => {
  let p = null;
  const got = [];
  for (let i = 0; i < 5; i++) {
    p = SRS.grade(p, 'good', '2026-12-05');
    got.push(p.interval);
  }
  assert.deepEqual(got, [1, 3, 8, 20, 50]);
  assert.equal(p.ease, 2.5);
});

test('again: back today, reps reset, lapse counted only for a studied word', () => {
  let p = SRS.grade(null, 'again', '2026-12-05');
  assert.equal(p.lapses, 0);
  assert.equal(p.due, '2026-12-05');
  assert.equal(SRS.status(p), 'learning');
  p = SRS.grade(p, 'good', '2026-12-05');
  p = SRS.grade(p, 'good', '2026-12-06');
  p = SRS.grade(p, 'again', '2026-12-09');
  assert.equal(p.lapses, 1);
  assert.equal(p.reps, 0);
  assert.equal(p.interval, 0);
  assert.equal(p.ease, 2.1); // 2.5 - 0.2 (first again was on a new word) - 0.2
});

test('hard, easy and the ease limits', () => {
  const p = { ease: 2.5, interval: 8, reps: 3, lapses: 0, due: '2026-12-05', lastSeen: '2026-11-27' };
  const iv = SRS.intervals(p);
  assert.deepEqual(iv, { again: 0, hard: 10, good: 20, easy: 26 });
  assert.equal(SRS.grade(p, 'hard', '2026-12-05').ease, 2.35);
  assert.equal(SRS.grade(p, 'easy', '2026-12-05').ease, 2.65);
  let q = p;
  for (let i = 0; i < 20; i++) q = SRS.grade(q, 'again', '2026-12-05');
  assert.equal(q.ease, 1.3);
  assert.ok(SRS.isHard(q));
  // hard never beats good, even at the lowest ease
  const low = { ease: 1.3, interval: 10, reps: 4, lastSeen: 'x' };
  const l = SRS.intervals(low);
  assert.ok(l.hard <= l.good && l.good < l.easy);
});

test('learned from 21 days', () => {
  assert.equal(SRS.status(null), 'new');
  assert.equal(SRS.status({ interval: 20, lastSeen: 'x' }), 'learning');
  assert.equal(SRS.status({ interval: 21, lastSeen: 'x' }), 'learned');
});

test('queue: overdue first (oldest first), then new up to the limit', () => {
  const words = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id }));
  const progress = {
    a: { due: '2026-12-05', interval: 3, lastSeen: 'x' },
    b: { due: '2026-12-01', interval: 1, lastSeen: 'x' },
    c: { due: '2026-12-09', interval: 8, lastSeen: 'x' },
    d: { hidden: true }
  };
  const q = SRS.buildQueue(words, progress, { today: '2026-12-05', newPerDay: 10, reviewLimit: 100, newDoneToday: 9 });
  assert.deepEqual(q.reviews.map(w => w.id), ['b', 'a']);
  assert.deepEqual(q.news.map(w => w.id), ['e']);
});

test('queue: custom words wait until tomorrow unless "learn now"', () => {
  const words = [{ id: 'x', from: '2026-12-06' }, { id: 'y', now: '2026-12-05' }, { id: 'z' }];
  const q = SRS.buildQueue(words, {}, { today: '2026-12-05', newPerDay: 0, reviewLimit: 100 });
  assert.deepEqual(q.news.map(w => w.id), ['y']);
});

test('test options: 4 distinct answers, same topic and part of speech first', () => {
  const pool = [];
  for (let i = 0; i < 6; i++) pool.push({ id: 'n' + i, de: 'N' + i, pos: 'noun', topic: 't1' });
  for (let i = 0; i < 6; i++) pool.push({ id: 'v' + i, de: 'v' + i, pos: 'verb', topic: 't1' });
  pool.push({ id: 'dup', de: 'N1', pos: 'noun', topic: 't1' });
  for (let k = 0; k < 50; k++) {
    const opts = SRS.options(pool[0], pool, 4, w => w.de);
    assert.equal(opts.length, 4);
    assert.equal(new Set(opts.map(w => w.de)).size, 4);
    assert.ok(opts.includes(pool[0]));
    assert.ok(opts.every(w => w.pos === 'noun'));
  }
});

test('articles drill skips plural-only and hidden nouns, prefers studied words', () => {
  const words = [
    { id: 'a', pos: 'noun', article: 'der' },
    { id: 'b', pos: 'noun', article: 'die', plOnly: true },
    { id: 'c', pos: 'noun', article: 'das' },
    { id: 'd', pos: 'verb', article: '' },
    { id: 'e', pos: 'noun', article: 'die' }
  ];
  const progress = { c: { lastSeen: 'x', interval: 3 }, e: { hidden: true } };
  const got = SRS.articleWords(words, progress, 5);
  assert.deepEqual(got.map(w => w.id), ['c', 'a']);
});

test('streaks', () => {
  const h = [
    { date: '2026-11-20', reviewed: 5 }, { date: '2026-11-21', reviewed: 5 }, { date: '2026-11-22', reviewed: 5 },
    { date: '2026-12-03', reviewed: 1 }, { date: '2026-12-04', reviewed: 9 }, { date: '2026-12-05', reviewed: 0 }
  ];
  assert.equal(SRS.streak(h, '2026-12-05'), 2);
  assert.equal(SRS.streak(h, '2026-12-06'), 0);
  assert.equal(SRS.bestStreak(h), 3);
});

test('interval labels', () => {
  assert.equal(SRS.label(0), '< 1 мин');
  assert.equal(SRS.label(3), '3 дн.');
  assert.equal(SRS.label(60), '2 мес.');
  assert.equal(SRS.label(500), '1,4 г.');
});

test('queue: new words only from the chosen level, own words and reviews from any', () => {
  const today = '2026-12-05';
  const words = [
    { id: 'a1', level: 'A1' }, { id: 'a2', level: 'A2' }, { id: 'b1', level: 'B1' },
    { id: 'own', level: 'A1', custom: true }, { id: 'old', level: 'A1' }
  ];
  const progress = { old: Object.assign(SRS.fresh(), { reps: 1, interval: 1, due: today, lastSeen: '2026-12-04' }) };
  const q = SRS.buildQueue(words, progress, { today, newPerDay: 10, level: 'A2' });
  assert.deepEqual(q.reviews.map(w => w.id), ['old']);
  assert.deepEqual(q.news.map(w => w.id), ['a2', 'own']);
  const all = SRS.buildQueue(words, progress, { today, newPerDay: 10, level: 'all' });
  assert.deepEqual(all.news.map(w => w.id), ['a1', 'a2', 'b1', 'own']);
});

test('typed answers: article, case, umlauts, small typos, Austrian words', () => {
  const tisch = { de: 'Tisch', article: 'der', pos: 'noun' };
  const note = (s, w) => SRS.checkTyped(s, w).note;
  assert.equal(note('der Tisch', tisch), 'exact');
  assert.equal(note('  Der tisch. ', tisch), 'exact');
  assert.equal(SRS.checkTyped('Tisch', tisch).ok, false);
  assert.equal(note('Tisch', tisch), 'noArticle');
  assert.equal(note('das Tisch', tisch), 'article');
  assert.equal(note('der Tsich', tisch), 'typo');
  assert.equal(SRS.checkTyped('der Tsich', tisch).ok, true);
  assert.equal(note('der Stuhl', tisch), 'wrong');
  assert.equal(note('', tisch), 'empty');
  assert.equal(SRS.checkTyped('x', tisch).expected, 'der Tisch');
  const kartoffel = { de: 'Kartoffel', article: 'die', pos: 'noun', at: 'der Erdapfel' };
  assert.equal(note('der Erdapfel', kartoffel), 'at');
  assert.equal(note('die Kartofel', kartoffel), 'typo');
  const tuer = { de: 'Tür', article: 'die', pos: 'noun' };
  assert.equal(note('die Tuer', tuer), 'umlaut');
  assert.equal(SRS.checkTyped('die Tuer', tuer).ok, true);
  assert.equal(SRS.checkTyped('die Tor', tuer).ok, false); // short words allow no typo
  assert.equal(note('Guten Tag!', { de: 'Guten Tag', pos: 'phrase' }), 'exact');
});

test('cloze: the gap is the word as it stands in the example', () => {
  const gap = (w) => { const c = SRS.cloze(w); return c && c.gap; };
  assert.equal(gap({ de: 'heißen', pos: 'verb', exDe: 'Ich heiße Olga.' }), 'heiße');
  assert.equal(gap({ de: 'Kartoffel', article: 'die', pos: 'noun', exDe: 'Ich kaufe ein Kilo Kartoffeln.' }), 'Kartoffeln');
  assert.equal(gap({ de: 'Entschuldigung', pos: 'phrase', exDe: 'Entschuldigung, wo ist der Bahnhof?' }), 'Entschuldigung');
  const c = SRS.cloze({ de: 'Wohnzimmer', article: 'das', pos: 'noun', exDe: 'Wir sitzen im Wohnzimmer.' });
  assert.equal(c.before + c.gap + c.after, 'Wir sitzen im Wohnzimmer.');
  assert.equal(SRS.cloze({ de: 'abfahren', pos: 'verb', exDe: 'Der Zug fährt um 8 Uhr ab.' }), null); // separable verbs are skipped
  assert.equal(SRS.cloze({ de: 'Tisch', pos: 'noun' }), null);
});

test('every word with an example but a few has a gap', () => {
  const WORDS = require('../js/data.js').WORDS.filter(w => w.type === 'word' || w.type === 'term');
  // separable verbs are skipped on purpose (fährt … ab); of the rest at most 2 % may have no gap
  const separable = /^(ab|an|auf|aus|ein|fern|herunter|los|mit|nach|rein|statt|um|vor|weg|weh|weiter|zurück)[a-zäöüß]{3}/;
  const missing = WORDS.filter(w => w.exDe && !SRS.cloze(w) && !(w.pos === 'verb' && separable.test(w.de)));
  assert.ok(missing.length <= WORDS.length * 0.02, 'no gap for: ' + missing.map(w => w.de).join(', '));
  assert.equal(SRS.cloze({ de: 'Tschüss!', pos: 'phrase', exDe: 'Tschüss, bis morgen!' }).gap, 'Tschüss');
  assert.equal(SRS.cloze({ de: 'Ich hätte gern …', pos: 'phrase', exDe: 'Ich hätte gern zwei Semmeln.' }).gap, 'Ich hätte gern');
});
