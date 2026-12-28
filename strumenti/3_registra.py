"""Step 3. Record every word and sentence with synthetic voices, as small MP3 files the app plays.

usage: python 3_registra.py registra MOTORE CODA MODELLI   MOTORE = kokoro | super; CODA = an empty folder shared by all workers
       python 3_registra.py controlla ORECCHIO PEZZO PEZZI MODELLI RAPPORTO.jsonl   ORECCHIO = parakeet | whisper
       python 3_registra.py rifai MOTORE MODELLI RAPPORTO.jsonl CARTELLA   (new takes of the weak clips, for both engines)
       python 3_registra.py scegli ORECCHIO MODELLI RAPPORTO.jsonl CARTELLA   (the best take replaces the clip; prints JSON lines)
Safe to stop and start again (with an empty CODA): existing clips are skipped.

Voices: B and C = Supertonic 3 (needs sherpa-onnx 2.x), D = Kokoro "if_sara" (needs sherpa-onnx 1.12.40).
Text -> file name uses the same hash as js/voce.js (FNV-1a, 32 bit, over UTF-16 units)."""
import json, pathlib, re, subprocess, sys
import numpy as np

QUI = pathlib.Path(__file__).resolve().parent.parent
FUORI = QUI / "audio"
VOCI = {"B": ("super", 1), "C": ("super", 8), "D": ("kokoro", 35)}
# sentences spoken by buttons in the app itself
FISSE = ["Ciao! Come stai? Andiamo a prendere un caffè?", "Ciao! Che si mangia oggi? Ho una fame!", "Va bene così?"]

def nome(t):
    h, b = 0x811C9DC5, t.encode("utf-16-le")
    for i in range(0, len(b), 2): h = ((h ^ (b[i] | b[i + 1] << 8)) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"
def percorso(t, base=FUORI): n = nome(t); return base / n[:2] / f"{n}.mp3"

def testi():
    """[(text, voice)]: a word shares the voice of its first sentence, the next sentences change voice.
    Order = what you hear first: words and main sentences, then the extra ones."""
    out, turno = {}, {}
    for f, v in zip(FISSE, "BCD"): out[f] = v; turno[f] = 0
    voci = [json.loads((QUI / "dati" / f).read_text("utf8")) for f in ("parole.json", "espressioni.json")]
    for i, x in enumerate(voci[0] + voci[1]):
        for j, s in [(0, x.get("p", x["id"]))] + [(j, re.sub(r"[{}]", "", s)) for j, (_, s) in enumerate(x["s"])]:
            out.setdefault(s, "BCD"[(i + j) % 3]); turno[s] = min(j, turno.get(s, 9))
    for lez in json.loads((QUI / "dati/lezioni.json").read_text("utf8")):   # lessons: voices take turns, line by line
        fr = []
        for x in lez["passi"]:
            fr += [f for f, _ in x.get("g", []) + x.get("storia", [])] + ([" ".join(x["c"]) + "."] if "c" in x else []) + [x[k] for k in "spq" if k in x]
        for i, s in enumerate(dict.fromkeys(re.sub(r"[{}]", "", f) for f in fr)): out.setdefault(s, "BCD"[i % 3]); turno.setdefault(s, 0)
    nomi = {nome(t) for t in out}
    assert len(nomi) == len(out), "two texts share a file name"
    return sorted(out.items(), key=lambda x: turno[x[0]])

def motore(quale, m):
    import sherpa_onnx as s
    c = s.OfflineTtsConfig(); c.model.num_threads = 1
    if quale == "kokoro":
        d = f"{m}/kokoro-multi-lang-v1_0/"
        c.model.kokoro = s.OfflineTtsKokoroModelConfig(model=d + "model.onnx", voices=d + "voices.bin", tokens=d + "tokens.txt", data_dir=d + "espeak-ng-data", dict_dir=d + "dict", lexicon=f"{d}lexicon-us-en.txt,{d}lexicon-zh.txt", lang="it")
        t = s.OfflineTts(c)
        return lambda x, sid: t.generate(x, sid=sid, speed=1.0)
    d = f"{m}/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/"
    c.model.supertonic = s.OfflineTtsSupertonicModelConfig(duration_predictor=d + "duration_predictor.int8.onnx", text_encoder=d + "text_encoder.int8.onnx", vector_estimator=d + "vector_estimator.int8.onnx", vocoder=d + "vocoder.int8.onnx", tts_json=d + "tts.json", unicode_indexer=d + "unicode_indexer.bin", voice_style=d + "voice.bin")
    t = s.OfflineTts(c)
    def di(x, sid):
        g = s.GenerationConfig(); g.sid = sid; g.speed = 1.0; g.num_steps = 8; g.extra = {"lang": "it"}
        return t.generate(x, g)
    return di

def salva(a, p):
    x, r = np.asarray(a.samples, np.float32), a.sample_rate
    n = r // 100; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1))
    vivi = np.flatnonzero(e > max(e.max() * .02, 1e-4))              # trim silence, keep a little air
    x = x[max(0, vivi[0] - 6) * n:(vivi[-1] + 16) * n]
    x = x * min(.11 / np.sqrt((e[e > e.max() * .1] ** 2).mean()), .95 / np.abs(x).max())  # same loudness for all voices
    p.parent.mkdir(parents=True, exist_ok=True); tmp = p.with_suffix(".tmp")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(r), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "40k", "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "0", "-f", "mp3", str(tmp)], input=x.tobytes(), check=True)
    tmp.rename(p)

lettere = lambda t: re.sub(r"[\W_]", "", t.lower())
def orecchio(m, quale):
    """A speech recogniser writes down what it hears; similarity 1.0 = every letter matches."""
    import difflib, sherpa_onnx as s
    d = f"{m}/w/small-"
    P = f"{m}/parakeet/"
    r = s.OfflineRecognizer.from_transducer(encoder=P + "encoder.int8.onnx", decoder=P + "decoder.int8.onnx", joiner=P + "joiner.int8.onnx", tokens=P + "tokens.txt", num_threads=1, model_type="nemo_transducer") if quale == "parakeet" else s.OfflineRecognizer.from_whisper(encoder=d + "encoder.int8.onnx", decoder=d + "decoder.int8.onnx", tokens=d + "tokens.txt", language="it", num_threads=1)
    def senti(p, t):
        b = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        z = r.create_stream(); z.accept_waveform(16000, np.pad(np.frombuffer(b, np.float32), 8000)); r.decode_stream(z)
        u = z.result.text.strip()
        return round(difflib.SequenceMatcher(None, lettere(t), lettere(u), autojunk=False).ratio(), 3), u
    return senti

if __name__ == "__main__":
    modo = sys.argv[1]
    if modo == "registra":
        q, coda, m = sys.argv[2], pathlib.Path(sys.argv[3]), sys.argv[4]
        di = motore(q, m)
        for t, v in testi():
            if VOCI[v][0] != q or percorso(t).exists(): continue
            try: (coda / nome(t)).open("x").close()      # taken by this worker
            except FileExistsError: continue
            salva(di(t, VOCI[v][1]), percorso(t))
    elif modo == "controlla":
        o, k, n, m, rap = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], pathlib.Path(sys.argv[6])
        fatti = {json.loads(r)["t"] for r in rap.open(encoding="utf8")} if rap.exists() else set()
        senti = orecchio(m, o)
        with rap.open("a", encoding="utf8") as f:
            for t, v in testi()[k::n]:
                if t in fatti or not percorso(t).exists(): continue
                s, u = senti(percorso(t), t)
                f.write(json.dumps({"t": t, "v": v, "s": s, "u": u}, ensure_ascii=False) + "\n"); f.flush()
    elif modo == "rifai":   # weak clips: record them again with the engine's voices, into CARTELLA/<voice>/
        q, m, rap, cart = sys.argv[2], sys.argv[3], sys.argv[4], pathlib.Path(sys.argv[5])
        di = motore(q, m)
        for r in map(json.loads, open(rap, encoding="utf8")):
            for v, (mot, sid) in VOCI.items():
                p = percorso(r["t"], cart / v)
                if mot == q and not p.exists(): salva(di(r["t"], sid), p)
    elif modo == "scegli":  # the clearest take wins; the clip we have stays unless another is really better
        senti, cart = orecchio(sys.argv[3], sys.argv[2]), pathlib.Path(sys.argv[5])
        for r in map(json.loads, open(sys.argv[4], encoding="utf8")):
            t, prove = r["t"], {"ora": percorso(r["t"])} | {v: percorso(r["t"], cart / v) for v in VOCI}
            voti = {v: senti(p, t) for v, p in prove.items() if p.exists()}
            v = max(voti, key=lambda v: voti[v][0] + (.02 if v == "ora" else 0))
            if v != "ora": percorso(t).write_bytes(prove[v].read_bytes())
            print(json.dumps({"t": t, "scelta": v, "s": voti[v][0], "u": voti[v][1], "prima": voti["ora"]}, ensure_ascii=False), flush=True)
