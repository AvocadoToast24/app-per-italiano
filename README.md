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

## Credits
Sentences: [Tatoeba](https://tatoeba.org), CC BY 2.0. The first value of each entry in `s` is the sentence number: `tatoeba.org/sentences/show/<number>`; 0 means written for this app.
Frequencies: [FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0. Scheduling: [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), MIT. Font: Titillium Web, SIL OFL.
