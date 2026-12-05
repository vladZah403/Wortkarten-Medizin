# Wortkarten Medizin

German for medical and nursing staff in Austria (Pflege, Pflegeassistenz,
doctors), level B1–C1, with Russian translations. Flash cards with spaced
repetition plus practice modes made for the ward: what to say to a patient,
the body diagram, doctors' terms and plain words, the pain scale.
A web app (PWA): no server, no account, no App Store, works offline.

> **A language trainer, not a medical reference.** The cards teach the words
> and phrases for talking to patients and colleagues. They contain no doses
> and no treatment schemes. Every card has a `checked` flag: none is checked
> by a medical professional yet, and the app shows how many are.

## Features

- Decks that can be switched on and off; a deck that is off stays out of
  lessons and tests and keeps its progress
- Cards with a simplified SM-2 schedule (Again / Hard / Good / Easy); the
  study day starts at 04:00; overdue reviews first, then new cards up to the
  daily limit
- **Situation → phrase**: a situation on the ward in German (the Russian
  translation behind a button), three phrases to choose from; the wrong ones use the informal *du* or mean something else, and the
  app explains why after the answer
- **Picture → word**: a spot on the body diagram (front, back, face, organs)
  or an illustration, four German words to choose from; an organ is asked
  either as its picture or as its place in the body; an explore screen
  where a tap on the diagram says the name
- **Term ↔ plain words**: *die Hypertonie* ↔ *der hohe Blutdruck*, both ways,
  with a sentence for the patient
- **Deeper terms (B2–C1)**: three decks of about 100 terms from discharge
  letters and reports: anatomy (*der Larynx* = *der Kehlkopf*, *der Lien*,
  *das Duodenum*), diagnoses (*die Herzinsuffizienz*, *die Cholelithiasis*,
  *der Diskusprolaps*, *das Delir*) and diagnostics and therapy
  (*die Koronarangiographie*, *die Endoprothese*, *die Radiatio*); 36 of them
  with a Servier picture
- **Pain scale** 0–10 with colours: the question, the patient's answers and
  the kinds of pain
- **Abbreviations**: RR, BZ, SpO2, i.v., p.o., b.B., ZVK, PEG, Z.n., V.a., o.B.,
  DGKP, PFA, NAW and more, recorded the way they are said on the ward and
  written out
- **How patients speak**: colloquial and Austrian words you hear on the ward
  (Kreuzweh, Gnack, speiben, Häusl, Patschen, Sessel = chair, Jänner,
  *Ich habe Zucker*, *Mir tut der ganze Fuß weh* = the whole leg) with the
  textbook word
- **Dialogues**: six conversations step by step (admission, a morning on the
  ward, taking blood, abdominal pain in the emergency room, a fall,
  discharge); the patient's lines are recorded, your turns are situation
  cards with the right phrase and two wrong ones
- **Pflegebericht**: five short nursing reports (night shift, morning care,
  a fall, a dressing change, admission) with gaps; the choices are words
  that are easy to mix up (*Infektion / Injektion / Inspektion*); at the end
  the whole report is read aloud
- **Phrasebook**: every phrase for patients, searchable; a tap shows it big
  on the screen and plays it, and it can be turned upside down for a patient
  across the table
- **Numbers by ear**: blood pressure, pulse, temperature, saturation, blood
  sugar, times (with Austrian *dreiviertel neun*), room numbers and dates of
  birth (*Jänner*, *Feber*) are read aloud and typed on a big keypad
- Tests, an articles drill, writing, gap filling and listening, as in
  Wortkarten
- Recorded pronunciation (a neural voice, Piper TTS) of every card, example
  and plain-word sentence; own cards use the phone's German voice
- The polite *Sie* form with *bitte* everywhere staff speak to a patient;
  Austrian words (Spital, Rettung, e-card) where they differ
- Light and dark theme, statistics, favourites, own cards, backup as JSON

All data stays in the browser's `localStorage` under the key
`wortkarten-medizin.v1`. The decks are part of the code, so updating them
keeps the progress.

## Image credits

Illustrations of organs, bones and equipment: **Image adapted from Servier
Medical Art (https://smart.servier.com/), licensed under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/).** The pictures were cropped,
resized and converted to WebP; `js/data.js` (`IMAGES`) lists the original file
of each one. The body diagram, the icons and the recordings are the app's own.

## Install on iPhone

1. Open the GitHub Pages link in Safari.
2. Share → Add to Home Screen.
3. Start it from the icon from now on: it has its own storage and works in
   airplane mode.

## Publish (GitHub Pages)

Repository Settings → Pages → Deploy from a branch → `main`, `/ (root)`.
The site is a set of static files; no build step.

When releasing a new version, change `VERSION` in `sw.js` and in `js/app.js`
so installed apps drop the old cache. After new cards are added, run
`tools/make_audio.py`; if existing recordings or pictures changed, also
change `AUDIO` in `sw.js`.

## Develop

```
python -m http.server 8765
```

Open http://127.0.0.1:8765/ (390×844 in the browser's device mode is the
iPhone size).

| File | What |
|---|---|
| `index.html`, `style.css` | page and design (light and dark theme) |
| `js/app.js` | screens, sessions, storage |
| `js/srs.js` | spaced repetition, study days, test options |
| `js/data.js` | the decks, one line per card, and the picture sources |
| `js/body.js` | the SVG body diagram and its spots |
| `sw.js`, `manifest.webmanifest`, `icons/` | offline work and the Home Screen icon |
| `img/` | Servier Medical Art pictures (WebP) |
| `audio/` | recordings: `<id>.mp3`, `<id>.ex.mp3`, `<id>.al.mp3`, `<id>.alex.mp3`; `n_<id>.mp3` for numbers by ear, `d_<id>.mp3` for the patients in the dialogues, `r_<id>.mp3` for the reports |
| `tools/make_audio.py` | records new or changed cards (setup in the file) |

### Card lines in `js/data.js`

```
words      level|kind|word|plural|Russian|example DE|example RU|Austrian variant|extra
situation  level|s|phrase|Russian|situation DE|situation RU|wrong 1|why|wrong 2|why|extra
term pair  level|t|term|plain word|Russian|example|its Russian|patient sentence|its Russian|extra
short      level|k|abbreviation|written out|Russian|example DE|example RU|extra
patients   level|u|what patients say|textbook German|Russian|patient sentence|its Russian|extra
```

Dialogues (`DIALOGS_RAW`): lines `P|patient German|Russian|how to read it` and
`S|the phrase of a situation card|what happens (DE)|(RU)`.

Pflegebericht (`REPORTS_RAW`): the text with gaps `{right|wrong|wrong}`.

Numbers by ear (`NUMBERS_RAW`): `kind|what is said|answer|Russian|how to read it|note`;
answer variants are split by `;` (`2:30;14:30`).

`extra` is `key=value;…`: `zone` (a spot of `js/body.js`), `img` (a picture
in `img/`), `scale` (pain-scale answer, e.g. `7-8`; `q` for the question),
`pain=1` (a kind of pain), `say` (how an abbreviation is read aloud: `R R`).

## Tests

```
node --test tests/srs.test.js tests/data.test.js
```

`data.test.js` checks the decks: unique ids, filled fields, the *Sie* form,
two explained wrong variants per situation, term pairs, no doses, body
spots and pictures that exist, and a pain scale that covers 0–10 once.
