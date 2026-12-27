"""Shared logic: from (form, spaCy lemma, spaCy tag) to a trustworthy base form.
spaCy decides the word class in context; simplemma's dictionary repairs spaCy's invented lemmas;
correzioni.json has the last word."""
import json, re, pathlib, functools
import simplemma
QUI = pathlib.Path(__file__).parent
CORR = json.loads((QUI / "correzioni.json").read_text(encoding="utf8"))
ART = {"di il":"del","a il":"al","da il":"dal","in il":"nel","su il":"sul","con il":"con"}
CLIT = r"(?:glie(?:lo|la|li|le|ne)|(?:me|te|se|ce|ve)(?:lo|la|li|le|ne)|mi|ti|si|ci|vi|lo|la|li|le|gli|ne)"
@functools.cache
def noto(p): return simplemma.is_known(p, "it")
@functools.cache
def base(forma, lemma, pos):
    f, l = forma.lower(), lemma.lower()
    if f in CORR["forme"]: return CORR["forme"][f]
    if l in ART: return ART[l]
    if " " in l: l = l.split()[0]                      # "fare lo" -> fare
    if pos in ("VERB", "AUX"):
        if re.search(r"(are|ere|ire|rre)$", l) and noto(l) and simplemma.lemmatize(l, "it") == l: return CORR["lemmi"].get(l, l)
        m = re.fullmatch(r"(.+[aei]r)" + CLIT, f)      # farlo -> fare
        for c in ([m[1] + "e"] if m else []) + [simplemma.lemmatize(f, "it")]:
            if noto(c) and re.search(r"(are|ere|ire|rre)$", c): return CORR["lemmi"].get(c, c)
    if not (noto(l) and simplemma.lemmatize(l, "it") == l): l = simplemma.lemmatize(f, "it").lower()
    return CORR["lemmi"].get(l, l)

def correggi_frasi(frasi):
    """[[id, sentence]]: repair language mistakes (same id), replace wrong or odd sentences with ours (id 0)."""
    a, b = CORR["frasi_corrette"], CORR["frasi_nuove"]
    return [[0, b[str(i)]] if str(i) in b else [i, a.get(str(i), t)] for i, t in frasi]
