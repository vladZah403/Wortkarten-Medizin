"""Records the medical decks with a neural voice (Piper TTS, works offline).

For every card in js/data.js it writes up to four MP3 files:
    audio/<id>.mp3       the word with its article or the phrase ("die Infusion")
    audio/<id>.ex.mp3    the example sentence
    audio/<id>.al.mp3    a term pair: the plain word for the patient ("der Tropf")
    audio/<id>.alex.mp3  a term pair: the sentence for the patient
    audio/n_<id>.mp3     numbers by ear: a value read aloud ("Der Blutdruck ist 135 zu 85.")
    audio/d_<id>.mp3     dialogues: what the patient says
    audio/r_<id>.mp3     Pflegebericht: the whole report
Only new or changed texts are recorded again (tools/audio-texts.json keeps what
each file says). After a re-recording change AUDIO in sw.js so phones fetch it again.

Setup (once):
    python -m venv %LOCALAPPDATA%\\wortkarten-tts
    %LOCALAPPDATA%\\wortkarten-tts\\Scripts\\python -m pip install piper-tts lameenc
    cd %LOCALAPPDATA%\\wortkarten-tts && mkdir voices && cd voices
    ..\\Scripts\\python -m piper.download_voices de_DE-thorsten-high

Run:
    %LOCALAPPDATA%\\wortkarten-tts\\Scripts\\python tools/make_audio.py
    (--voice PATH.onnx, --force to record everything, --only ID[,ID] for a test)
"""
import argparse
import json
import os
import re
import subprocess
import sys

import lameenc
try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:  # piper-tts before the rename
    from piper import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, "audio")
TEXTS = os.path.join(ROOT, "tools", "audio-texts.json")
DEFAULT_VOICE = os.path.join(os.environ.get("LOCALAPPDATA", ""), "wortkarten-tts", "voices", "de_DE-thorsten-high.onnx")

# cards, then the numbers-by-ear tasks (n_…) and the patients' lines of the dialogues (d_…):
# one file each, read as "say" when given
DUMP = (
    "const {WORDS,NUMBERS,DIALOGS,REPORTS}=require('./js/data.js');"
    "const lines=[].concat(...(DIALOGS||[]).map(d=>[].concat(...d.steps.map(s=>s.before),d.after)))"
    ".concat((REPORTS||[]).map(r=>({id:'r_'+r.id,de:r.full})));"
    "process.stdout.write(JSON.stringify(WORDS.map(w=>({id:w.id,"
    "word:w.say||(w.article?w.article+' ':'')+w.de,ex:w.exDe||'',al:w.alltag||'',alex:w.alEx||'',"
    "short:w.type==='abbr'&&w.say?w.de:'',say:w.say||''}))"
    ".concat((NUMBERS||[]).concat(lines).map(n=>({id:n.id,word:n.say||n.de,ex:'',al:'',alex:''})))));"
)

# abbreviations read letter by letter or in full; the cards of the abbreviations deck add
# theirs ("RR" -> "Err Err") when the script starts
SAY = [("EKG", "E K G"), ("MRT", "M R T"), ("CT", "C T"), ("ÖGK", "Ö G K"), ("BMI", "B M I"), ("COPD", "C O P D"),
       ("i.v.", "intravenös"), ("i.m.", "intramuskulär"), ("s.c.", "subkutan"), ("z. B.", "zum Beispiel"),
       ("bzw.", "beziehungsweise"), ("ca.", "circa"), ("Lien", "Li en")]


ONES = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf",
        "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"]
TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"]


def number_words(n):
    """A number as one German word: 85 -> fünfundachtzig, 1956 -> neunzehnhundertsechsundfünfzig.
    The voice reads digits too, but sometimes with a pause inside ("fünf und achtzig")."""
    if n < 20:
        return ONES[n]
    if n < 100:
        t, o = divmod(n, 10)
        return (("ein" if o == 1 else ONES[o]) + "und" if o else "") + TENS[t]
    if 1100 <= n <= 1999:  # a year
        h, r = divmod(n, 100)
        return ONES[h] + "hundert" + (number_words(r) if r else "")
    if n < 1000:
        h, r = divmod(n, 100)
        return ("" if h == 1 else ONES[h]) + "hundert" + (number_words(r) if r else "")
    if n < 1000000:
        t, r = divmod(n, 1000)
        return ("" if t == 1 else number_words(t)) + "tausend" + (number_words(r) if r else "")
    return str(n)


def spoken(text):
    """How the text should be read aloud (abbreviations, numbers, times)."""
    for short, said in SAY:
        text = re.sub(r"(?<![\w.])" + re.escape(short) + r"(?!\w)", said, text)
    text = re.sub(r"\bDr\. ", "Doktor ", text)
    text = re.sub(r"\b(\d+),(\d)\b", r"\1 Komma \2", text)
    text = re.sub(r"\b144\b", "eins vier vier", text)
    text = re.sub(r"\b1450\b", "vierzehn fünfzig", text)
    text = re.sub(r"\b112\b", "eins eins zwei", text)
    text = text.replace("…", "")
    text = re.sub(r"\b(\d{1,2}):(\d{2}) Uhr\b", r"\1 Uhr \2", text)
    text = re.sub(r"\b\d{1,6}\b", lambda m: number_words(int(m.group())), text)
    return text


def record(voice, text, path, speed):
    cfg = SynthesisConfig(length_scale=speed)
    pcm = bytearray()
    rate = voice.config.sample_rate
    for chunk in voice.synthesize(spoken(text), syn_config=cfg):
        pcm += chunk.audio_int16_bytes
        rate = chunk.sample_rate
    pad = b"\x00\x00" * int(rate * 0.08)  # a short pause before the voice: phones cut the first ms
    enc = lameenc.Encoder()
    enc.set_bit_rate(48)
    enc.set_in_sample_rate(rate)
    enc.set_channels(1)
    enc.set_quality(2)
    data = enc.encode(bytes(pad + pcm + pad)) + enc.flush()
    with open(path, "wb") as f:
        f.write(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default=DEFAULT_VOICE)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", default="")
    args = ap.parse_args()

    words = json.loads(subprocess.check_output(["node", "-e", DUMP], cwd=ROOT).decode("utf-8"))
    SAY.extend((w["short"], w["say"]) for w in words if w.get("short"))
    only = set(filter(None, args.only.split(",")))
    old = {}
    if os.path.exists(TEXTS) and not args.force:
        with open(TEXTS, encoding="utf-8") as f:
            old = json.load(f)
    os.makedirs(AUDIO, exist_ok=True)
    voice = PiperVoice.load(args.voice)

    done = 0
    texts = dict(old)
    for w in words:
        if only and w["id"] not in only:
            continue
        long = len(w["word"]) > 24  # a whole phrase: read like the example sentences
        for name, text, speed in ((w["id"], w["word"], 1.05 if long else 1.15), (w["id"] + ".ex", w["ex"], 1.05),
                                  (w["id"] + ".al", w["al"], 1.15), (w["id"] + ".alex", w["alex"], 1.05)):
            if not text:
                continue
            path = os.path.join(AUDIO, name + ".mp3")
            if old.get(name) == text and os.path.exists(path):
                continue
            record(voice, text, path, speed)
            texts[name] = text
            done += 1
    # forget files of words that are gone
    ids = {w["id"] for w in words}
    for name in list(texts):
        if name.split(".")[0] not in ids:
            texts.pop(name)
            p = os.path.join(AUDIO, name + ".mp3")
            if os.path.exists(p):
                os.remove(p)
    with open(TEXTS, "w", encoding="utf-8") as f:
        json.dump(texts, f, ensure_ascii=False, indent=0, sort_keys=True)
    size = sum(os.path.getsize(os.path.join(AUDIO, n)) for n in os.listdir(AUDIO))
    print(f"recorded {done}, files {len(os.listdir(AUDIO))}, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    sys.exit(main())
