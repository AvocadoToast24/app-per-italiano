# Italiano in famiglia

Learn everyday Italian in Italian. Plain HTML/CSS/JS, no build step, no server: progress stays in your browser.

## Run it on a computer
```
python3 -m http.server 8080
```
Open http://localhost:8080. (`file://` won't work: browsers block JSON loading and the microphone there.)

## Phone
Publish with GitHub Pages: **Settings → Pages → Deploy from a branch → main → / (root)**. Pages serves HTTPS, which phones require for the microphone.
Open the link, then use *Add to Home Screen* **before** you start studying: on iPhone the installed app and Safari keep separate progress.

## Where things are
| Path | What |
|---|---|
| `dati/sorgenti/parole_*.txt` | the words: `parola\|emoji\|definizione\|*` (`*` = not similar to Spanish, preferred in the placement test) |
| `dati/sorgenti/espressioni.txt` | whole chunks: `espressione\|emoji\|situazione\|frase con {espressione}` |
| `dati/sorgenti/frasi_mie.txt` | hand-written sentences, used before the automatic ones |
| `dati/sorgenti/frasi_scartate.txt` | pieces of sentences never to use |
| `dati/*.json` | built files the app reads; don't edit by hand |
| `audio/` | recorded clips, named by a hash of their text; missing clip = the phone's own voice reads |
| `dati/lezioni.json` | the lessons: `g` look, `s` listen and choose (first picture is right), `c` build, `p` speak, `storia`, `q` yes/no |
| `js/lezioni.js` | loads lessons and enforces the rule: one new word per "look" step, none anywhere else |
| `js/corso.js` | plays a lesson |
| `js/figure.js` | draws every picture and the story scenes |
| `js/voce.js` | plays the clips |
| `js/mazzo.js` | the deck and FSRS scheduling |
| `js/archivio.js` | saving, export, import |
| `js/test.js` | placement test |

## Rebuild the word data
Needs Python with `spacy`, `simplemma` and the `it_core_news_sm` model.
```
python strumenti/1_analizza_frasi.py it_50k.txt ita_sentences_detailed.tsv.bz2 native_users.txt frasi.jsonl
python strumenti/1b_conta_forme.py frasi.jsonl forme.json
python strumenti/2_costruisci.py it_50k.txt forme.json frasi.jsonl ita_sentences_detailed.tsv.bz2
```
`it_50k.txt` comes from hermitdave/FrequencyWords (`content/2018/it`). The sentence file and `user_languages` (the source of `native_users.txt`: Italian, level 5) come from downloads.tatoeba.org.

### Recordings
Every word and sentence is recorded by three synthetic voices that take turns (two women, one man). After changing words or sentences, record the new ones:
```
python strumenti/3_registra.py registra super CODA MODELLI
python strumenti/3_registra.py registra kokoro CODA MODELLI
python strumenti/3_registra.py controlla parakeet 0 1 MODELLI rapporto.jsonl
```
Existing clips are skipped. The last command has a speech recogniser write down each clip, so bad ones stand out. Models come from the k2-fsa/sherpa-onnx releases (`tts-models`, `asr-models`); the script's header says which library version each needs. If you replace a clip that is already online, raise the number of `SUONI` in `sw.js`, or phones keep the old one.

## Credits
Sentences: [Tatoeba](https://tatoeba.org), CC BY 2.0. The first value of each entry in `s` is the sentence number: `tatoeba.org/sentences/show/<number>`; 0 means written for this app. A few sentences were corrected (`strumenti/correzioni.json`).
Frequencies: [FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0. Scheduling: [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), MIT. Font: Titillium Web, SIL OFL. Voices (synthetic): Supertonic 3 (OpenRAIL-M) and Kokoro (Apache 2.0).
