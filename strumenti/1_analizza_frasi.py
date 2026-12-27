"""Step 1. Tag short Tatoeba sentences with spaCy, so every word gets its base form *in context*.
usage: python 1_analizza_frasi.py it_50k.txt ita_sentences_detailed.tsv.bz2 native_users.txt out.jsonl"""
import bz2, json, re, sys
from multiprocessing import Pool

PAROLA = re.compile(r"[a-zàèéìíòóùú]+'?", re.I)
# Tatoeba's stock characters and heavy themes nobody needs on a daily card
VIETATE = set("tom mary mario john bob maria ziri yanni sami layla boston marie jim ken mike bill jack alice "
  "ucciso uccidere ucciderò ucciderti uccise uccisi suicidio stupro sesso droga droghe hitler nazisti bomba cadavere".split())
nlp = None
def avvia():
    global nlp
    import spacy
    nlp = spacy.load("it_core_news_sm", disable=["parser", "ner"])
def analizza(blocco):
    out = []
    for doc, id_ in nlp.pipe(blocco, as_tuples=True, batch_size=512):
        out.append(json.dumps([id_, doc.text, [[t.idx, t.text, t.lemma_.lower(), t.pos_] for t in doc if not t.is_punct]], ensure_ascii=False))
    return out
def main():
    lista, frasi, nativi, uscita = sys.argv[1:5]
    nativi = set(open(nativi, encoding='utf8').read().split('\n'))
    comuni = {r.split()[0] for r in open(lista, encoding="utf8").read().splitlines()[:16000]}
    viste, buone = set(), []
    for r in bz2.open(frasi, "rt", encoding="utf8"):
        id_, _, t, utente = r.rstrip("\n").split("\t")[:4]
        if utente not in nativi: continue
        p = [x.lower() for x in PAROLA.findall(t)]
        if not 4 <= len(p) <= 9 or len(t) > 58 or VIETATE & set(p): continue
        if re.search(r'[0-9"«»;:()]', t) or any(x not in comuni for x in p): continue
        k = " ".join(p)
        if k in viste: continue
        viste.add(k); buone.append((t, int(id_)))
    print(len(buone), "sentences", flush=True)
    blocchi = [buone[i:i+4000] for i in range(0, len(buone), 4000)]
    with Pool(4, avvia) as p, open(uscita, "w", encoding="utf8") as f:
        for out in p.imap(analizza, blocchi): f.write("\n".join(out) + "\n")
if __name__ == "__main__": main()
