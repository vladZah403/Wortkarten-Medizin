// Checks the medical decks for typing mistakes. Run: node --test tests/data.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { TOPICS, WORDS, IMAGES, NUMBERS, DIALOGS, REPORTS } = require('../js/data.js');
const BODY = require('../js/body.js');

const ROOT = path.join(__dirname, '..');
const LEVELS = new Set(['B1', 'B2', 'C1']);
// the informal "du" has no place in what staff say to a patient
const DU = /\b(du|dich|dir|dein|deine|deinen|deinem|deiner|deines)\b/i;
// a language trainer, not a drug reference: no doses
const DOSE = /\b\d+([.,]\d+)?\s?(mg|µg|mcg|ug|IE|I\.E\.|Einheiten)\b/;

test('the decks of the plan and their sizes', () => {
  const plan = { koerper: 60, symptome: 50, anamnese: 40, untersuchung: 40, vitalwerte: 25, medikamente: 40,
    pflege: 50, station: 40, notfall: 25, fachsprache: 60, oesterreich: 20, abkuerzungen: 30, umgangssprache: 30,
    anatomie: 25, krankheiten: 40, eingriffe: 30 };
  assert.deepEqual(TOPICS.map(t => t.id), Object.keys(plan));
  for (const [id, n] of Object.entries(plan)) {
    assert.ok(WORDS.filter(w => w.topic === id).length >= n, id);
  }
  assert.ok(WORDS.filter(w => w.topic === 'notfall' && w.type === 'situation').length >= 15, 'emergency situations');
});

test('every deck has cards and every card has a deck', () => {
  const ids = new Set(TOPICS.map(t => t.id));
  assert.equal(ids.size, TOPICS.length, 'deck ids are unique');
  for (const t of TOPICS) {
    assert.ok(t.de && t.ru && t.about, t.id + ': name and description');
    assert.ok(WORDS.some(w => w.topic === t.id), t.id + ' is empty');
  }
  for (const w of WORDS) assert.ok(ids.has(w.topic), w.id);
});

test('ids are unique and short', () => {
  const seen = new Set();
  for (const w of WORDS) {
    assert.ok(!seen.has(w.id), 'twice: ' + w.id);
    seen.add(w.id);
    assert.match(w.id, /^m_[a-z0-9_]+$/);
    assert.ok(w.id.length <= 50, w.id);
  }
});

test('every card is filled in', () => {
  for (const w of WORDS) {
    assert.ok(LEVELS.has(w.level), w.id + ': level ' + w.level);
    assert.ok(w.de.trim() && w.ru.trim(), w.id + ': German and Russian');
    assert.equal(w.de, w.de.trim(), w.id);
    assert.ok(!/  /.test(w.de + w.ru + w.exDe + w.exRu), w.id + ': double space');
    assert.ok(!/[a-zäöüß]/i.test(w.ru.replace(/\b(e-card|ÖGK|EKG|MRT|CT|BMI|COPD)\b/g, '')) || /[а-яё]/i.test(w.ru), w.id + ': Russian side');
    if (w.exDe) assert.ok(w.exRu, w.id + ': example without translation');
    assert.equal(w.checked, false, w.id + ': nothing is checked by a medic yet');
  }
});

test('nouns have an article, phrases do not', () => {
  for (const w of WORDS) {
    if (w.pos === 'noun' && w.type === 'word') assert.ok(w.article || w.plOnly, w.id + ': article');
    if (w.type === 'situation' || w.type === 'phrase') assert.equal(w.article, '', w.id);
  }
});

test('situations: the polite Sie form and two explained wrong variants', () => {
  for (const w of WORDS.filter(x => x.type === 'situation')) {
    assert.ok(w.situation && !/[а-яё]/i.test(w.situation) && !DU.test(w.situation), w.id + ': situation in German');
    assert.ok(w.situationRu && /[а-яё]/i.test(w.situationRu), w.id + ': situation in Russian');
    assert.equal(w.wrong.length, 2, w.id);
    for (const [text, why] of w.wrong) {
      assert.ok(text && why, w.id + ': wrong variant and its reason');
      assert.notEqual(text, w.de, w.id + ': a wrong variant equals the right one');
    }
    assert.notEqual(w.wrong[0][0], w.wrong[1][0], w.id + ': two equal wrong variants');
    assert.ok(!DU.test(w.de), w.id + ': "du" in the right phrase');
  }
});

test('what staff say is polite: no "du" in phrases and examples', () => {
  for (const w of WORDS) {
    if (w.type === 'phrase' && !w.scale && !w.pain) assert.ok(!DU.test(w.de), w.id);
    assert.ok(!DU.test(w.exDe), w.id + ': example');
    if (w.alEx) assert.ok(!DU.test(w.alEx), w.id + ': patient sentence');
  }
});

test('term pairs have both words', () => {
  for (const w of WORDS.filter(x => x.type === 'term')) {
    assert.ok(w.alltag && w.alltag !== w.de, w.id + ': plain word');
    assert.ok(w.exDe && w.alEx, w.id + ': both example sentences');
  }
});

test('no doses or treatment schemes', () => {
  for (const w of WORDS) {
    for (const t of [w.de, w.exDe, w.alEx || '', w.situation || '']) assert.ok(!DOSE.test(t), w.id + ': ' + t);
  }
});

test('body spots and pictures exist', () => {
  for (const w of WORDS) {
    if (w.zone) assert.ok(BODY.zones[w.zone], w.id + ': unknown spot ' + w.zone);
    if (w.img) {
      assert.ok(IMAGES[w.img], w.id + ': picture without a source: ' + w.img);
      assert.ok(fs.existsSync(path.join(ROOT, 'img', w.img + '.webp')), w.id + ': no file img/' + w.img + '.webp');
    }
  }
  for (const [name, im] of Object.entries(IMAGES)) {
    assert.match(im.src, /^https:\/\/smart\.servier\.com\//, name + ': source');
    assert.ok(WORDS.some(w => w.img === name), name + ': picture not used');
  }
  const spots = WORDS.filter(w => w.zone).map(w => w.zone);
  assert.deepEqual(spots.filter((z, i) => spots.indexOf(z) !== i), [], 'one card per spot');
});

test('the pain scale covers 0 to 10 once', () => {
  const scale = WORDS.filter(w => w.scale && w.scale !== 'q');
  if (!scale.length) return;
  assert.equal(WORDS.filter(w => w.scale === 'q').length, 1, 'one question');
  const hits = new Array(11).fill(0);
  for (const w of scale) {
    const [a, b] = String(w.scale).split('-').map(Number);
    for (let n = a; n <= (b === undefined ? a : b); n++) hits[n]++;
  }
  assert.deepEqual(hits, new Array(11).fill(1));
});

test('numbers by ear: known kinds, answers in digits, a recording each', () => {
  const kinds = new Set(['rr', 'puls', 'temp', 'spo2', 'bz', 'af', 'zeit', 'nummer', 'gewicht', 'groesse', 'datum']);
  const ids = new Set();
  assert.ok(NUMBERS.length >= 50);
  for (const n of NUMBERS) {
    assert.ok(!ids.has(n.id), 'unique ' + n.id);
    ids.add(n.id);
    assert.ok(kinds.has(n.kind), n.id + ': kind ' + n.kind);
    assert.ok(n.de && n.ru, n.id + ': text and translation');
    for (const a of n.answer.split(';')) assert.match(a, /^\d+([\/,:.]\d+)*$/, n.id + ': answer ' + a);
    assert.ok(!DU.test(n.de) && !DOSE.test(n.de), n.id + ': ' + n.de);
    // what is written holds the answer's numbers, unless the text says them in words (times)
    if (!/halb|Viertel|viertel/.test(n.de)) {
      // a time without minutes; a date has its month in words
      const nums = n.answer.split(';')[0].match(/\d+/g).filter((d, i) => d !== '00' && !(n.kind === 'datum' && i === 1));
      for (const d of nums) assert.ok(n.de.includes(d) || n.de.includes(String(+d)), n.id + ': ' + d);
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'audio', n.id + '.mp3')), n.id + ': no recording');
  }
});

test('dialogues: every turn is a situation card, every patient line is recorded', () => {
  const byId = new Map(WORDS.map(w => [w.id, w]));
  assert.ok(DIALOGS.length >= 5);
  for (const d of DIALOGS) {
    assert.ok(d.de && d.ru && d.about, d.id + ': names');
    assert.ok(d.steps.length >= 5, d.id + ': at least 5 turns');
    const lines = [].concat(...d.steps.map(s => s.before), d.after);
    for (const s of d.steps) {
      const w = byId.get(s.card);
      assert.ok(w && w.type === 'situation', d.id + ': no situation card "' + s.de + '"');
      assert.ok(s.ctx && s.ctxRu && !DU.test(s.ctx), d.id + ': what happens, in German and Russian');
    }
    for (const p of lines) {
      assert.ok(p.de && /[а-яё]/i.test(p.ru), p.id + ': line and translation');
      assert.ok(fs.existsSync(path.join(ROOT, 'audio', p.id + '.mp3')), p.id + ': no recording');
    }
  }
});

test('Pflegebericht: three different choices per gap, the right one first, a recording', () => {
  assert.ok(REPORTS.length >= 5);
  for (const r of REPORTS) {
    assert.ok(r.de && r.ru && /[а-яё]/i.test(r.textRu), r.id + ': names and translation');
    assert.ok(r.gaps.length >= 5, r.id + ': at least 5 gaps');
    for (const g of r.gaps) {
      assert.equal(g.length, 3, r.id + ': ' + g.join('|'));
      assert.equal(new Set(g).size, 3, r.id + ': equal choices ' + g.join('|'));
      assert.ok(r.full.includes(g[0]), r.id + ': ' + g[0]);
    }
    assert.ok(!/[{}|]/.test(r.full) && !DU.test(r.full) && !DOSE.test(r.full), r.id + ': text');
    assert.ok(fs.existsSync(path.join(ROOT, 'audio', 'r_' + r.id + '.mp3')), r.id + ': no recording');
  }
});

test('organs: every organ on the diagram has a card with a picture', () => {
  const organs = Object.entries(BODY.zones).filter(([, z]) => z.view === 'organs').map(([id]) => id);
  assert.ok(organs.length >= 10);
  for (const id of organs) {
    const w = WORDS.find(x => x.zone === id);
    assert.ok(w, id + ': no card');
    assert.ok(w.img, w.id + ': an organ card also has a picture');
  }
});
