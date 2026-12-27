"""Step 2. Join my definitions with real frequency data and real example sentences -> dati/parole.json
usage: python 2_costruisci.py it_50k.txt forme.json frasi.jsonl ita_sentences_detailed.tsv.bz2"""
import bz2, json, math, re, sys, collections, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from lemmi import base, noto, correggi_frasi
import simplemma
RAD = pathlib.Path(__file__).parent.parent; SORG = RAD / "dati/sorgenti"
ART = re.compile(r"^(?:(il|lo|la|i|gli|le) |(l'))", re.I)
INVAR_VERBO = {"mare","altrimenti","interamente","volentieri","militare","polvere","potere","piacere","dovere","tramite"}
TAG = {"sei":"NUM","dai":"X"}

voci = []
for f in sorted(SORG.glob("parole_*.txt")):
    for r in f.read_text(encoding="utf8").splitlines():
        p = r.split("|")
        nudo = ART.sub("", p[0]) if not p[0] in ("il","la") else p[0]
        tipo = "n" if nudo != p[0] else ("v" if re.search(r"(are|ere|ire|rre|rsi)$", nudo) and nudo not in ("oltre", "popolare", "familiare") else "a")
        voci.append(dict(p=p[0], nudo=nudo.lower(), tipo=tipo, e=p[1], d=p[2], test=len(p) > 3))
righe = [r.split() for r in open(sys.argv[1], encoding="utf8")]
conta = {w: int(c) for w, c in righe}; rango = {w: i for i, (w, _) in enumerate(righe)}
usi = json.load(open(sys.argv[2], encoding="utf8"))

IRR = {"uomo":"uomini","uovo":"uova","dito":"dita","braccio":"braccia","labbro":"labbra","ginocchio":"ginocchia","osso":"ossa","paio":"paia",
       "orecchio":"orecchie","mano":"mani","ala":"ali","amico":"amici","moglie":"mogli","medico":"medici","nemico":"nemici","chilo":"chili"}
def plurali(n):
    """possible plurals of a noun, so that 'il corso' never matches 'corsa'"""
    if n in IRR: return {n, IRR[n]}
    r = {n}
    if n.endswith("io"): r |= {n[:-1], n[:-1] + "i"}
    elif n.endswith(("co","go")): r |= {n[:-1] + "hi", n[:-1] + "i"}
    elif n.endswith(("ca","ga")): r |= {n[:-1] + "he", n[:-1] + "hi"}
    elif n.endswith(("cia","gia")): r |= {n[:-2] + "e", n[:-1] + "e"}
    elif n.endswith("a"): r |= {n[:-1] + "e", n[:-1] + "i"}
    elif n[-1] in "oe": r.add(n[:-1] + "i")
    return r
# which entries can a (form, lemma, tag) token belong to?
per_chiave = collections.defaultdict(list)
for i, v in enumerate(voci):
    k = v["nudo"]
    if v["tipo"] == "v" and k.endswith("rsi"): k = k[:-2] + "e"
    chiavi = {k}
    if v["tipo"] == "n": chiavi |= plurali(k)
    for c in chiavi: per_chiave[c].append(i)
memo = {}
def voce_di(forma, lemma, pos):
    t = (forma, lemma, pos)
    if t not in memo: memo[t] = _voce(*t)
    return memo[t]
def _voce(forma, lemma, pos):
    b = base(forma, lemma, pos); s = simplemma.lemmatize(forma, "it").lower()
    trovate = [i for k in dict.fromkeys([forma, b, s]) for i in per_chiave.get(k, [])]
    voluto = "n" if pos in ("NOUN",) else "v" if pos in ("VERB", "AUX") else "a"
    for i in trovate:
        v = voci[i]
        if v["nudo"] in TAG and TAG[v["nudo"]] != pos: continue
        if v["tipo"] == "n" and forma not in plurali(v["nudo"]): continue
        if v["p"].startswith("la ") and v["nudo"].endswith("a") and forma == v["nudo"][:-1] + "i": continue   # la puzza, not "puzzi"
        if v["tipo"] == voluto: return i
    # adjectives and participles are often tagged as nouns/verbs (chiuso, matto); accept those, nothing looser
    for i in trovate:
        v = voci[i]
        if v["nudo"] in TAG: continue
        if v["tipo"] == "a" and pos in ("NOUN","VERB","PROPN") and (forma == v["nudo"] or s == v["nudo"]): return i
        if v["tipo"] == "n" and pos in ("PROPN","ADJ") and forma == v["nudo"]: return i
    return None

forme = [collections.Counter() for _ in voci]
for w, u in usi.items():
    if w not in conta: continue
    tot = sum(x[2] for x in u)
    for l, p, n in u:
        if n / tot < .05: continue
        i = voce_di(w, l, p)
        if i is not None: forme[i][w] += conta[w] * n / tot
for i, v in enumerate(voci): v["f"] = sum(forme[i].values())

LUOGHI = {"Italia","Roma","Milano","Napoli","Europa","Venezia","Firenze","Natale","Pasqua","Torino","Sicilia","Dio"}
BRUTTE = re.compile(r"\b(mor[ti]\w*|ammazz\w*|pistol\w*|sparat\w*|ucci\w*|prigion\w*|nud[oaie]|polizi\w*|assassin\w*|egli|ella|essi|codesto|boston|australia|francese|tedesc\w*|giappon\w*|ingles\w*)\b", re.I)
REMOTO = re.compile(r"\b\w+(arono|irono|erono|ettero|ò|ì|é)\b")
LECITE = {"perché","sì","così","né","lunedì","martedì","mercoledì","giovedì","venerdì","può","però","ciò","perciò","già","dì","sé","caffè","tè","lì","finché","poiché","benché","affinché"}
mie = collections.defaultdict(list); solo_mie = set()   # my own sentences come first; "word!" means: use only mine
for r in (SORG / "frasi_mie.txt").read_text(encoding="utf8").splitlines():
    k, f = r.split("|", 1)
    if k.endswith("!"): k = k[:-1]; solo_mie.add(k)
    mie[k].append(f)
    if not any(v["p"] == k for v in voci) or "{" not in f: print("CHECK", r)
scartate = [r for r in (SORG / "frasi_scartate.txt").read_text(encoding="utf8").split("\n") if r.strip()]
cand = [[] for _ in voci]
# "ricordi", "leggi", "canti": noun or verb? trust the noun reading only right after an article, adjective or preposition
def ambigua(w):
    u = usi.get(w, []); return sum(n for _, p, n in u if p in ("VERB","AUX")) > .12 * sum(n for *_, n in u)
# one very active author writes many near-identical variants; prefer everybody else's sentences when possible
altri_autori = {int(r.split("\t", 1)[0]) for r in bz2.open(sys.argv[4], "rt", encoding="utf8") if r.split("\t")[3] != "Guybrush88"}
frasi = [json.loads(r) for r in open(sys.argv[3], encoding="utf8")]
# how strongly do two content words attract each other? (pointwise mutual information)
PIENE = lambda i, p: i is not None and p in ("NOUN","VERB","ADJ","ADV") and voci[i]["f"] < 6e5
singole, coppie = collections.Counter(), collections.Counter(); temi = []
for id_, testo, tok in frasi:
    k = [voce_di(t.lower(), l, p) for _, t, l, p in tok]
    k = [i if PIENE(i, p) else None for i, (_, _, _, p) in zip(k, tok)]; temi.append(k)
    u = sorted({i for i in k if i is not None}); singole.update(u)
    coppie.update((a, b) for x, a in enumerate(u) for b in u[x+1:])
N = len(frasi)
def legame(a, b):
    c = coppie[(min(a, b), max(a, b))]
    return 0 if c < 4 else max(0, math.log(c * N / singole[a] / singole[b])) * c / (c + 6)
for (id_, testo, tok), tema in zip(frasi, temi):
    if any(x in testo for x in scartate): continue
    if not testo[0].isupper() or testo[-1] not in ".!?": continue
    if any(t.istitle() and i and t not in LUOGHI and tok[i-1][0] + len(tok[i-1][1]) + 2 > ix for i, (ix, t, l, p) in enumerate(tok)): continue
    if any(p == "PROPN" and t not in LUOGHI and i for i, (_, t, _, p) in enumerate(tok)): continue
    n = len(tok); ranghi = [rango.get(t.lower(), 9999) for _, t, _, _ in tok]
    pen = (abs(n - 6.5) * .5) - (1.5 if id_ in altri_autori else 0) + (4 if BRUTTE.search(testo) else 0)
    if any(m[0] not in LECITE and not m[0].endswith(("rò","rà")) for m in REMOTO.finditer(testo.lower())): pen += 6
    if re.search(r"\b(io|tu|noi|voi|loro) \w+", testo): pen += .8       # spoken Italian usually drops the subject
    pen -= .8 * bool(re.search(r"\b(mi|ti|ci|mio|mia|tuo|tua|andiamo|ho|hai|sto|vuoi)\b", testo.lower()))
    for j, (ix, t, l, p) in enumerate(tok):
        i = voce_di(t.lower(), l, p)
        if i is None or voci[i]["p"] in solo_mie: continue
        if voci[i]["tipo"] == "n" and ambigua(t.lower()) and (j == 0 or tok[j-1][3] not in ("DET","ADP","ADJ","NUM")): continue
        altri = [x for k, x in enumerate(ranghi) if k != j]
        diff = max(altri) if altri else 9999
        ctx = sorted((legame(i, k) for k in tema if k is not None and k != i), reverse=True)[:2]
        contesto = min(6, sum(ctx)) if voci[i]["f"] < 6e5 else .8 * min(2, sum(k is not None for k in tema))
        cand[i].append((pen + max(0, diff - 1500) / 1200 - contesto, id_, testo, ix, len(t), t.lower()))
usate = set(); out = []
for i in sorted(range(len(voci)), key=lambda i: len(cand[i])):   # rare words choose first
    v = voci[i]; v["s"] = [[0, f] for f in mie.get(v["p"], [])]; viste_f = set(); parole_viste = set()
    for _, id_, t, ix, ln, fo in sorted(cand[i]):
        if len(v["s"]) >= 3: break
        if t in usate: continue
        firma = frozenset(re.findall(r"\w+", t.lower()))
        if any(len(firma & x) / len(firma | x) > .45 for x in parole_viste): continue
        if fo in viste_f and len(forme[i]) > 2 and len(viste_f) < 2: continue
        usate.add(t); viste_f.add(fo); parole_viste.add(firma)
        v["s"].append([id_, t[:ix] + "{" + t[ix:ix+ln] + "}" + re.sub(r" ([?!])", r"\1", t[ix+ln:])])
voci_ord = sorted(range(len(voci)), key=lambda i: -voci[i]["f"])
print("last ranks:", [voci[i]["p"] for i in voci_ord[-60:]])
for r, i in enumerate(voci_ord, 1):
    v = voci[i]; fo = [w for w, _ in forme[i].most_common(7) if w != v["nudo"]] if v["tipo"] != "a" or len(forme[i]) > 1 else []
    out.append({"id": v["p"], "r": r, "e": v["e"], "d": v["d"], "t": v["tipo"], "f": fo[:6], "s": correggi_frasi(v["s"]), **({"q": 1} if v["test"] else {})})
(RAD / "dati/parole.json").write_text("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in out) + "\n]\n", encoding="utf8")
esp = []
for r in (SORG / "espressioni.txt").read_text(encoding="utf8").splitlines():
    p, e, d, s = r.split("|"); esp.append({"id": "«" + p + "»", "p": p, "e": e, "d": d, "t": "e", "f": [], "s": [[0, s]]})
(RAD / "dati/espressioni.json").write_text("[\n" + ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in esp) + "\n]\n", encoding="utf8")
print("words", len(out), "chunks", len(esp), "| freq 0:", [v["p"] for v in voci if not v["f"]])
print("no sentence:", [o["id"] for o in out if not o["s"]])
print("1-2 sentences:", sum(0 < len(o["s"]) < 3 for o in out))
